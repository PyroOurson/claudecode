const RT = { me: null, ch: null, on: null, pres: {}, seen: false, tt: 0, pr: {}, rj: 0, rn: 0 };
const PB = { t: 0, db: {}, n: 0, at: 0, miss: false, busy: false, sent: 0, games: {} };
const SO_ICO = {
  bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  pad: '<svg viewBox="0 0 24 24"><path d="M7 8h10a5 5 0 0 1 4.6 7l-.6 1.4a2.5 2.5 0 0 1-4.3.4L15 15H9l-1.7 1.8a2.5 2.5 0 0 1-4.3-.4L2.4 15A5 5 0 0 1 7 8z"/><path d="M8 11v3M6.5 12.5h3M16 12h.01M18 11h.01"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  min: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  add: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 12.5-4.3M19 14v6M16 17h6"/></svg>',
  join: '<svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5M15 12H3M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/></svg>',
  find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
  vdots: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/></svg>',
  grp: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M6 16v-5a6 6 0 0 1 9.4-4.9M18 11v5l2 2H8M10 20a2 2 0 0 0 4 0M3 3l18 18"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6 4 4H6l4-4zM12 14v7"/></svg>',
  read: '<svg viewBox="0 0 24 24"><path d="M2 12.5 6.5 17 15 8M9.5 16l1 1L22 8"/></svg>',
  unread: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-9-9"/><circle cx="18.5" cy="5.5" r="2.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  video: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="m16 10 5-3v10l-5-3"/></svg>',
  leave: '<svg viewBox="0 0 24 24"><path d="M15 7l5 5-5 5M20 12H9M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  ban: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>',
  reply: '<svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 6 6v4"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  hist: '<svg viewBox="0 0 24 24"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5M3.5 3.5v5h5M12 7.5V12l3 2"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  unf: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 12.5-4.3M16 17h6"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'
};
const soName = id => { if (typeof id === 'string' && id.indexOf('g:') === 0) return cvTitle({ k: 'group', id: id.slice(2) }); const f = (FR.list || []).find(x => x.friend_id === id); return f ? (f.display_name || f.username || '?') : auT('A friend'); };
const soFriend = id => (FR.list || []).find(x => x.friend_id === id) || null;
const soOn = id => { const p = RT.pres[id]; return p && !p.h ? p : null; };
const soParty = () => { try { if (cur && cur.api && cur.api.online) { const n = cur.api.net; if (n && n.code) return { game: cur.g.id, code: String(n.code).toUpperCase() }; } } catch (e) {} return null; };
const soGameName = id => id ? (byId.get(id) ? byId.get(id).title : id) : '';
const soCan = id => { const g = id && byId.get(id); return !!(g && g.info && onlineMax(g.info.pl) > 0); };
const SO = { pend: null, want: null, act: Date.now(), away: false, party: false, ty: {}, gty: {}, tyAt: 0, tyT: 0, v: 'list', last: null, q: '', pt: 0, key: '', gk: '', more: false, rep: null, bc: null, bat: 0, pAt: 0, pq: Promise.resolve(), cdT: 0 };
const SO_CD = {}, RT_Q = {}, SO_PCD = 1000;
const soCool = (k, ms) => { const t = SO_CD[k] || 0, now = Date.now(); if (now - t < ms) return Math.ceil((ms - (now - t)) / 1000); SO_CD[k] = now; return 0; };
const soPWait = () => adIsAdmin() ? 0 : Math.max(0, SO.pAt + SO_PCD - Date.now());
const soSleep = ms => new Promise(r => setTimeout(r, ms));
const soSecs = s => s >= 60 ? auT('{n} min').replace('{n}', Math.ceil(s / 60)) : auT('{n} s').replace('{n}', s);
function soCdApply() {
  const w = soPWait(), s = Math.ceil(w / 1000), lab = s >= 60 ? Math.ceil(s / 60) + 'm' : s + 's';
  document.querySelectorAll('[data-ch="invite"],[data-ch="join"],[data-fr="invite"],[data-fr="join"]').forEach(b => {
    if (b.getAttribute('aria-disabled') === 'true') return;
    if (w) { if (b.dataset.cd !== lab) b.dataset.cd = lab; b.classList.add('so-cd'); b.disabled = true; }
    else if (b.classList.contains('so-cd')) { b.classList.remove('so-cd'); delete b.dataset.cd; b.disabled = false; }
  });
  clearTimeout(SO.cdT);
  if (w) SO.cdT = setTimeout(soCdApply, Math.max(20, s >= 60 ? w - Math.max((Math.ceil(s / 60) - 1) * 60000, 59000) : w - (s - 1) * 1000));
}
const BL = { ids: new Set(), list: null, key: '' };
const blHas = id => !!id && BL.ids.has(id);
const SO_REP = [['spam', 'Spam'], ['harassment', 'Harassment'], ['cheating', 'Cheating'], ['inappropriate', 'Inappropriate'], ['other', 'Something else']];
function blLoad() {
  BL.key = SB.user ? 'gameplay:blocks:' + SB.user.id : ''; BL.ids = new Set(); BL.list = null;
  try { (JSON.parse(BL.key && localStorage.getItem(BL.key) || '[]') || []).forEach(x => { if (typeof x === 'string') BL.ids.add(x); }); } catch (e) {}
}
function blSave() { if (BL.key) try { localStorage.setItem(BL.key, JSON.stringify([...BL.ids].slice(0, 500))); } catch (e) {} }
async function blSync() {
  if (!SB.user || BL.miss) return;
  try { const r = await adRpc('my_blocks'); BL.list = Array.isArray(r) ? r : []; BL.ids = new Set(BL.list.map(x => x.blocked)); blSave(); }
  catch (e) { if (sbMissing(e)) { BL.list = null; BL.miss = true; } }
  if (openK === 'friends' && FR.list) frDraw();
}
async function soBlock(id) {
  try { await adRpc('block_user', { p_uid: id }); }
  catch (e) { if (!sbMissing(e)) throw e; await adRpc('remove_friend', { p_friend: id }); }
  BL.ids.add(id); blSave();
  if (DM.open === id) dmBack();
  if (SO.last && SO.last.id === id) SO.last = null;
  delete SO.ty[id];
  Object.keys(SO.gty).forEach(g => { delete SO.gty[g][id]; });
  NT.list = NT.list.filter(n => n.from !== id); ntSave(); ntBadge();
  await frLoad(); await blSync(); soList();
}
async function soUnblock(id) {
  try { await adRpc('unblock_user', { p_uid: id }); }
  catch (e) { if (!sbMissing(e)) throw e; }
  BL.ids.delete(id); if (BL.list) BL.list = BL.list.filter(x => x.blocked !== id); blSave();
  await blSync();
}
async function soReport(id, reason) {
  const r = SO_REP.some(x => x[0] === reason) ? reason : 'other';
  try { await adRpc('report_user', { p_uid: id, p_reason: r, p_details: null, p_block: false }); }
  catch (e) {
    if (!sbMissing(e)) throw e;
    const f = soFriend(id), un = f && f.username ? '@' + f.username : id;
    await adRpc('ticket_create', { p_subject: ('Report: ' + un + ' (' + r + ')').slice(0, 120), p_body: 'Player: ' + un + '\nUser id: ' + id + '\nReason: ' + r });
  }
}
function soRepHtml(id, at) {
  return `<small class="so-why">${esc(auT('Why are you reporting this player?'))}</small>` + SO_REP.map(([k, t]) => `<button class="btn2" type="button" ${at}="rep" data-r="${k}" data-id="${esc(id)}">${esc(auT(t))}</button>`).join('') + `<button class="btn2" type="button" ${at}="repx" data-id="${esc(id)}">${esc(auT('Cancel'))}</button>`;
}
function soErr(e, fb) {
  const m = String(e && e.message || '');
  if (e && e.local) return e.local > 3 ? auT('Slow down a little: {what}. Try again in {t}.').replace('{what}', auT('too many invites')).replace('{t}', soSecs(e.local)) : auT('You are sending party invites too fast. Try again in {t}.').replace('{t}', soSecs(e.local));
  if (sbLimit(e) && e.details === 'party') return auT('You are sending party invites too fast. Try again in {t}.').replace('{t}', soSecs(sbWait(e) || 1));
  if (sbLimit(e)) return sbLimitText(e, /dm_text|dm_image|dm_file/.test(e.details || '') ? 'too many messages' : 'too many invites');
  if (/not friends/i.test(m)) return auT('You are no longer friends.');
  if (/not_member/.test(m)) return auT('You are not in this group any more.');
  if (/locked/i.test(m)) return auT('Your account is locked.');
  if (/too many/i.test(m)) return auT('Too many messages. Wait a minute and try again.');
  return auT(fb || 'Could not send. Check your connection and try again.');
}
async function soPSend(id, kind, meta) {
  SO.pAt = Date.now(); soCdApply();
  try { return await dmSend(id, kind, null, meta); }
  catch (e) { SO.pAt = sbLimit(e) ? Date.now() + (sbWait(e) || 3) * 1000 - SO_PCD : 0; soCdApply(); throw e; }
}
function soDm(id, kind, meta, queue) {
  if (!queue) { const w = soPWait(); if (w) { const e = new Error('cooldown'); e.local = Math.ceil(w / 1000); return Promise.reject(e); } return soPSend(id, kind, meta); }
  const run = async () => {
    for (let i = 0; ; i++) {
      let w;
      while ((w = soPWait()) > 0) await soSleep(w + 40);
      try { return await soPSend(id, kind, meta); }
      catch (e) { if (!sbLimit(e) || i >= 2 || sbWait(e) > 10) throw e; }
    }
  };
  const p = SO.pq.then(run, run);
  SO.pq = p.catch(() => {});
  return p;
}
function rtLater(k, fn, ms) {
  const q = RT_Q[k] || (RT_Q[k] = { at: 0, t: 0 });
  if (q.t) return;
  q.t = setTimeout(() => { q.t = 0; q.at = Date.now(); fn(); }, Math.max(0, q.at + ms - Date.now()));
}
const soIdle = () => Date.now() - SO.act > 300000 || document.visibilityState === 'hidden' && Date.now() - SO.act > 60000;
const soDot = on => on ? on.a ? ' away' : ' on' : '';

const PT = { bc: null, tabs: {}, s: -1 };
const ptScore = () => (cur ? 2 : 0) + (document.visibilityState === 'visible' ? 1 : 0);
function ptSay(bye, ask) { PT.s = bye ? -1 : ptScore(); try { if (PT.bc) PT.bc.postMessage({ id: NET_TAB, s: PT.s, ask: ask ? 1 : 0 }); } catch (e) {} }
function ptTop() { const t = Date.now(); let top = -1; for (const k in PT.tabs) { if (t - PT.tabs[k].t > 70000) delete PT.tabs[k]; else if (PT.tabs[k].s > top) top = PT.tabs[k].s; } return top; }
function ptStart() {
  if (PT.bc || !window.BroadcastChannel) return;
  try {
    PT.bc = new BroadcastChannel('gameplay-presence');
    PT.bc.onmessage = e => {
      const d = e.data;
      if (!d || typeof d.id !== 'string' || d.id === NET_TAB || !SB.user) return;
      if (d.s < 0) { delete PT.tabs[d.id]; if (PB.t) rtLater('pt', pbBeat, 1200); return; }
      PT.tabs[d.id] = { s: +d.s || 0, t: Date.now() };
      if (d.ask) ptSay();
    };
    ptSay(false, true);
  } catch (e) { PT.bc = null; }
}
async function pbBeat() {
  if (!SB.user || PB.miss || PB.busy) return;
  ptSay();
  const quiet = ptTop() > PT.s;
  const uid = SB.user.id, P = S.prefs, g = P.p_game === false || !cur ? null : cur.g.id, pa = soParty();
  PB.busy = true; PB.sent = Date.now();
  SO.away = soIdle(); SO.party = !!(g && pa && pa.game === g);
  try {
    const r = await sbRest('rpc/presence_beat', { method: 'POST', body: { p_game: g, p_hidden: P.p_status === 'Nobody', p_away: SO.away, p_party: SO.party, p_quiet: quiet } });
    if (SB.user && SB.user.id === uid && r && typeof r === 'object' && Array.isArray(r.on)) {
      const m = {}, gm = {};
      r.on.forEach(x => { if (x && typeof x.id === 'string') m[x.id] = x.h ? { h: 1 } : { g: typeof x.g === 'string' ? x.g : null, a: x.a ? 1 : 0, p: x.p ? 1 : 0, t: Date.now() }; });
      if (r.games && typeof r.games === 'object') for (const k in r.games) { const n = Math.round(+r.games[k]); if (n > 0 && /^[a-z0-9][a-z0-9-]{0,39}$/.test(k)) gm[k] = Math.min(n, 99999); }
      PB.db = m; PB.games = gm; PB.n = Math.max(0, +r.n || 0); PB.at = Date.now();
      rtSync();
    }
  } catch (e) { if (sbMissing(e)) PB.miss = true; }
  PB.busy = false;
}
function pbStart() { ptStart(); clearInterval(PB.t); PB.t = setInterval(pbBeat, 30000); pbBeat(); }
function pbStop(bye) {
  clearInterval(PB.t); PB.t = 0; PB.db = {}; PB.games = {}; PB.n = 0; PB.at = 0;
  const others = ptTop() >= 0;
  ptSay(true);
  if (bye && !others && !PB.miss && sbTok()) sbRest('rpc/presence_bye', { method: 'POST', body: {}, keep: true }).catch(() => {});
}
const PR_GAP = 8000;
function prSend(o, ch, payload, fresh) {
  if (fresh) { o.last = null; }
  o.want = payload || null; o.ch = ch;
  if (o.t) return;
  const run = () => {
    o.t = 0;
    const c = o.ch, w = o.want, j = w ? JSON.stringify(w) : '';
    if (!c || c.state !== 'joined' || j === o.last || (!w && o.last == null)) return;
    o.last = j; o.at = Date.now();
    try { const r = w ? c.track(w) : c.untrack(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  };
  o.t = setTimeout(run, Math.max(fresh ? 0 : 250, (o.at || 0) + (payload ? PR_GAP : 2000) - Date.now()));
}
function prDrop(o) { clearTimeout(o.t); o.t = 0; o.last = null; o.want = null; o.ch = null; }
function rtStart() {
  if (!SB.c || !SB.user || RT.me === SB.user.id) return;
  rtStop();
  const me = RT.me = SB.user.id;
  const go = priv => { if (RT.me !== me || RT.ch || !SB.c) return; if (!priv) { clearTimeout(RT.pt); RT.pt = setTimeout(() => { if (RT.me === me && !RT.ch && SB.c && window.gpRtPriv) window.gpRtPriv(SB.c).then(go, () => go(false)); }, 20000); return; } try { RT.ch = SB.c.channel('u:' + me, { config: { private: true } }).on('broadcast', { event: 'n' }, m => rtNudge(m && m.payload || {})).subscribe(st => { if (st === 'SUBSCRIBED' && RT.me === me && !DM.first) rtLater('dm', dmPoll, 0); }); } catch (e) {} };
  (window.gpRtPriv ? window.gpRtPriv(SB.c) : Promise.resolve(false)).then(go, () => go(false));
}
function rtStop() {
  clearTimeout(RT.tt); clearTimeout(RT.pt);
  try { if (RT.ch) SB.c.removeChannel(RT.ch); } catch (e) {}
  RT.ch = RT.on = RT.me = null; RT.seen = false; RT.pres = {};
  soLive();
}
function rtTrack(now) {
  if (!SB.user) return;
  SO.away = soIdle();
  clearTimeout(RT.tt);
  RT.tt = setTimeout(pbBeat, Math.max(now === true ? 300 : 1200, PB.sent + 5000 - Date.now()));
}
function rtSync() {
  const prev = RT.pres, P = {};
  if (Date.now() - PB.at < 110000) for (const k in PB.db) P[k] = PB.db[k];
  if (SB.user && PB.at) P[SB.user.id] = S.prefs.p_status === 'Nobody' ? { h: 1 } : { g: S.prefs.p_game === false || !cur ? null : cur.g.id, t: Date.now(), a: SO.away ? 1 : 0, p: SO.party ? 1 : 0 };
  RT.pres = P;
  const now = Date.now();
  if (RT.seen && S.prefs.n_on) (FR.list || []).forEach(f => { const id = f.friend_id; if (!blHas(id) && P[id] && !P[id].h && !(prev[id] && !prev[id].h) && now - (NT.on[id] || 0) > 600000) { NT.on[id] = now; ntPush({ k: 'online', from: id, t: auT('{u} is online').replace('{u}', soName(id)), tk: '{u} is online', tv: { u: soName(id) }, b: P[id].g ? auT('Playing {g}').replace('{g}', soGameName(P[id].g)) : '', bk: P[id].g ? 'Playing {g}' : '', bv: P[id].g ? { g: soGameName(P[id].g) } : {}, a: { type: 'chat', uid: id } }); } });
  if (!RT.seen) (FR.list || []).forEach(f => { if (P[f.friend_id]) NT.on[f.friend_id] = now; });
  RT.seen = true;
  rtLater('live', soLive, 400);
}
const RTS = {};
function rtSend(uid, p) {
  if (!SB.c || !uid) return Promise.resolve();
  if (uid === RT.me && RT.ch) { try { const r = RT.ch.send({ type: 'broadcast', event: 'n', payload: p }); return Promise.resolve(r).then(() => {}, () => {}); } catch (e) { return Promise.resolve(); } }
  const run = () => rtSend1(uid, p), q = RTS[uid] = (RTS[uid] || Promise.resolve()).then(run, run);
  q.then(() => { if (RTS[uid] === q) delete RTS[uid]; });
  return q;
}
function rtSend1(uid, p) {
  if (!SB.c || !uid) return Promise.resolve();
  return (window.gpRtPriv ? window.gpRtPriv(SB.c) : Promise.resolve(false)).catch(() => false).then(priv => new Promise(res => {
    let done = false;
    if (!SB.c || !priv) { res(); return; }
    const ch = SB.c.channel('u:' + uid, { config: { private: true } });
    const fin = () => { if (done) return; done = true; let r = null; try { r = SB.c.removeChannel(ch); } catch (e) {} Promise.resolve(r).then(res, res); };
    if (priv && typeof ch.httpSend === 'function') { Promise.resolve().then(() => ch.httpSend('n', p)).then(fin, fin); setTimeout(fin, 6000); return; }
    try { ch.subscribe(s => { if (s === 'SUBSCRIBED') ch.send({ type: 'broadcast', event: 'n', payload: p }).then(fin, fin); else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') fin(); }); } catch (e) { fin(); }
    setTimeout(fin, 6000);
  }));
}
function rtNudge(p) {
  const t = p && p.t;
  if (t === 'call') { if (typeof clIn === 'function') clIn(p); return; }
  if (t && DM.hk.n[t]) DM.hk.n[t].slice().forEach(fn => { try { fn(p); } catch (e) {} });
  if (t === 'cv') {
    if (cmRdSkip(p)) return;
    rtLater('dm', dmPoll, 700);
    if (DM.cv && p.k === DM.cv.k && p.i === DM.cv.id) rtLater('th', () => dmThread(), 250);
    return;
  }
  if ((t === 'ty' || t === 'rd') && p.k === 'group') {
    const g = typeof p.i === 'string' ? p.i : '', f = typeof p.f === 'string' ? p.f : '';
    if (t === 'rd' && SB.user && f === SB.user.id) { rtLater('dm', dmPoll, 700); return; }
    if (!cvRow('group', g) || !f || blHas(f) || (SB.user && f === SB.user.id)) return;
    if (t === 'rd') { if (cvIs('group', g)) rtLater('rd', () => dmThread(), 1500); return; }
    const T = SO.gty[g] || (SO.gty[g] = {});
    if (T[f] > Date.now() + 4000) return;
    T[f] = Date.now() + 6000;
    soTyDraw(); soList();
    return;
  }
  if (t === 'status') rtLater('st', () => adCheck(), 4000);
  else if (t === 'deleted') { AD.del = true; rtLater('st', () => adCheck(), 4000); }
  else if (t === 'profile') rtLater('pf', () => auLoadProfile().then(() => { auRender(); renderProfileBits(); }).catch(() => {}), 5000);
  else if (t === 'dm') rtLater('dm', dmPoll, 1500);
  else if (t === 'fr') rtLater('fr', frNudge, 3000);
  else if (t === 'bl') rtLater('bl', async () => { await blSync(); if (DM.open && blHas(DM.open)) dmBack(); NT.list = NT.list.filter(n => !blHas(n.from)); ntSave(); ntBadge(); await frLoad(); dmPoll(); soList(); if (DM.cv) dmRender(); }, 800);
  else if (t === 'ty' || t === 'rd') {
    const f = typeof p.f === 'string' ? p.f : '';
    if (!soFriend(f) || blHas(f)) return;
    if (t === 'ty' && SO.ty[f] > Date.now() + 4000) return;
    if (t === 'rd') { if (cvIs('dm', f)) rtLater('rd', () => dmThread(), 1500); return; }
    SO.ty[f] = Date.now() + 6000;
    soTyDraw(); soList();
  }
}

function soStatus(id) {
  const on = soOn(id);
  if (!on) return auT('Offline');
  const g = on.g ? soGameName(on.g) : '';
  if (on.p && g) return auT('In a party · {g}').replace('{g}', g);
  if (g) return on.a ? auT('Away · {g}').replace('{g}', g) : auT('Playing {g}').replace('{g}', g);
  return on.a ? auT('Away') : auT('Online');
}
function soLive() {
  const n = Date.now() - PB.at < 110000 ? Math.max(PB.n, 1) : 0, pill = $('#onl');
  if (pill) { pill.hidden = !SB.user || !n; pill.querySelector('b').textContent = numFmt(n); pill.title = auT(n === 1 ? '1 player online' : '{n} players online').replace('{n}', numFmt(n)); }
  cardPills();
  if (openK === 'friends' && FR.list) frDraw();
  if (DM.cv) dmHead();
  soList(); soDockSync();
  if (view === 'admin') {
    document.querySelectorAll('#adt tbody tr[data-uid]').forEach(tr => tr.classList.toggle('on', !!RT.pres[tr.dataset.uid]));
    const u = adCur(); if (u && !$('#adpanel').hidden) $('#adplive').innerHTML = adLiveTxt(u);
    if (AD.tab === 'stats') stLive();
  }
}

const NT = { list: [], key: '', on: {}, snd: 0, hold: 0, t: 0, sw: null, hov: false };
const ntTx = (n, f) => { const k = n[f + 'k']; if (!k) return n[f] || ''; const v = n[f + 'v'] || {}; return Object.keys(v).reduce((s, x) => s.split('{' + x + '}').join(v[x]), auT(k)); };
const ntKey = n => (n.k === 'image' || n.k === 'file' ? 'dm' : n.k) + '|' + (n.from || '') + '|' + (n.a && n.a.game || '');
const ntLife = k => k === 'invite' || k === 'join' ? 9000 : k === 'online' ? 4000 : 5500;
const NT_MAX = 3;
function ntLoad() {
  NT.key = SB.user ? 'gameplay:notifs:' + SB.user.id : 'gameplay:notifs';
  try { NT.list = JSON.parse(localStorage.getItem(NT.key) || '[]') || []; } catch (e) { NT.list = []; }
  if (!Array.isArray(NT.list)) NT.list = [];
  ntBadge();
}
function ntSave() { try { localStorage.setItem(NT.key, JSON.stringify(NT.list.slice(0, 60))); } catch (e) {} }
function ntBadge() {
  const n = NT.list.filter(x => !x.r).length, b = $('#nbtn em');
  if (b) { b.textContent = n > 9 ? '9+' : n; b.hidden = !n; }
  const fb = $('#abtn em'), u = DM.unread + (FR.req || []).filter(r => r.direction === 'incoming').length;
  if (fb) { fb.textContent = u > 9 ? '9+' : u; fb.hidden = !u; }
  const db = $('#sodl em');
  if (db) { db.textContent = DM.unread > 9 ? '9+' : DM.unread; db.hidden = !DM.unread; $('#sodl').classList.toggle('so-hot', !!DM.unread); }
  soDockSync();
  cgBadge();
}
function ntPush(n) {
  if (blHas(n.from)) return;
  const now = Date.now(), key = ntKey(n), i = NT.list.findIndex(x => !x.r && (x.key || ntKey(x)) === key && now - x.at < 600000);
  n.c = 1;
  if (i >= 0) { n.c = Math.min(99, (+NT.list[i].c || 1) + 1); NT.list.splice(i, 1); }
  n.id = now.toString(36) + Math.random().toString(36).slice(2, 6);
  n.at = now; n.r = false; n.key = key;
  NT.list.unshift(n);
  NT.list = NT.list.slice(0, 60);
  ntSave(); ntBadge();
  if (openK === 'notifs') { ntDraw(); return; }
  ntToast(n);
}
function ntIcon(k) { return k === 'dm' ? SO_ICO.chat : k === 'image' ? SO_ICO.img : k === 'file' ? FX_ICO.clip : k === 'invite' || k === 'join' ? SO_ICO.pad : k === 'game' ? SO_ICO.star : SO_ICO.user; }
function ntActLabel(n) { const a = n.a || {}; return a.type === 'join' ? 'Join' : a.type === 'invite' ? 'Invite' : a.type === 'chat' ? (n.k === 'online' ? 'Say hi' : 'Reply') : a.type === 'game' ? 'Play' : a.type === 'tg' ? a.lab || '' : a.type === 'friends' ? 'Open' : ''; }
const ntCount = c => +c > 1 ? `<em class="nt-c" aria-label="${esc(auT('{n} times').replace('{n}', +c))}">×${+c}</em>` : '';
function ntBox() {
  let box = $('#ntst');
  if (box) return box;
  box = document.createElement('div'); box.id = 'ntst'; box.className = 'ntst'; box.setAttribute('aria-live', 'polite');
  document.body.append(box);
  const open = on => { box.classList.toggle('nt-open', on); ntHold(on); };
  box.addEventListener('mouseenter', () => { NT.hov = true; open(true); });
  box.addEventListener('mouseleave', () => { NT.hov = false; if (!box.contains(document.activeElement)) open(false); });
  box.addEventListener('focusin', () => open(true));
  box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget) && !NT.hov) open(false); });
  document.addEventListener('pointerdown', e => { if (box.classList.contains('nt-open') && !NT.hov && !box.contains(e.target)) open(false); }, true);
  box.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target.closest('.nt-more')) { ntClear(); open(false); if (openK !== 'notifs') setOpen('notifs'); ntDraw(); return; }
    const el = e.target.closest('.nt');
    if (!el || el.dataset.sw) return;
    if (!box.classList.contains('nt-open') && el.dataset.i !== '0') { open(true); return; }
    const b = e.target.closest('[data-nt]');
    if (b && b.dataset.nt === 'x') { ntKill(el); return; }
    const n = NT.list.find(x => x.id === el.dataset.nid) || el._n;
    ntKill(el);
    if (n) { ntRead(n.id); ntAct(n); }
  });
  box.addEventListener('pointerdown', e => { const el = e.target.closest('.nt'); if (!el || e.pointerType === 'mouse' || e.target.closest('button')) return; NT.sw = { el, x: e.clientX, id: e.pointerId, dx: 0 }; });
  box.addEventListener('pointermove', e => { const s = NT.sw; if (!s || e.pointerId !== s.id) return; s.dx = e.clientX - s.x; if (Math.abs(s.dx) > 6) { s.el.style.transform = `translateX(${s.dx}px)`; s.el.style.opacity = String(Math.max(.2, 1 - Math.abs(s.dx) / 220)); } });
  const up = e => { const s = NT.sw; if (!s || e.pointerId !== s.id) return; NT.sw = null; if (Math.abs(s.dx) > 70) { s.el.dataset.sw = '1'; ntKill(s.el); } else { s.el.style.transform = ''; s.el.style.opacity = ''; } };
  box.addEventListener('pointerup', up);
  box.addEventListener('pointercancel', up);
  addEventListener('resize', () => ntLay());
  return box;
}
function ntToast(n) {
  if (AD.locked) return;
  const box = ntBox(), host = soHostEl(), now = Date.now(), lab = ntActLabel(n);
  if (box.parentNode !== host) host.append(box);
  let el = [...box.querySelectorAll('.nt')].find(x => x.dataset.key === n.key);
  const again = !!el;
  if (el) { clearTimeout(el._rm); el.classList.remove('out', 'nt-again'); el.style.transform = ''; el.style.opacity = ''; delete el.dataset.sw; }
  else { el = document.createElement('div'); el.className = 'nt'; el.dataset.key = n.key; }
  el.dataset.k = n.k; el.dataset.nid = n.id; el._n = n;
  el.innerHTML = `<span class="nt-i">${ntIcon(n.k)}</span><div class="nt-t"><b translate="no"><span>${esc(ntTx(n, 't'))}</span>${ntCount(n.c)}</b>${n.b ? `<span translate="no">${esc(ntTx(n, 'b'))}</span>` : ''}</div>${lab ? `<button class="btn2 pri" type="button" data-nt="go">${esc(auT(lab))}</button>` : ''}<button class="x" type="button" data-nt="x" aria-label="${esc(auT('Close'))}">${SO_ICO.x}</button>`;
  el.exp = NT.hold ? NT.hold + ntLife(n.k) : now + ntLife(n.k);
  box.prepend(el);
  if (again) el.classList.add('nt-again');
  if (now - NT.snd > 1500) { NT.snd = now; sfx('pop'); }
  ntLay();
}
function ntPos(box) {
  let top = '', right = '', width = '';
  if (box.parentNode === document.body) {
    const ch = $('#chat');
    if (matchMedia('(max-width:760px)').matches) {
      if (ch && !ch.hidden) { const m = ch.querySelector(SO.v === 'conv' ? '.ch-m' : '.so-fl'), r = m && m.getBoundingClientRect(); if (r && r.height) top = Math.round(r.top + 8) + 'px'; }
    } else {
      const hd = $('#top'), R = hd && hd.querySelector('.right'), B = hd && hd.querySelector('.brand');
      if (R && B) {
        const h = hd.getBoundingClientRect(), r = R.getBoundingClientRect(), b = B.getBoundingClientRect(), w = Math.min(360, r.left - b.right - 36);
        if (h.bottom <= 40) top = '12px';
        else if (w >= 280) { top = Math.round(h.top + Math.max(4, (h.height - 48) / 2)) + 'px'; right = Math.round(innerWidth - r.left + 12) + 'px'; width = Math.round(w) + 'px'; }
      }
    }
  }
  if (box.style.top !== top) box.style.top = top;
  if (box.style.right !== right) box.style.right = right;
  if (box.style.width !== width) box.style.width = width;
}
function ntLay() {
  const box = $('#ntst');
  if (!box) return;
  const L = [...box.querySelectorAll('.nt:not(.out)')], max = NT_MAX, h = L.length - max;
  L.forEach((el, i) => { el.hidden = i >= max; el.dataset.i = Math.min(i, max); });
  let more = box.querySelector('.nt-more');
  if (h > 0) {
    if (!more) { more = document.createElement('button'); more.type = 'button'; more.className = 'nt-more'; }
    more.textContent = auT(h === 1 ? '+1 more notification' : '+{n} more notifications').replace('{n}', h);
    box.append(more);
  } else if (more) more.remove();
  if (!L.length && box.classList.contains('nt-open') && !NT.hov) { box.classList.remove('nt-open'); ntHold(false); }
  ntPos(box);
  ntSched();
}
function ntSched() {
  const box = $('#ntst');
  clearTimeout(NT.t);
  if (!box || NT.hold) return;
  const L = [...box.querySelectorAll('.nt:not(.out)')];
  if (!L.length) return;
  NT.t = setTimeout(ntExpire, Math.max(60, Math.min(...L.map(el => el.exp)) - Date.now()));
}
function ntExpire() {
  const box = $('#ntst'), now = Date.now();
  if (!box || NT.hold) return;
  box.querySelectorAll('.nt:not(.out)').forEach(el => { if (el.exp <= now + 40) ntKill(el, true); });
  ntLay();
}
function ntKill(el, quiet) {
  if (!el || !el.isConnected || el.classList.contains('out')) return;
  el.classList.add('out');
  el._rm = setTimeout(() => { el.remove(); ntLay(); }, motionOK() && !el.hidden ? 200 : 0);
  if (!quiet) ntLay();
}
function ntHold(on) {
  const box = $('#ntst');
  if (on) { if (!NT.hold) { NT.hold = Date.now(); clearTimeout(NT.t); } return; }
  if (!NT.hold) return;
  const d = Date.now() - NT.hold, min = Date.now() + 2000;
  NT.hold = 0;
  if (box) box.querySelectorAll('.nt').forEach(el => { el.exp = Math.max(el.exp + d, min); });
  ntSched();
}
function ntClear() { const box = $('#ntst'); if (box) { box.querySelectorAll('.nt').forEach(el => { clearTimeout(el._rm); el.remove(); }); ntLay(); } }
function ntRead(id) { const n = NT.list.find(x => x.id === id); if (n && !n.r) { n.r = true; ntSave(); ntBadge(); } }
async function ntAct(n) {
  const a = n.a || {};
  if (a.type === 'chat') cvOpen(a.k === 'group' ? { k: 'group', id: a.gid } : { k: 'dm', id: a.uid });
  else if (a.type === 'join') { closeAll(); go(href(a.game, a.code), false); toast(auT('Joining the party…')); }
  else if (a.type === 'invite') soInvite(a.uid, soCan(a.game) ? a.game : null);
  else if (a.type === 'game') { closeAll(); go(href(a.game), false); }
  else if (a.type === 'tg' && typeof tgAct === 'function') tgAct(a);
  else if (a.type === 'friends') { if (openK !== 'friends') setOpen('friends'); }
  else if (a.type === 'cginv') cgInv();
}
function ntDraw() {
  const box = $('#nlist');
  if (!box) return;
  box.innerHTML = NT.list.length ? NT.list.map(n => `<button class="nrow${n.r ? '' : ' new'}" type="button" data-nid="${esc(n.id)}"><span class="nt-i">${ntIcon(n.k)}</span><span class="nt-t"><b translate="no"><span>${esc(ntTx(n, 't'))}</span>${ntCount(n.c)}</b>${n.b ? `<span translate="no">${esc(ntTx(n, 'b'))}</span>` : ''}<small>${esc(adAgo(new Date(n.at).toISOString()))}</small></span></button>`).join('') : `<div class="nofr">${esc(auT('No notifications yet.'))}</div>`;
  const all = $('#nall'), had = !!all && document.activeElement === all;
  if (all) all.hidden = !NT.list.some(n => !n.r);
  if (had && all.hidden) { const r = box.querySelector('.nrow'); (r || $('#nbtn')).focus({ preventScroll: true }); }
}

const DM = { inbox: [], last: {}, open: null, cv: null, msgs: [], urls: new Map(), unread: 0, first: true, t: 0, busy: false, prev: null, since: null, seen: [], more: false, grp: {}, dr: {}, dk: '', rp: null, ed: null, keep: '', sys: Object.create(null), hk: { open: [], n: {} }, miss: false, read: 0, nw: 0, nwId: 0, fq: null, shown: new Set(), full: false, ob: false };
const SO_RX = ['👍', '❤️', '😂', '😮', '😢', '🔥'];
const SO_MUTE = [[60, 'For 1 hour'], [480, 'For 8 hours'], [10080, 'For 1 week'], [-1, 'Always']];
const cvKey = c => c ? c.k + ':' + c.id : '';
const cvIs = (k, id) => !!DM.cv && DM.cv.k === k && DM.cv.id === id;
const cvRow = (k, id) => DM.inbox.find(c => c.k === k && c.id === id) || null;
const cvMuted = c => !!(c && c.muted_until && (c.muted_until === 'infinity' || Date.parse(c.muted_until) > Date.now()));
const cvUn = c => c ? +c.unread || (c.marked ? 1 : 0) : 0;
const cvSum = () => DM.inbox.reduce((n, c) => n + (cvMuted(c) || cvIs(c.k, c.id) || c.archived_at ? 0 : cvUn(c)), 0);
const soConvOf = id => typeof id === 'string' && id.indexOf('g:') === 0 ? { k: 'group', id: id.slice(2) } : { k: 'dm', id };
const cvPid = () => DM.cv ? (DM.cv.k === 'group' ? 'g:' : '') + DM.cv.id : null;
const soHue = s => { let h = 0; for (const ch of String(s || '')) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
const soInit = n => esc((Array.from(String(n || '?').trim())[0] || '?').toUpperCase());
const soMyName = () => SB.prof && (SB.prof.display_name || SB.prof.username) || auT('You');
const soInitU = (uid, n) => soInit(SB.user && uid === SB.user.id ? soMyName() : n);
const taFit = ta => { cmTa(ta); ta.style.height = ''; if (!ta.value || !ta.offsetParent) return; ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; };
const soCalls = () => !!(window.Ameplay && Ameplay.calls && typeof Ameplay.calls.start === 'function' && (typeof Ameplay.calls.supported !== 'function' || Ameplay.calls.supported()));
const soStrip = h => { try { const b = new DOMParser().parseFromString(String(h || ''), 'text/html').body; b.querySelectorAll('button').forEach(x => x.remove()); return (b.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } };
const soAnd = (L, x = 0) => { const t = L.length + x, s = L.slice(0, 5); if (t < 2) return L[0] || ''; if (t <= 6 && !x) return auT('{a} and {b}').replace('{a}', L.slice(0, -1).join(', ')).replace('{b}', L[L.length - 1]); return s.length ? auT('{a} and {b}').replace('{a}', s.join(', ')).replace('{b}', auT('{n} others').replace('{n}', t - s.length)) : auT('{n} others').replace('{n}', t); };
const soTyText = L => L.length === 1 ? auT('{u} is typing…').replace('{u}', L[0]) : L.length === 2 ? auT('{a} and {b} are typing…').replace('{a}', L[0]).replace('{b}', L[1]) : auT('Several people are typing…');
function cvTitle(c) {
  if (!c) return '';
  if (c.k === 'group') { const g = DM.grp[c.id], r = cvRow('group', c.id); return (g && g.name) || (r && r.name) || auT('Group chat'); }
  const f = soFriend(c.id), r = cvRow('dm', c.id);
  return f ? f.display_name || f.username || '?' : r && r.name || auT('A friend');
}
function soUName(uid, gid, hint) {
  if (SB.user && uid === SB.user.id) return auT('You');
  const f = soFriend(uid);
  if (f) return f.display_name || f.username || '?';
  const G = DM.grp[gid || (DM.cv && DM.cv.k === 'group' ? DM.cv.id : '')], x = G && (G.members || []).find(m => m.id === uid);
  if (x) return x.name || x.username || '?';
  if (hint) return hint;
  const m = DM.msgs.find(y => y.from === uid && y.name);
  return m ? m.name : auT('Someone');
}
function cvAv(c) {
  if (c.k === 'group') {
    const r = cvRow('group', c.id), g = DM.grp[c.id], pic = (g ? g.pic : r && r.pic) || '', hue = +(g && g.hue != null ? g.hue : r && r.hue != null ? r.hue : 265) || 0;
    const ini = cvTitle(c).split(/\s+/).filter(Boolean).slice(0, 2).map(soInit).join('');
    return `<span class="pic so-gav" style="--h:${hue}">${pic ? `<img data-path="${esc(pic)}" alt="">` : ini || SO_ICO.grp}</span>`;
  }
  return `<span class="pic">${soInit(cvTitle(c))}<i class="fr-dot${soDot(soOn(c.id))}"></i></span>`;
}
function cvMembers(c) {
  const me = SB.user ? SB.user.id : '';
  if (c.k === 'dm') { const f = soFriend(c.id), r = cvRow('dm', c.id); return [{ id: c.id, username: f ? f.username : r ? r.username : '', name: cvTitle(c), online: !!soOn(c.id), role: null }]; }
  const G = DM.grp[c.id];
  if (!G) grpLoad(c.id);
  return (G && G.members || []).filter(m => m.id !== me).map(m => ({ id: m.id, username: m.username, name: soUName(m.id, c.id, m.name), online: !!soOn(m.id), role: m.role }));
}
function cvFire() {
  const c = Ameplay.chat.current();
  DM.hk.open.slice().forEach(fn => { try { fn(c); } catch (e) {} });
}
async function dmPoll() {
  if (!SB.user) return;
  const me = SB.user.id, my = DM.pq = (DM.pq || 0) + 1;
  let r = null;
  if (!DM.miss) { try { r = await adRpc('chat_inbox'); } catch (e) { if (!sbMissing(e)) return; DM.miss = true; } }
  if (DM.miss) { try { r = (await adRpc('dm_inbox') || []).map(c => Object.assign({ k: 'dm', id: c.other_id, last_from: c.last_mine ? me : c.other_id }, c)); } catch (e) { return; } }
  if (!SB.user || SB.user.id !== me || my !== DM.pq) return;
  const L = (Array.isArray(r) ? r : []).filter(c => c && c.id && (c.k === 'group' || !blHas(c.id)));
  L.forEach(c => {
    if (c.k === 'dm') c.other_id = c.id;
    c.last_mine = !!c.last_from && c.last_from === me;
    const key = c.k + ':' + c.id, was = DM.last[key], fresh = !DM.first && !c.last_mine && +c.last_id > (was || 0) && c.last_kind !== 'system' && !c.last_del;
    DM.last[key] = +c.last_id || 0;
    if (c.k === 'group' && !DM.first && was === undefined && !c.last_mine && c.last_kind === 'system' && !cvMuted(c) && !cgDnd() && S.prefs.n_msg !== false) ntPush({ k: 'dm', from: 'g:' + c.id, t: c.name, b: auT('{u} added you to the group').replace('{u}', c.last_name || auT('Someone')), a: { type: 'chat', k: 'group', gid: c.id } });
    if (!fresh) return;
    if (c.k === 'dm') { delete SO.ty[c.id]; if (soAuto(c)) return; }
    else if (SO.gty[c.id]) delete SO.gty[c.id][c.last_from];
    if ((cvMuted(c) && !cgMent(c)) || blHas(c.last_from) || cgDnd()) return;
    if (!(cvIs(c.k, c.id) && document.visibilityState === 'visible')) dmNotify(c);
  });
  DM.first = false; DM.inbox = L;
  cmGot(L);
  DM.unread = cvSum();
  ntBadge();
  if (openK === 'friends' && FR.list) frDraw();
  soList();
  if (DM.cv) { dmHead(); dmThread(); }
}
function soAuto(c) {
  const m = c.last_meta || {}, id = c.other_id;
  if (c.last_kind === 'invite' && SO.want && SO.want.id === id && Date.now() - SO.want.t < 180000 && m.game && m.code) {
    SO.want = null;
    dmClose(); closeAll();
    go(href(m.game, m.code), false);
    toast(auT('{u} let you in. Joining the party…').replace('{u}', soName(id)));
    return true;
  }
  if (c.last_kind === 'join') {
    const p = soParty();
    if (!p || S.prefs.p_inv === 'Nobody' || soCool('auto:' + id, 15000)) return false;
    soDm(id, 'invite', p, true).then(() => ntPush({ k: 'join', from: id, t: auT('{u} is joining your party').replace('{u}', soName(id)), b: soGameName(p.game) + ' · ' + auT('Code {c}').replace('{c}', p.code), a: { type: 'chat', uid: id } })).catch(() => dmNotify(c));
    return true;
  }
  return false;
}
function dmNotify(c) {
  const P = S.prefs, m = c.last_meta || {}, g = c.k === 'group', from = g ? 'g:' + c.id : c.id, who = g ? c.last_name || soUName(c.last_from, c.id) : soName(c.id);
  if (c.last_kind === 'invite') { if (P.n_inv === false || P.p_inv === 'Nobody') return; ntPush({ k: 'invite', from, t: g ? auT('{u} invited {g} to play').replace('{u}', who).replace('{g}', c.name || '') : auT('{u} invited you to play').replace('{u}', who), b: soGameName(m.game), a: { type: 'join', game: m.game, code: m.code, uid: g ? null : c.id } }); return; }
  if (c.last_kind === 'join') { if (g || P.n_inv === false || P.p_inv === 'Nobody') return; ntPush({ k: 'join', from, t: auT('{u} wants to join your party').replace('{u}', who), b: soGameName(m.game), a: { type: 'invite', game: m.game, uid: c.id } }); return; }
  if (P.n_msg === false) return;
  const b = cgBody(c) || (c.last_kind === 'game' && typeof tgPreview === 'function' ? tgPreview('game', m) : c.last_kind === 'image' ? auT('Sent a picture') : c.last_kind === 'file' ? auT('Sent a file') : String(c.last_body || '').slice(0, 140));
  if (!cgNotify(c, g ? c.name || auT('Group chat') : who, g ? who + ': ' + b : b, cgMent(c))) return;
  ntPush({ k: c.last_kind === 'image' ? 'image' : c.last_kind === 'file' ? 'file' : 'dm', from, t: g ? c.name || auT('Group chat') : who, b: g ? who + ': ' + b : b, a: { type: 'chat', k: c.k, uid: g ? null : c.id, gid: g ? c.id : null } });
}
async function cvSend(cv, kind, body, meta, reply) {
  const g = cv.k === 'group';
  let id;
  if (DM.miss && !g) id = await adRpc('dm_send', { p_to: cv.id, p_kind: kind, p_body: body || null, p_meta: meta || {} });
  else id = await adRpc('chat_send', { p_kind: cv.k, p_id: cv.id, p_type: kind, p_body: body || null, p_meta: meta || {}, p_reply: reply || null });
  if (DM.miss && !g) rtLater('s:' + cv.id, () => rtSend(cv.id, { t: 'dm' }), 1200);
  track('dm', { act: kind });
  if (cvIs(cv.k, cv.id)) dmThread(); else dmPoll();
  return id;
}
const dmSend = (uid, kind, body, meta) => cvSend(soConvOf(uid), kind, body, meta);

function soHostEl() { return document.fullscreenElement || (gamebox.classList.contains('pfs') ? gamebox : document.body); }
function soPlace() {
  const h = soHostEl();
  ['#sodl', '#chat', '#ntst', '#soLight'].forEach(s => { const el = $(s); if (el && el.parentNode !== h) h.append(el); });
}
function soDockSync() {
  const b = $('#sodl');
  if (!b) return;
  b.hidden = !SB.user || !!AD.locked;
  const n = (FR.list || []).filter(f => soOn(f.friend_id)).length, o = b.querySelector('.so-dlo');
  o.hidden = !n; o.querySelector('b').textContent = n;
  b.setAttribute('aria-label', auT('Chat') + (DM.unread ? ' · ' + auT('{n} unread').replace('{n}', DM.unread) : '') + (n ? ' · ' + auT('{n} friends online').replace('{n}', n) : ''));
}
function soSave() { if (!SO.key) return; const el = $('#chat'), l = SO.last; try { localStorage.setItem(SO.key, JSON.stringify({ o: !!(el && !el.hidden), v: SO.v, u: l && l.k === 'dm' ? l.id : null, g: l && l.k === 'group' ? l.id : null })); } catch (e) {} }
function soView(v) {
  SO.v = v;
  const el = soChatEl();
  el.classList.toggle('so-v-list', v === 'list'); el.classList.toggle('so-v-conv', v === 'conv');
  el.setAttribute('aria-label', v === 'list' ? auT('Chats') : auT('Chat with {u}').replace('{u}', cvTitle(DM.cv)));
  if (!el.hidden) ntLay();
}
function soShow(on) {
  const el = soChatEl(), b = $('#sodl');
  if (on) { soPlace(); vis(el, true); document.body.classList.add('chat-open'); }
  else { soMenuX(true); vis(el, false); document.body.classList.remove('chat-open'); }
  if (b) b.setAttribute('aria-expanded', String(on));
  ntLay(); setTimeout(ntLay, 260);
}
function soDock() {
  const el = soChatEl();
  if (!el.hidden) { dmClose(); return; }
  closeAll();
  const l = SO.last;
  if (SO.v === 'conv' && l && (l.k === 'group' ? !!cvRow('group', l.id) : !!soFriend(l.id))) { cvOpen(l); return; }
  soView('list'); soShow(true); soList(); soSave();
  if (!FR.list) frLoad().then(soList);
  if (!auCoarse()) el.querySelector('.so-sr input').focus({ preventScroll: true });
}
function dmDraftSave() { if (DM.dk) try { localStorage.setItem(DM.dk, JSON.stringify(DM.dr)); } catch (e) {} }
function dmDraftKeep() {
  const el = $('#chat'), k = cvKey(DM.cv);
  if (!el || !k || DM.ed) return;
  const v = el.querySelector('.ch-f textarea').value;
  if (v.trim()) DM.dr[k] = v.slice(0, 2000); else delete DM.dr[k];
  dmDraftSave();
}
function cvLeave() {
  clearInterval(DM.t); dmDraftKeep();
  const had = !!DM.cv;
  if (DM.ed) { DM.ed = null; DM.keep = ''; }
  DM.cv = null; DM.open = null; DM.rp = null; DM.fq = null;
  soMenuX(true); soOvX(true); dmUrlsDrop();
  return had;
}
function dmBack() {
  const had = cvLeave();
  soPick(false); soView('list'); soList(); soSave(); dmPoll();
  DM.unread = cvSum(); ntBadge();
  if (had) cvFire();
  const i = $('#chat .so-sr input'); if (i && !auCoarse()) i.focus({ preventScroll: true });
}
function dmClose() {
  const el = $('#chat'), had = cvLeave();
  if (el) soShow(false);
  soSave();
  if (had) cvFire();
}
function soChatEl() {
  let el = $('#chat');
  if (el) return el;
  el = document.createElement('aside');
  el.id = 'chat'; el.className = 'chat so-v-list'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', auT('Chats'));
  const xb = `<button class="x" type="button" data-ch="close" aria-label="${esc(auT('Minimize chat'))}" title="${esc(auT('Minimize chat'))}">${SO_ICO.min}</button>`;
  const ib = (k, i, t, x) => `<button class="x" type="button" data-ch="${k}" aria-label="${esc(auT(t))}" title="${esc(auT(t))}"${x || ''}>${i}</button>`;
  el.innerHTML = `<div class="so-lv"><div class="ch-h so-lh"><span class="so-li">${SO_ICO.chat}</span><div class="ch-n"><b>${esc(auT('Chats'))}</b><span class="ch-s so-lc"></span></div>${ib('gnew', SO_ICO.grp, 'New group')}${ib('find', SO_ICO.add, 'Add friends')}${xb}</div><label class="so-sr">${SO_ICO.find}<input type="search" placeholder="${esc(auT('Search chats and friends'))}" aria-label="${esc(auT('Search chats and friends'))}" autocomplete="off" spellcheck="false" maxlength="40"></label><div class="so-fl"></div></div>` +
    `<div class="so-cv"><div class="ch-h"><button class="x so-bk" type="button" data-ch="back" aria-label="${esc(auT('Back to chats'))}" title="${esc(auT('Back to chats'))}">${SO_ICO.back}<em hidden></em></button><button class="so-hd" type="button" data-ch="info"></button><span class="ch-calls"></span>${ib('hmenu', SO_ICO.vdots, 'Chat options', ' aria-haspopup="menu"')}${xb}</div><div class="ch-banner"></div><div class="ch-fd" hidden><label class="so-sr">${SO_ICO.find}<input type="search" placeholder="${esc(auT('Search in this chat'))}" aria-label="${esc(auT('Search in this chat'))}" autocomplete="off" maxlength="100"></label><span class="ch-fdn" aria-live="polite"></span>${ib('fdp', SO_ICO.up, 'Earlier result')}${ib('fdn', SO_ICO.down, 'Later result')}${ib('fdx', SO_ICO.x, 'Close search')}</div><div class="ch-acts"></div><div class="ch-mw"><div class="ch-m" translate="no" aria-live="polite"></div><button class="ch-jl" type="button" data-ch="latest" hidden aria-label="${esc(auT('Jump to the latest message'))}" title="${esc(auT('Jump to the latest message'))}">${SO_ICO.down}<em hidden></em></button></div><div class="so-ty" aria-live="polite" hidden></div><div class="ch-rb" hidden></div><div class="note ch-note" role="status"></div><form class="ch-f" novalidate><button class="ch-ib" type="button" data-ch="img" aria-label="${esc(auT('Send a picture'))}" title="${esc(auT('Send a picture'))}">${SO_ICO.img}</button><button class="ch-ib" type="button" data-ch="file" aria-expanded="false" aria-controls="chfh" aria-label="${esc(auT('Send a file'))}" title="${esc(auT('Send a file'))}">${FX_ICO.clip}</button><input type="file" accept="image/*" hidden><input type="file" class="ch-fi" accept="${FX_ACCEPT}" hidden><div class="ch-fh" id="chfh" hidden><b>${esc(auT('Send a file'))}</b><p>${esc(auT(FX_LIMITS))}</p><p class="ch-fhw">${esc(auT('Only you and your friend can open it. Pictures are made smaller before they are sent.'))}</p><button class="btn2 pri" type="button" data-ch="pickf">${FX_ICO.clip}<span>${esc(auT('Choose a file'))}</span></button></div><textarea rows="1" maxlength="2000" aria-label="${esc(auT('Message'))}"></textarea><button class="ch-sb" type="submit" aria-label="${esc(auT('Send'))}">${SO_ICO.send}</button></form>` +
    `<div class="so-pk" hidden><div class="ch-h"><button class="x" type="button" data-ch="pkx" aria-label="${esc(auT('Back'))}">${SO_ICO.back}</button><div class="ch-n"><b class="so-pt"></b><span class="ch-s">${esc(auT('A party starts and your invite goes out with the code.'))}</span></div></div><div class="so-pl"></div></div></div><div class="so-dropn" aria-hidden="true"><span>${esc(auT('Drop a picture or a file to send it'))}<small>${esc(auT(FX_LIMITS))}</small></span></div>`;
  document.body.append(el);
  ['pointerdown', 'wheel', 'keydown', 'touchstart'].forEach(k => el.addEventListener(k, () => { if (!DM.engaged) { DM.engaged = true; dmLater(); } }, { passive: true }));
  const mbox = el.querySelector('.ch-m');
  mbox.addEventListener('scroll', () => { DM.end = mbox.scrollHeight - mbox.scrollTop - mbox.clientHeight < 40; dmLater(); dmScroll(); }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(() => { if (DM.end !== false) mbox.scrollTop = mbox.scrollHeight; }).observe(mbox);
  const ta = el.querySelector('.ch-f textarea'), fi = el.querySelector('.ch-f input[type=file]'), ff = el.querySelector('.ch-fi'), sr = el.querySelector('.so-lv .so-sr input'), fd = el.querySelector('.ch-fd input');
  el.addEventListener('click', e => {
    if (Date.now() - MN.lpAt < 650) { e.preventDefault(); e.stopPropagation(); return; }
    const b = e.target.closest('[data-ch]');
    if (b && b.dataset.ch === 'go' && b.closest('.inv-off')) return;
    if (!(b && b.dataset.ch === 'file') && !e.target.closest('.ch-fh')) dmFileTip(false);
    if (b) { if (b.tagName === 'A') e.preventDefault(); e.stopPropagation(); dmAct(b.dataset.ch, b); return; }
    const im = e.target.closest('.ch-pic img'); if (im && im.src) soLight(im.src);
  });
  el.addEventListener('submit', e => { e.preventDefault(); if (e.target.closest('.so-ren')) grpRenSave(); else dmSendText(); });
  el.addEventListener('keydown', e => {
    e.stopPropagation();
    const ov = el.querySelector('.so-ov');
    if (e.key === 'Escape') {
      e.preventDefault();
      if (ov) { soOvX(); return; }
      if (!el.querySelector('.ch-fh').hidden) { dmFileTip(false); el.querySelector('[data-ch="file"]').focus({ preventScroll: true }); return; }
      if (!el.querySelector('.so-pk').hidden) { soPick(false); return; }
      if (DM.fq && SO.v === 'conv') { dmFind(false); return; }
      if ((DM.rp || DM.ed) && SO.v === 'conv') { dmBarX(); ta.focus({ preventScroll: true }); return; }
      dmClose(); const b = $('#sodl'); if (b && !b.hidden) b.focus({ preventScroll: true });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'f' || e.key === 'F') && DM.cv && SO.v === 'conv' && !ov) { e.preventDefault(); dmFind(true); return; }
    if (e.target === ta && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); dmSendText(); return; }
    if (e.target === ta && e.key === 'ArrowUp' && !ta.value && !DM.ed) { const m = DM.msgs.slice().reverse().find(x => x.mine && x.kind === 'text' && !x.deleted_at); if (m && dmCanEdit(m)) { e.preventDefault(); dmEditStart(m); } return; }
    if (e.target === fd && e.key === 'Enter') { e.preventDefault(); dmFindGo(e.shiftKey ? 1 : -1); return; }
    if (e.target === sr && e.key === 'ArrowDown') { e.preventDefault(); const f = el.querySelector('.so-fl .so-fb'); if (f) f.focus(); return; }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.classList && e.target.classList.contains('so-fb')) { e.preventDefault(); const L = [...el.querySelectorAll('.so-fl .so-fb')], n = L[L.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1)]; if (n) n.focus(); else if (e.key === 'ArrowUp') sr.focus(); }
  });
  el.addEventListener('keyup', e => e.stopPropagation());
  el.addEventListener('contextmenu', soCtx);
  soPressOn(el);
  ta.addEventListener('input', () => {
    taFit(ta);
    const cv = DM.cv;
    if (cv && !DM.ed) { const k = cvKey(cv); if (ta.value.trim()) DM.dr[k] = ta.value.slice(0, 2000); else delete DM.dr[k]; rtLater('dr', dmDraftSave, 800); }
    if (ta.value.trim() && cv && SB.user && !DM.ed && Date.now() - SO.tyAt > 3000) { SO.tyAt = Date.now(); if (cv.k === 'dm') rtSend(cv.id, { t: 'ty', f: SB.user.id }); else if (!DM.miss) adRpc('chat_typing', { p_kind: 'group', p_id: cv.id }).catch(() => {}); }
  });
  ta.addEventListener('paste', e => { const L = [...(e.clipboardData && e.clipboardData.files || [])]; if (L.length) { e.preventDefault(); dmAttach(L); } });
  sr.addEventListener('input', () => { SO.q = soFold(sr.value.trim().replace(/^@/, '')); soList(); });
  fd.addEventListener('input', () => { clearTimeout(DM.fqt); DM.fqt = setTimeout(() => dmFindRun(fd.value.trim()), 300); });
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; fi.value = ''; if (f) dmImage(f); });
  ff.addEventListener('change', () => { const L = [...(ff.files || [])]; ff.value = ''; dmAttach(L); });
  el.addEventListener('dragover', e => { if (DM.cv && e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); el.classList.add('so-drop'); } });
  el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('so-drop'); });
  el.addEventListener('drop', e => { e.preventDefault(); el.classList.remove('so-drop'); if (DM.cv) dmAttach([...(e.dataTransfer && e.dataTransfer.files || [])]); });
  cgEl(el);
  cmInit(el);
  return el;
}
function soPreview(c) {
  const m = c.last_meta || {}, k = c.last_kind, g = c.k === 'group';
  if (!c.last_id) return g ? auT('{n} members').replace('{n}', c.members || 0) : '';
  if (c.last_del) return c.last_mine ? auT('You deleted this message') : auT('This message was deleted');
  if (k === 'system') return soStrip(dmSys({ id: c.last_id, from: c.last_from, at: c.last_at, kind: 'system', meta: m, name: c.last_name }, { k: c.k, id: c.id }));
  const s = cmPv(c) || cgPv(c) || (k === 'game' && typeof tgPreview === 'function' ? tgPreview(k, m) : k === 'image' ? auT('Picture') : k === 'file' ? auT('File · {n}').replace('{n}', m.name || c.last_body || '') : k === 'invite' ? auT('Party invite · {g}').replace('{g}', soGameName(m.game)) : k === 'join' ? auT('Asked to join · {g}').replace('{g}', soGameName(m.game)) : String(c.last_body || '').split('\n')[0]);
  if (c.last_mine) return auT('You: {m}').replace('{m}', s);
  if (g && blHas(c.last_from)) return auT('Message from a player you blocked');
  return g ? (c.last_name || auT('Someone')) + ': ' + s : s;
}
function soWhen(t) {
  const d = new Date(t), n = new Date();
  if (isNaN(d)) return '';
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === new Date(n - 864e5).toDateString()) return auT('Yesterday');
  if (n - d < 6 * 864e5) return d.toLocaleDateString([], { weekday: 'short' });
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}
function soDay(t) {
  const d = new Date(t), n = new Date(), y = new Date(n - 864e5);
  if (d.toDateString() === n.toDateString()) return auT('Today');
  if (d.toDateString() === y.toDateString()) return auT('Yesterday');
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: d.getFullYear() === n.getFullYear() ? undefined : 'numeric' });
}
function soRowHtml(c) {
  const g = c.k === 'group', id = c.id, o = g ? null : soOn(id), n = c.none ? 0 : cvUn(c), mu = !c.none && cvMuted(c), name = cvTitle(c), now = Date.now(), f = g ? null : soFriend(id);
  let ty = '';
  if (!g && SO.ty[id] > now) ty = auT('typing…');
  if (g) { const T = SO.gty[id] || {}, L = Object.keys(T).filter(u => T[u] > now && !blHas(u)).map(u => soUName(u, id)); if (L.length) ty = soTyText(L); }
  const dr = !cvIs(c.k, id) && DM.dr[c.k + ':' + id];
  const pv = ty ? `<span class="so-pv so-typ">${esc(ty)}</span>` : dr ? `<span class="so-pv"><i class="so-drf">${esc(auT('Draft'))}:</i> ${esc(String(dr).split('\n')[0])}</span>` : `<span class="so-pv">${esc(c.none ? '@' + (f && f.username || '') : soPreview(c))}</span>`;
  const st = g ? auT('{n} members').replace('{n}', c.members || 0) : soStatus(id);
  const lab = name + ', ' + (g ? auT('Group chat') + ', ' : '') + st + (n ? ', ' + auT('{n} unread').replace('{n}', n) : '') + (mu ? ', ' + auT('Muted') : '') + (c.pinned_at ? ', ' + auT('Pinned') : '') + cgLab(c);
  const ic = (c.pinned_at ? `<span class="so-ic" title="${esc(auT('Pinned'))}">${SO_ICO.pin}</span>` : '') + (mu ? `<span class="so-ic" title="${esc(auT('Muted'))}">${SO_ICO.mute}</span>` : '') + cgRowIc(c);
  return `<div class="so-fr${n ? ' un' : ''}${!g && !o ? ' off' : ''}${mu ? ' mu' : ''}" data-k="${esc(c.k)}" data-id="${esc(id)}"><button class="so-fb" type="button" data-ch="${g ? 'sg' : 'so'}" data-id="${esc(id)}" aria-label="${esc(lab)}">${cvAv(c)}<span class="so-ft"><span class="so-fn"><b translate="no">${esc(name)}</b>${cgRowB(c)}${!c.none && c.last_at ? `<time>${esc(soWhen(c.last_at))}</time>` : ''}</span><small class="so-st${o ? o.a ? ' aw' : ' on' : ''}">${esc(st)}</small><span class="so-fn2" translate="no">${pv}${ic}${n ? `<em>${n > 9 ? '9+' : n}</em>` : ''}</span></span></button><button class="so-rm" type="button" data-ch="cmenu" data-k="${esc(c.k)}" data-id="${esc(id)}" aria-haspopup="menu" aria-label="${esc(auT('More options for {u}').replace('{u}', name))}" title="${esc(auT('More options'))}">${SO_ICO.dots}</button></div>`;
}
function soList() {
  const el = $('#chat');
  if (!el || el.hidden || SO.v !== 'list') return;
  const box = el.querySelector('.so-fl'), q = SO.q, all = FR.list;
  const req = (FR.req || []).filter(r => r.direction === 'incoming').length;
  const on = (all || []).filter(f => soOn(f.friend_id)).length;
  el.querySelector('.so-lc').textContent = all ? auT('{n} online').replace('{n}', on) + ' · ' + auT(all.length === 1 ? '1 friend' : '{n} friends').replace('{n}', all.length) : '';
  if (!all) { box.innerHTML = '<i class="sk sk-row"></i>'.repeat(3); return; }
  const hit = (n, u) => !q || soFold(u).includes(q) || soFold(n).includes(q);
  const C = DM.inbox.filter(c => (c.k === 'group' || soFriend(c.id)) && hit(cvTitle(c), c.username) && cgKeep(c)).sort((a, b) => !!b.pinned_at - !!a.pinned_at || (Date.parse(b.pinned_at) || 0) - (Date.parse(a.pinned_at) || 0) || (Date.parse(b.last_at) || 0) - (Date.parse(a.last_at) || 0));
  const has = new Set(DM.inbox.filter(c => c.k === 'dm').map(c => c.id));
  const rank = f => { const o = soOn(f.friend_id); return o ? (o.p ? 3 : o.g ? 2 : 1) - (o.a ? 1.5 : 0) : 0; };
  const F = all.filter(f => cgShowF() && !has.has(f.friend_id) && hit(f.display_name, f.username)).sort((a, b) => rank(b) - rank(a) || (a.display_name || a.username || '').localeCompare(b.display_name || b.username || ''));
  const tot = DM.inbox.reduce((n, c) => n + (c.archived_at ? 0 : cvUn(c)), 0);
  const sec = (t, L) => L.length ? `<div class="so-sh">${esc(t)} — ${L.length}</div>` + L.join('') : '';
  let h = req ? `<button class="so-req" type="button" data-ch="find">${SO_ICO.add}<span>${esc(auT(req === 1 ? '1 friend request' : '{n} friend requests').replace('{n}', req))}</span></button>` : '';
  if (tot && !q) h += `<div class="so-ra"><span>${esc(auT('{n} unread').replace('{n}', tot > 99 ? '99+' : tot))}</span><button class="au-link" type="button" data-ch="readall">${SO_ICO.read}<span>${esc(auT('Mark all as read'))}</span></button></div>`;
  if (!all.length && !C.length) h += `<div class="so-empty">${SO_ICO.user}<b>${esc(auT('No friends yet'))}</b><span>${esc(auT('Add friends to chat with them, one to one or in a group.'))}</span><button class="btn2 pri" type="button" data-ch="find">${esc(auT('Find friends'))}</button></div>`;
  else if (!C.length && !F.length) h += `<div class="so-empty"><span>${esc(auT('Nothing matches “{q}”.').replace('{q}', q))}</span></div>`;
  else h += sec(auT('Chats'), C.map(soRowHtml)) + sec(C.length ? auT('Other friends') : auT('Friends'), F.map(f => soRowHtml({ k: 'dm', id: f.friend_id, none: true })));
  const ae = document.activeElement, fk = ae && ae.closest && ae.closest('.so-fl .so-fr') ? [ae.dataset.ch, ae.dataset.id] : null;
  box.innerHTML = cgWrap(h, C, F, q);
  box.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
  if (fk) { const g = box.querySelector(`[data-ch="${CSS.escape(fk[0] || '')}"][data-id="${CSS.escape(fk[1] || '')}"]`); if (g) g.focus({ preventScroll: true }); }
}
async function cvOpen(cv, auto) {
  if (!SB.user || !cv || !cv.id) return;
  const k = cv.k === 'group' ? 'group' : 'dm', id = cv.id, key = k + ':' + id;
  DM.engaged = !auto;
  if (!FR.list) await frLoad();
  if (k === 'dm' && !soFriend(id)) { toast(auT('You can only chat with friends')); return; }
  if (k === 'group' && !cvRow('group', id)) { await dmPoll(); if (!cvRow('group', id)) { toast(auT('You are not in this group.')); return; } }
  const el = soChatEl();
  if (openK) closeAll();
  if (cvKey(DM.cv) !== key) {
    cvLeave();
    const c = cvRow(k, id);
    DM.cv = { k, id }; DM.open = k === 'dm' ? id : null;
    DM.msgs = []; DM.prev = null; DM.since = null; DM.seen = []; DM.more = false; DM.nw = 0; DM.nwId = 0; DM.read = c ? +c.my_read || 0 : 0;
    SO.more = false; SO.rep = SO.bc = null;
    el.querySelector('.ch-m').innerHTML = '<i class="sk sk-msg"></i>'.repeat(3);
    el.querySelector('.ch-calls').innerHTML = ''; el.querySelector('.ch-banner').innerHTML = '';
    const ta = el.querySelector('.ch-f textarea'); ta.value = DM.dr[key] || ''; taFit(ta);
    soPick(false); dmBar(); dmFind(false);
    if (c && c.marked && !DM.miss) { c.marked = false; adRpc('chat_read', { p_kind: k, p_id: id, p_upto: 0 }).catch(() => {}); }
    if (k === 'group') grpLoad(id);
  }
  SO.last = { k, id };
  soView('conv'); dmHead(); auMsg2(''); soTyDraw();
  soShow(true); soSave();
  DM.unread = cvSum(); ntBadge();
  cvFire();
  await dmThread();
  if (!auto && !auCoarse() && cvIs(k, id)) el.querySelector('.ch-f textarea').focus({ preventScroll: true });
  clearInterval(DM.t); DM.t = setInterval(() => { if (DM.cv && document.visibilityState === 'visible') dmThread(); }, 5000);
}
const dmOpen = (uid, auto) => cvOpen({ k: 'dm', id: uid }, auto);
function auMsg2(m, k) { const n = document.querySelector('#chat .ch-note'); if (n) { n.textContent = m ? auT(m) : ''; n.className = 'note ch-note' + (k ? ' ' + k : ''); } }
function soSaid(id, m, k) { if (cvPid() === id && $('#chat') && !$('#chat').hidden) auMsg2(m, k); else toast(m); }
function soActs(id) {
  const f = soFriend(id), name = f ? (f.display_name || f.username || '?') : '', on = soOn(id), party = soParty(), mine = cur && soCan(cur.g.id) ? cur.g.id : null;
  const inv = party ? { k: 'invite', i: SO_ICO.pad, t: auT('Invite to my party · {g}').replace('{g}', soGameName(party.game)) } : mine ? { k: 'invite', i: SO_ICO.pad, t: auT('Invite to {g}').replace('{g}', soGameName(mine)) } : { k: 'pick', i: SO_ICO.pad, t: auT('Invite to play…') };
  let j;
  if (!on) j = { t: auT('Join'), why: auT('{u} is offline. You can still send an invite.').replace('{u}', name) };
  else if (on.g && on.p) j = { t: auT('Join party · {g}').replace('{g}', soGameName(on.g)) };
  else if (on.g && soCan(on.g)) j = { t: auT('Ask to join · {g}').replace('{g}', soGameName(on.g)) };
  else if (on.g) j = { t: auT('Join'), why: auT('{g} has no online mode. Invite {u} to a game that does.').replace('{g}', soGameName(on.g)).replace('{u}', name) };
  else j = { t: auT('Join'), why: auT('{u} is not in a game right now. Invite them instead.').replace('{u}', name) };
  j.k = 'join'; j.i = SO_ICO.join;
  return on && on.g && on.p ? [j, inv] : [inv, j];
}
function soActsHtml(id, at) {
  const A = soActs(id), why = A.map(a => a.why).filter(Boolean)[0];
  return A.map((a, i) => `<button class="btn2${!i ? ' pri' : ''}${a.why ? ' so-dis' : ''}" type="button" ${at}="${a.k}" data-id="${esc(id)}"${a.why ? ` aria-disabled="true" title="${esc(a.why)}"` : ''}>${a.i}<span>${esc(a.t)}</span></button>`).join('') + (why ? `<small class="so-why">${esc(why)}</small>` : '');
}
function soGActs(gid) {
  const party = soParty(), mine = cur && soCan(cur.g.id) ? cur.g.id : null;
  return party ? { k: 'invite', t: auT('Invite the group · {g}').replace('{g}', soGameName(party.game)) } : mine ? { k: 'invite', t: auT('Invite the group to {g}').replace('{g}', soGameName(mine)) } : { k: 'pick', t: auT('Invite the group to play…') };
}
async function soDo(k, id, b) {
  if (b && b.getAttribute('aria-disabled') === 'true') { soSaid(id, b.title); return; }
  if (k === 'chat') { closeAll(); cvOpen(soConvOf(id)); }
  else if (k === 'pick') { closeAll(); await cvOpen(soConvOf(id)); soPick(true); }
  else if (k === 'invite') { if (b) b.disabled = true; await soInvite(id, null); if (b) b.disabled = false; soCdApply(); }
  else if (k === 'join') { if (b) b.disabled = true; await soJoin(id); if (b) b.disabled = false; soCdApply(); }
}
async function soInvite(id, game) {
  const p = soParty(), g = id.indexOf('g:') === 0;
  if (p && (!game || game === p.game)) {
    try { await soDm(id, 'invite', p); soSaid(id, (g ? auT('Invite sent to {u}. Everyone can join with code {c}.') : auT('Invite sent to {u}. They join with code {c}.')).replace('{u}', soName(id)).replace('{c}', p.code), 'ok'); }
    catch (e) { soSaid(id, soErr(e), 'bad'); }
    return;
  }
  game = game || (cur && soCan(cur.g.id) ? cur.g.id : null);
  if (!game) { if (cvPid() !== id) await cvOpen(soConvOf(id)); soPick(true); return; }
  soHost(game, id);
}
function soHost(game, id) {
  if (SO.pend && SO.pend.game === game) SO.pend.ids.add(id); else SO.pend = { game, ids: new Set([id]) };
  SO.pend.t = Date.now();
  const here = cur && cur.g.id === game;
  toast(auT('Starting a {g} party…').replace('{g}', soGameName(game)));
  if (!(here && cur.api && cur.api.online)) {
    invite = { id: game, code: null, host: true };
    soPick(false);
    dmClose();
    closeAll();
    if (here) restartCurrent(); else go(href(game), false);
  }
  clearInterval(SO.pt); SO.pt = setInterval(soPendTick, 500);
}
async function soPendTick() {
  const P = SO.pend;
  if (!P) { clearInterval(SO.pt); return; }
  const p = soParty();
  if (p && p.game === P.game) {
    SO.pend = null; clearInterval(SO.pt);
    rtTrack(true);
    for (const id of P.ids) {
      const w = soPWait();
      if (w) toast(auT('Sending the invite to {u} in {t}…').replace('{u}', soName(id)).replace('{t}', soSecs(Math.ceil(w / 1000))));
      try { await soDm(id, 'invite', p, true); toast(auT('Invite sent to {u}. They join with code {c}.').replace('{u}', soName(id)).replace('{c}', p.code)); }
      catch (e) { toast(e && (e.local || sbLimit(e)) ? soErr(e) : auT('Could not send the invite to {u}. Try again.').replace('{u}', soName(id))); }
    }
    return;
  }
  const away = Date.now() - P.t > 4000 && !(cur && cur.g.id === P.game) && !(pend && pend.id === P.game);
  if (away || Date.now() - P.t > 120000) {
    SO.pend = null; clearInterval(SO.pt);
    if (invite && invite.host) invite = null;
    if (!away) toast(auT('Invite not sent. Try again.'));
  }
}
async function soJoin(id) {
  const on = soOn(id);
  if (!on || !on.g) return;
  try { await soDm(id, 'join', { game: on.g }); }
  catch (e) { soSaid(id, soErr(e), 'bad'); return; }
  SO.want = { id, t: Date.now() };
  soSaid(id, on.p ? auT('Asked {u} to let you in.').replace('{u}', soName(id)) : auT('Request sent to {u}.').replace('{u}', soName(id)), 'ok');
}
function soPick(on) {
  const el = $('#chat');
  if (!el) return;
  const pk = el.querySelector('.so-pk');
  if (!on) { pk.hidden = true; return; }
  const L = games.filter(g => soCan(g.id)).sort((a, b) => (b === (cur && cur.g)) - (a === (cur && cur.g)) || a.title.localeCompare(b.title));
  pk.querySelector('.so-pt').textContent = auT('Play with {u}').replace('{u}', cvTitle(DM.cv));
  pk.querySelector('.so-pl').innerHTML = L.map(g => `<button class="so-gm" type="button" data-ch="pk" data-g="${esc(g.id)}"><span class="so-gi" style="background:${esc(tint(g))}">${img(g) || esc(g.title.charAt(0))}</span><span class="so-ft"><b>${esc(g.title)}</b><small>${esc(auT(playersText(g.info.pl)))}</small></span>${SO_ICO.pad}</button>`).join('');
  pk.hidden = false;
  const f = pk.querySelector('.so-gm'); if (f) f.focus({ preventScroll: true });
}
function dmHead() {
  const el = $('#chat'), cv = DM.cv;
  if (!el || !cv) return;
  const g = cv.k === 'group', c = cvRow(cv.k, cv.id), name = cvTitle(cv), mu = cvMuted(c);
  let st;
  if (g) { const G = DM.grp[cv.id], M = G ? G.members || [] : [], n = G ? M.length : c ? c.members : 0, o = M.filter(m => m.id !== (SB.user && SB.user.id) && soOn(m.id)).length; st = `<span class="so-un">${esc(auT('{n} members').replace('{n}', n || 0))}${o ? ' · ' + esc(auT('{n} online').replace('{n}', o)) : ''}</span>`; }
  else { const f = soFriend(cv.id), on = soOn(cv.id); st = `<span class="so-st${on ? on.a ? ' aw' : ' on' : ''}">${esc(soStatus(cv.id))}</span><span class="so-un">@${esc(f ? f.username || '' : c && c.username || '')}</span>`; }
  const hd = el.querySelector('.so-hd');
  hd.innerHTML = `${cvAv(cv)}<span class="ch-n"><b translate="no">${esc(name)}${mu ? `<i class="so-ic" title="${esc(auT('Muted'))}">${SO_ICO.mute}</i>` : ''}</b><span class="ch-s">${st}</span></span>`;
  hd.setAttribute('aria-label', g ? auT('Group info: {g}').replace('{g}', name) : auT('Profile of {u}').replace('{u}', name));
  hd.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
  cmHead(el);
  const ac = el.querySelector('.ch-acts');
  if (g) { const a = soGActs(cv.id); ac.innerHTML = `<button class="btn2 pri" type="button" data-ch="${a.k}" data-id="g:${esc(cv.id)}">${SO_ICO.pad}<span>${esc(a.t)}</span></button>`; }
  else ac.innerHTML = soActsHtml(cv.id, 'data-ch');
  el.querySelector('.ch-f textarea').placeholder = g ? auT('Message {u}').replace('{u}', name) : auT('Message {u}').replace('{u}', '@' + ((soFriend(cv.id) || {}).username || name));
  const fh = el.querySelector('.ch-fhw'); if (fh) fh.textContent = auT(g ? 'Only the members of this group can open it. Pictures are made smaller before they are sent.' : 'Only you and your friend can open it. Pictures are made smaller before they are sent.');
  const o = cvSum(), bk = el.querySelector('.so-bk em');
  bk.textContent = o > 9 ? '9+' : o; bk.hidden = !o;
  soCdApply();
  cgHead(el, cv);
}
function soTyDraw() {
  const t = $('#chat .so-ty');
  if (!t) return;
  clearTimeout(SO.tyT);
  const cv = DM.cv, now = Date.now(), L = [];
  let until = 0;
  if (cv && cv.k === 'dm' && SO.ty[cv.id] > now) { L.push(soName(cv.id)); until = SO.ty[cv.id]; }
  if (cv && cv.k === 'group') { const T = SO.gty[cv.id] || {}; Object.keys(T).forEach(u => { if (T[u] > now && !blHas(u)) { L.push(soUName(u, cv.id)); until = until ? Math.min(until, T[u]) : T[u]; } }); }
  t.hidden = !L.length;
  if (L.length) { t.innerHTML = `<i></i><i></i><i></i><span>${esc(soTyText(L))}</span>`; SO.tyT = setTimeout(() => { soTyDraw(); soList(); }, until - now + 50); }
  cgHead();
}
function dmNorm(m, g) {
  const me = SB.user ? SB.user.id : '';
  m.id = +m.id || 0; m.mine = m.from === me; m.created_at = m.at;
  if (g) m.read_at = m.mine || m.id <= DM.read ? m.at : null;
  return m;
}
const dmCard = k => k === 'invite' || k === 'join' || k === 'system' || k === 'game';
const dmGrp = (p, m) => p.from === m.from && !dmCard(p.kind) && !dmCard(m.kind) && Date.parse(m.at) - Date.parse(p.at) < 300000;
function dmRows(L, anim) {
  return L.map(m => {
    const p = DM.prev;
    let s = '';
    if (!p || new Date(p.at).toDateString() !== new Date(m.at).toDateString()) s += `<div class="so-sep so-day"><span>${esc(soDay(m.at))}</span></div>`;
    if (m.id === DM.nwId && p) s += `<div class="so-sep so-new" id="soNew"><span>${esc(auT('New messages'))}</span></div>`;
    const grp = !s && !!p && dmGrp(p, m);
    DM.prev = m;
    return s + dmRow(m, anim, grp);
  }).join('');
}
const dmPaint = box => box.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
function dmEmpty() {
  const cv = DM.cv, g = cv && cv.k === 'group';
  return `<div class="ch-empty">${g ? SO_ICO.grp : SO_ICO.chat}<span>${esc(g ? auT('This is the start of {g}. Say hi to everyone! Staff can review messages to keep the site safe.').replace('{g}', cvTitle(cv)) : auT('Say hi! This chat is between you two. Staff can review messages to keep the site safe.'))}</span></div>`;
}
function dmRender() {
  const box = $('#chat .ch-m');
  if (!box) return;
  DM.prev = null;
  box.innerHTML = (DM.more ? `<button class="ch-old" type="button" data-ch="older">${esc(auT('Show earlier messages'))}</button>` : '') + (DM.msgs.length ? dmRows(DM.msgs, false) : dmEmpty());
  dmPaint(box); dmSeenDraw(); dmInv();
}
async function dmThread(full) {
  const cv = DM.cv;
  if (!cv) return;
  if (DM.busy) { DM.again = true; if (full) DM.full = true; return; }
  DM.busy = true;
  const key = cvKey(cv), g = cv.k === 'group', top = () => DM.msgs.length ? DM.msgs[DM.msgs.length - 1].id : 0;
  try {
    const after = full ? 0 : top();
    let r;
    if (DM.miss) { const L = await adRpc('dm_thread', { p_with: cv.id, p_after: after }); r = { msgs: (Array.isArray(L) ? L : []).map(m => Object.assign(m, { from: m.mine ? SB.user.id : cv.id, at: m.created_at })) }; }
    else r = await adRpc('chat_thread', { p_kind: cv.k, p_id: cv.id, p_after: after, p_since: after ? DM.since : null });
    if (cvKey(DM.cv) !== key || after !== (full ? 0 : top())) { DM.again = !!DM.cv; return; }
    r = r || {};
    if (r.at) DM.since = new Date(Date.parse(r.at) - 10000).toISOString();
    if (Array.isArray(r.seen)) DM.seen = r.seen;
    cmThread(r);
    if (after && r.more) { DM.again = DM.full = true; return; }
    const all = (Array.isArray(r.msgs) ? r.msgs : []).map(m => dmNorm(m, g)), add = all.filter(m => m.id > after), chg = after ? all.filter(m => m.id <= after) : [];
    const box = $('#chat .ch-m');
    if (!after) {
      const was = DM.msgs.length, st = box.scrollTop, near = box.scrollHeight - st - box.clientHeight < 120;
      DM.msgs = add; DM.more = !!r.more;
      if (!was) { const i = add.findIndex(m => !m.mine && !m.read_at && m.kind !== 'system' && !m.deleted_at); DM.nwId = i > 0 ? add[i].id : 0; }
      dmRender();
      const nw = !was && box.querySelector('#soNew');
      if (nw) box.scrollTop = Math.max(0, nw.offsetTop - 12); else if (!was || near) box.scrollTop = box.scrollHeight; else box.scrollTop = st;
    } else {
      chg.forEach(dmSwap);
      if (add.length) {
        const near = box.scrollHeight - box.scrollTop - box.clientHeight < 120, em = box.querySelector('.ch-empty');
        if (em) em.remove();
        DM.msgs.push(...add);
        box.insertAdjacentHTML('beforeend', dmRows(add, true));
        dmPaint(box); dmInv();
        const other = add.filter(m => !m.mine && m.kind !== 'system');
        if (near || add.some(m => m.mine)) box.scrollTop = box.scrollHeight; else { DM.nw += other.length; dmScroll(); }
        if (other.length) { if (g) { const T = SO.gty[cv.id]; if (T) other.forEach(m => { delete T[m.from]; }); } else delete SO.ty[cv.id]; soTyDraw(); if (!cvMuted(cvRow(cv.k, cv.id))) sfx('pop'); }
        if (g && add.some(m => m.kind === 'system')) grpLoad(cv.id);
      }
      dmSeenDraw();
    }
    soCdApply();
    if (DM.fq && DM.fq.q) dmMarks();
    if (DM.msgs.some(m => !m.mine && !m.read_at)) { if (dmSeeing()) await dmRead(); else DM.unseen = key; }
  } catch (e) {
    if (cvKey(DM.cv) === key) {
      if (/not_member/.test(e && e.message || '')) { dmBack(); toast(auT('You are no longer in this group.')); }
      else auMsg2('Could not load the messages. Check your connection and try again.', 'bad');
    }
  } finally { DM.busy = false; if (DM.again) { const f = DM.full; DM.again = DM.full = false; if (DM.cv) dmThread(f); } }
}
async function dmOlder() {
  const cv = DM.cv;
  if (!cv || DM.ob || !DM.more || DM.miss || !DM.msgs.length) return false;
  DM.ob = true;
  const key = cvKey(cv);
  try {
    const r = await adRpc('chat_thread', { p_kind: cv.k, p_id: cv.id, p_before: DM.msgs[0].id });
    if (cvKey(DM.cv) !== key) return false;
    const L = (r && Array.isArray(r.msgs) ? r.msgs : []).map(m => dmNorm(m, cv.k === 'group')).filter(m => !DM.msgs.some(x => x.id === m.id));
    DM.more = !!(r && r.more) && L.length > 0;
    const box = $('#chat .ch-m'), a = box.querySelector('.ch-r[data-mid],.so-sys[data-mid]'), id = a && a.dataset.mid, y = a ? a.getBoundingClientRect().top : 0;
    DM.msgs = L.concat(DM.msgs);
    dmRender();
    const b = id && box.querySelector('[data-mid="' + id + '"]');
    if (b) box.scrollTop += b.getBoundingClientRect().top - y;
    return L.length > 0;
  } catch (e) { return false; } finally { DM.ob = false; }
}
function dmScroll() {
  const box = $('#chat .ch-m'), jl = $('#chat .ch-jl');
  if (!box || !jl) return;
  const far = box.scrollHeight - box.scrollTop - box.clientHeight > 260;
  if (!far) DM.nw = 0;
  jl.hidden = !far;
  const em = jl.querySelector('em'); em.hidden = !DM.nw; em.textContent = DM.nw > 99 ? '99+' : DM.nw;
  if (box.scrollTop < 80 && DM.more && !DM.ob) dmOlder();
}
function dmSwap(m) {
  const i = DM.msgs.findIndex(x => x.id === m.id);
  if (i < 0) return;
  DM.msgs[i] = m;
  const box = $('#chat .ch-m'), el = box && box.querySelector('[data-mid="' + m.id + '"]');
  if (el) { const t = document.createElement('div'); t.innerHTML = dmRow(m, false, el.classList.contains('so-g')); const n = t.firstElementChild; if (n) { el.replaceWith(n); dmPaint(n); } }
  if (box) box.querySelectorAll('.ch-q[data-q="' + m.id + '"] span').forEach(s => { s.textContent = dmSnip(m); });
  if (DM.ed && DM.ed.id === m.id && m.deleted_at) { dmBarX(); auMsg2('This message was deleted', 'bad'); }
  else if (DM.rp && DM.rp.id === m.id) { DM.rp = m; dmBar(); }
}
function dmSeenDraw() {
  const box = $('#chat .ch-m'), cv = DM.cv;
  if (!box || !cv) return;
  box.querySelectorAll('.so-seen').forEach(s => s.remove());
  const me = SB.user ? SB.user.id : '';
  if (cv.k === 'dm' && DM.seen[0]) { const r = +DM.seen[0].r || 0; DM.msgs.forEach(m => { if (m.mine && !m.read_at && m.id <= r) m.read_at = 'seen'; }); }
  cmSeen();
  let L = null;
  for (let i = DM.msgs.length - 1; i >= 0; i--) if (DM.msgs[i].kind !== 'system') { L = DM.msgs[i]; break; }
  if (!L || !L.mine || L.deleted_at) return;
  let t = '';
  if (cv.k === 'dm') t = L.read_at ? auT('Seen') : '';
  else {
    const O = DM.seen.filter(x => x.u !== me), R = O.filter(x => +x.r >= L.id && !blHas(x.u));
    if (R.length && R.length >= O.length) t = O.length > 1 ? auT('Seen by everyone') : auT('Seen');
    else if (R.length) { const N = R.map(x => soUName(x.u, cv.id)); t = auT('Seen by {n}').replace('{n}', N.length > 3 ? N.slice(0, 3).join(', ') + ' +' + (N.length - 3) : N.join(', ')); }
  }
  const el = t && box.querySelector('[data-mid="' + L.id + '"]');
  if (el) el.insertAdjacentHTML('afterend', `<div class="so-seen">${esc(t)}</div>`);
}
async function dmInv() {
  const box = $('#chat .ch-m');
  if (!box || !SB.user) return;
  const els = [...box.querySelectorAll('.ch-card[data-inv]')].filter(e => /^[a-z0-9][a-z0-9-]*\|[A-Z0-9]{4,8}$/.test(e.dataset.inv));
  if (!els.length) return;
  const L = [...new Set(els.map(e => e.dataset.inv))].slice(-40).map(k => { const [g, c] = k.split('|'); return { g, c }; });
  let r;
  try { r = await sbRest('rpc/party_states', { method: 'POST', body: { p_list: L } }); } catch (e) { return; }
  const S = {};
  (Array.isArray(r) ? r : []).forEach(x => { S[x.g + '|' + x.c] = x.s; });
  els.forEach(e => {
    const s = S[e.dataset.inv];
    if (!s || s === 'unknown' || !e.isConnected) return;
    const off = s === 'ended' || s === 'full', b = e.querySelector('[data-ch="go"]');
    let st = e.querySelector('.ch-ist');
    e.classList.toggle('inv-off', off);
    if (off) {
      if (b) b.hidden = true;
      if (!st) { st = document.createElement('span'); st.className = 'ch-ist'; e.append(st); }
      st.textContent = auT(s === 'full' ? 'Party full' : 'Party ended');
      e.setAttribute('aria-disabled', 'true');
    } else { if (b) b.hidden = false; if (st) st.remove(); e.removeAttribute('aria-disabled'); }
  });
}
setInterval(() => { if (DM.cv && document.visibilityState === 'visible' && $('#chat') && !$('#chat').hidden) dmInv(); }, 10000);
const dmSeeing = () => document.visibilityState === 'visible' && !!DM.engaged && !!$('#chat') && !$('#chat').hidden && !$('#chat .so-ov');
function dmSeenIds() {
  const box = $('#chat .ch-m'), ids = [];
  if (!box) return ids;
  const br = box.getBoundingClientRect();
  for (const m of DM.msgs) {
    if (m.mine || m.read_at) continue;
    const el = box.querySelector('[data-mid="' + (+m.id || 0) + '"]');
    if (!el || el.hidden) continue;
    const r = el.getBoundingClientRect(), top = Math.max(r.top, br.top), bot = Math.min(r.bottom, br.bottom);
    if (bot - top < Math.min(r.height * 0.6, 24)) continue;
    const hit = document.elementFromPoint(r.left + Math.min(r.width / 2, 40), (top + bot) / 2);
    if (hit && el.contains(hit)) ids.push(+m.id);
  }
  return ids;
}
function dmLater() { clearTimeout(DM.st); DM.st = setTimeout(() => { if (DM.cv && cvKey(DM.cv) === DM.unseen && dmSeeing()) dmRead(); }, 500); }
async function dmRead() {
  const cv = DM.cv;
  if (!cv) return;
  const key = cvKey(cv), ids = dmSeenIds(), now = new Date().toISOString();
  if (!ids.length) { DM.unseen = key; return; }
  if (cv.k === 'group') {
    const up = Math.max(...ids);
    DM.msgs.forEach(m => { if (!m.read_at && m.id <= up) m.read_at = now; });
    DM.read = Math.max(DM.read, up);
  } else DM.msgs.forEach(m => { if (!m.mine && !m.read_at && ids.indexOf(+m.id) >= 0) m.read_at = now; });
  DM.unseen = DM.msgs.some(m => !m.mine && !m.read_at) ? key : null;
  const c = cvRow(cv.k, cv.id);
  if (c) { c.unread = DM.msgs.filter(m => !m.mine && !m.read_at && m.kind !== 'system' && !m.deleted_at).length; c.marked = false; }
  DM.unread = cvSum(); ntBadge();
  if (cv.k === 'group') await adRpc('chat_read', { p_kind: 'group', p_id: cv.id, p_upto: Math.max(...ids) }).catch(() => {});
  else {
    cmRdMark(cv); cmRdMark(cv, await adRpc('dm_read', { p_with: cv.id, p_ids: ids.slice(0, 200) }).catch(() => 0));
    rtLater('r:' + cv.id, () => { if (SB.user && cgRR()) rtSend(cv.id, { t: 'rd', f: SB.user.id }); }, 2000);
  }
}
const soFold = s => String(s || '').replace(/[^]/gu, c => { const f = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return f.length === c.length ? f : c; });
function soHref(t) { try { const u = new URL(/^www\./i.test(t) ? 'https://' + t : t); return /^https?:$/.test(u.protocol) && /\./.test(u.hostname) ? u.href : ''; } catch (e) { return ''; } }
function soLinks(s) {
  s = String(s || '');
  const q = DM.fq && DM.fq.q || '', ql = soFold(q);
  const mk = t => { if (!q) return esc(t); const lo = soFold(t); let o = '', i = 0, j; while ((j = lo.indexOf(ql, i)) >= 0) { o += esc(t.slice(i, j)) + '<mark>' + esc(t.slice(j, j + q.length)) + '</mark>'; i = j + q.length; } return o + esc(t.slice(i)); };
  const re = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
  let out = '', i = 0, x;
  while ((x = re.exec(s))) {
    const u = x[0].replace(/[.,!?;:)\]}'"»]+$/, ''), h = u.length > 4 ? soHref(u) : '';
    if (!h) continue;
    out += mk(s.slice(i, x.index)) + `<a class="ch-a" href="${esc(h)}" target="_blank" rel="noopener noreferrer nofollow ugc" data-ch="link">${mk(u)}</a>`;
    i = x.index + u.length; re.lastIndex = i;
  }
  return out + mk(s.slice(i));
}
function dmTomb(m) {
  const me = SB.user ? SB.user.id : '';
  if (m.deleted_by && m.deleted_by === me) return auT('You deleted this message');
  const G = DM.cv && DM.cv.k === 'group' && DM.grp[DM.cv.id], a = G && (G.members || []).find(x => x.id === m.deleted_by);
  if (m.deleted_as === 'group_admin') { const n = m.deleted_name || (a && (a.name || a.username)) || ''; return n ? auT('Deleted by {u}, a group admin').replace('{u}', n) : auT('Deleted by a group admin'); }
  if (m.deleted_as === 'staff') return auT('Removed by a moderator');
  if (!m.deleted_by || m.deleted_by === m.from || m.deleted_as === 'author') return auT('{u} deleted this message').replace('{u}', soUName(m.from, null, m.name));
  return a && a.role === 'admin' ? auT('Deleted by {u}, a group admin').replace('{u}', a.name || a.username || '') : auT('Removed by a moderator');
}
function dmSnip(r) { return cmSnip(r) || (r.deleted || r.deleted_at ? auT('Deleted message') : r.kind === 'image' ? auT('Picture') : r.kind === 'file' ? auT('File · {n}').replace('{n}', (r.meta && r.meta.name) || r.name || r.body || '') : r.kind === 'invite' ? auT('Party invite') : r.kind === 'join' ? auT('Asked to join') : r.kind === 'game' && typeof tgPreview === 'function' ? tgPreview('game', r.meta) : String(r.body || '').split('\n')[0].slice(0, 160)); }
function dmQuote(r) {
  const nm = SB.user && r.from === SB.user.id ? auT('You') : soUName(r.from, null, r.by);
  return `<button class="ch-q" type="button" data-ch="jump" data-q="${+r.id || 0}" style="--h:${soHue(r.from)}" aria-label="${esc(auT('Go to the message from {u}').replace('{u}', nm))}"><b translate="no">${esc(nm)}</b><span>${esc(dmSnip(r))}</span></button>`;
}
function dmRx(m) {
  const me = SB.user ? SB.user.id : '';
  return `<div class="ch-rx">${m.reacts.map(x => { const U = Array.isArray(x.u) ? x.u : [], mine = U.indexOf(me) >= 0, nm = U.map(u => soUName(u)).join(', '); return `<button class="ch-rc${mine ? ' me' : ''}" type="button" data-ch="rx" data-e="${esc(x.e)}" aria-pressed="${mine}" title="${esc(nm)}" aria-label="${esc(x.e + ' ' + U.length + ': ' + nm)}"><span>${esc(x.e)}</span><b>${U.length}</b></button>`; }).join('')}</div>`;
}
function dmSys(m, cv) {
  const d = m.meta || {}, f = DM.sys[d.type];
  if (typeof f !== 'function') return '';
  const me = SB.user ? SB.user.id : '', c = cv || DM.cv;
  try { const r = f(d, { id: m.id, from: m.from, mine: m.from === me, at: m.at, conv: c ? { kind: c.k, id: c.id } : null, name: m.name || '' }); return r == null || r === '' ? '' : typeof r === 'object' ? String(r.html || '') : esc(String(r)); } catch (e) { return ''; }
}
const soSysT = (m, mine, other, R) => { let s = auT(m.mine ? mine : other).replace('{u}', m.mine ? '' : soUName(m.from, m.conv && m.conv.id, m.name)); Object.keys(R || {}).forEach(k => { s = s.split('{' + k + '}').join(R[k]); }); return s; };
Object.assign(DM.sys, {
  created: (d, m) => soSysT(m, 'You created the group “{g}”', '{u} created the group “{g}”', { g: d.name || '' }),
  added: (d, m) => { const me = SB.user ? SB.user.id : '', W = Array.isArray(d.who) ? d.who.filter(Boolean) : [], X = Array.isArray(d.more) ? d.more.filter(x => typeof x === 'string') : [], you = W.some(x => x.id === me) || X.includes(me), N = W.filter(x => x.id !== me).map(x => soUName(x.id, m.conv && m.conv.id, x.n)), k = X.filter(x => x !== me).length; return you && !m.mine ? soSysT(m, '', N.length || k ? '{u} added you and {n}' : '{u} added you', { n: soAnd(N, k) }) : soSysT(m, 'You added {n}', '{u} added {n}', { n: soAnd(N, k) }); },
  removed: (d, m) => SB.user && d.who === SB.user.id && !m.mine ? soSysT(m, '', '{u} removed you') : soSysT(m, 'You removed {n}', '{u} removed {n}', { n: soUName(d.who, m.conv && m.conv.id, d.n) }),
  left: (d, m) => soSysT(m, 'You left', '{u} left'),
  renamed: (d, m) => soSysT(m, 'You renamed the group to “{g}”', '{u} renamed the group to “{g}”', { g: d.name || '' }),
  pic: (d, m) => soSysT(m, 'You changed the group picture', '{u} changed the group picture'),
  pic_removed: (d, m) => soSysT(m, 'You removed the group picture', '{u} removed the group picture'),
  admin: (d, m) => SB.user && d.who === SB.user.id && !m.mine ? soSysT(m, '', d.on ? '{u} made you a group admin' : '{u} removed you as a group admin') : soSysT(m, d.on ? 'You made {n} a group admin' : 'You removed {n} as a group admin', d.on ? '{u} made {n} a group admin' : '{u} removed {n} as a group admin', { n: soUName(d.who, m.conv && m.conv.id, d.n) })
});
function dmRow(m, anim, grp) {
  const cv = DM.cv || {}, g = cv.k === 'group', d = new Date(m.at), hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), id = +m.id || 0;
  if (m.kind === 'system') { const t = dmSys(m); return `<div class="so-sys" data-mid="${id}"${t ? '' : ' hidden'}><span>${t}</span></div>`; }
  const me = m.mine, meta = m.meta || {}, blk = !me && blHas(m.from) && !DM.shown.has(id), nm = g && !me ? soUName(m.from, cv.id, m.name) : '', hu = soHue(m.from), on = cv.k === 'dm' ? soName(cv.id) : '';
  const who = g && !me && !grp ? `<button class="ch-who" type="button" data-ch="pmenu" data-u="${esc(m.from)}" style="--h:${hu}" aria-haspopup="menu" translate="no">${esc(nm)}</button>` : '';
  const av = g && !me ? grp ? '<span class="ch-av"></span>' : `<button class="pic ch-av" type="button" data-ch="pmenu" data-u="${esc(m.from)}" style="--h:${hu}" aria-haspopup="menu" aria-label="${esc(nm)}" tabindex="-1">${soInit(nm)}</button>` : '';
  let b;
  if (m.deleted_at) b = `<div class="ch-tomb">${SO_ICO.ban}<span>${esc(dmTomb(m))}</span></div>`;
  else if (blk) b = `<div class="ch-tomb ch-blk"><span>${esc(auT('Message from a player you blocked'))}</span><button class="au-link" type="button" data-ch="unhide">${esc(auT('Show'))}</button></div>`;
  else if (cmOwn(m)) b = cmBody(m);
  else if (m.kind === 'image') b = `<div class="ch-pic"><img data-path="${esc(meta.path || '')}" alt="${esc(auT('Picture'))}" width="${+meta.w || 320}" height="${+meta.h || 240}" loading="lazy"></div>` + cmCap(m);
  else if (m.kind === 'file') b = `<div class="ch-file fx-v" data-fxb="dm">${fxCard({ path: meta.path || '', name: meta.name || m.body || '', size: meta.size }, false)}</div>`;
  else if (m.kind === 'invite') b = `<div class="ch-card" data-inv="${esc((meta.game || '') + '|' + (meta.code || ''))}">${SO_ICO.pad}<div><b>${esc(g ? me ? auT('You invited the group to your party') : auT('{u} invited the group to their party').replace('{u}', nm) : me ? auT('You invited {u} to your party').replace('{u}', on) : auT('{u} invited you to their party').replace('{u}', on))}</b><span>${esc(soGameName(meta.game))} · ${esc(auT('Code {c}').replace('{c}', meta.code || ''))}</span></div>${me ? '' : `<button class="btn2 pri" type="button" data-ch="go" data-g="${esc(meta.game || '')}" data-c="${esc(meta.code || '')}">${esc(auT('Join'))}</button>`}</div>`;
  else if (m.kind === 'join') b = `<div class="ch-card">${SO_ICO.pad}<div><b>${esc(me ? auT('You asked to join {u}').replace('{u}', on) : auT('{u} wants to join your party').replace('{u}', on))}</b><span>${esc(soGameName(meta.game))}</span></div>${me ? '' : `<button class="btn2 pri" type="button" data-ch="invite" data-g="${esc(meta.game || '')}">${esc(auT('Invite'))}</button>`}</div>`;
  else if (m.kind === 'game' && typeof tgCard === 'function') b = tgCard(m, g, nm, on);
  else b = cmText(m);
  const q = m.reply && !m.deleted_at && !blk ? dmQuote(m.reply) : meta.story && !m.deleted_at && !blk && typeof stoQuote === 'function' ? stoQuote(meta.story, m) : '';
  const rx = !m.deleted_at && !blk && Array.isArray(m.reacts) && m.reacts.length ? dmRx(m) : '';
  const ed = m.edited_at && !m.deleted_at ? `<button class="ch-ed" type="button" data-ch="ver" aria-label="${esc(auT('Edited. Show earlier versions'))}">${esc(auT('edited'))}</button>` : '';
  const t = cmTime(m, grp, hm, ed);
  const mb = m.deleted_at || blk ? '' : `<button class="ch-mb" type="button" data-ch="mmenu" aria-haspopup="menu" aria-label="${esc(auT('Message actions'))}" title="${esc(auT('More'))}">${SO_ICO.dots}</button>`;
  const cls = 'ch-r' + (me ? ' me' : '') + (anim ? ' new' : '') + (grp ? ' so-g' : '') + (g && !me ? ' ch-gr' : '') + (m.deleted_at ? ' ch-dl' : '') + cmCls(m);
  return `<div class="${cls}" data-mid="${id}" title="${esc(d.toLocaleString())}">${who}<div class="ch-ln">${av}<div class="ch-bw">${cmFwd(m)}${q}${b}</div>${mb}</div>${rx}${t}</div>`;
}
function dmUrl(p) {
  const k = DM.urls.get(p);
  if (k) return k.p;
  const e = { p: null, u: '' };
  e.p = fxBlob('dm', p, true).then(b => { const u = URL.createObjectURL(b); if (DM.urls.get(p) === e) e.u = u; else setTimeout(() => URL.revokeObjectURL(u), 60000); return u; }, x => { if (DM.urls.get(p) === e) DM.urls.delete(p); throw x; });
  DM.urls.set(p, e);
  return e.p;
}
function dmUrlDrop(p) { const e = DM.urls.get(p); if (e && e.u) URL.revokeObjectURL(e.u); DM.urls.delete(p); }
function dmUrlsDrop(all) {
  const keep = new Set();
  if (!all) { DM.inbox.forEach(c => { if (c.pic) keep.add(c.pic); }); Object.keys(DM.grp).forEach(k => { const g = DM.grp[k]; if (g && g.pic) keep.add(g.pic); }); }
  [...DM.urls.keys()].forEach(p => { if (!keep.has(p)) dmUrlDrop(p); });
  const m = $('#chat .ch-m');
  if (m && m._io) m._io.disconnect();
}
function dmImg(img) {
  const p = img.dataset.path, k = p && DM.urls.get(p), box = p && !(k && k.u) && img.loading === 'lazy' && typeof IntersectionObserver === 'function' ? img.closest('.ch-m') : null;
  if (!p) return;
  if (!box) { dmImgGo(img); return; }
  if (!box._io) box._io = new IntersectionObserver(L => L.forEach(x => { if (x.isIntersecting) { box._io.unobserve(x.target); dmImgGo(x.target); } }), { root: box, rootMargin: '600px 0px' });
  box._io.observe(img);
}
async function dmImgGo(img) {
  const p = img.dataset.path;
  if (!img.dataset.rt) { img.dataset.rt = '1'; img.addEventListener('error', () => { if (img.dataset.rt === '1' && img.getAttribute('src')) { img.dataset.rt = '2'; const e = DM.urls.get(p); if (e && e.u === img.getAttribute('src')) dmUrlDrop(p); img.removeAttribute('src'); dmImgGo(img); } }); }
  try { img.src = await dmUrl(p); } catch (e) { img.alt = auT('Picture not available'); img.classList.add('bad'); }
}
const dmCanEdit = m => !!m && m.mine && m.kind === 'text' && !m.deleted_at && (adIsAdmin() || Date.now() - Date.parse(m.at) < 864e5);
function dmBar() {
  const el = $('#chat'), b = el && el.querySelector('.ch-rb');
  if (!b) return;
  const m = DM.ed || DM.rp;
  if (!m) { b.hidden = true; b.innerHTML = ''; return; }
  const who = m.mine ? auT('yourself') : soUName(m.from, null, m.name);
  b.innerHTML = `<span class="ch-rbi">${DM.ed ? SO_ICO.edit : SO_ICO.reply}</span><span class="ch-rbt"><b>${esc(DM.ed ? auT('Edit message') : auT('Replying to {u}').replace('{u}', who))}</b><span>${esc(dmSnip(m))}</span></span><button class="x" type="button" data-ch="rbx" aria-label="${esc(auT(DM.ed ? 'Cancel editing' : 'Cancel reply'))}" title="${esc(auT(DM.ed ? 'Cancel editing' : 'Cancel reply'))}">${SO_ICO.x}</button>`;
  b.hidden = false;
}
function dmBarX() {
  const ta = $('#chat .ch-f textarea');
  if (DM.ed && ta) { ta.value = DM.keep || ''; taFit(ta); }
  DM.ed = DM.rp = null; DM.keep = '';
  dmBar();
}
function dmReplyTo(m) {
  const ta = $('#chat .ch-f textarea');
  if (DM.ed) dmBarX();
  DM.rp = m; dmBar();
  if (ta) ta.focus({ preventScroll: true });
}
function dmEditStart(m) {
  const ta = $('#chat .ch-f textarea');
  if (!ta || !dmCanEdit(m)) return;
  if (!DM.ed) DM.keep = ta.value;
  DM.rp = null; DM.ed = m;
  ta.value = m.body || ''; taFit(ta); dmBar();
  ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length);
}
async function dmEditSave(v) {
  const m = DM.ed;
  if (!m) return;
  if (!v) { auMsg2('Write a message, or delete it from the message menu.', 'bad'); return; }
  if (v === m.body) { dmBarX(); return; }
  try {
    await adRpc('chat_edit', { p_msg: m.id, p_body: v });
    dmBarX(); auMsg2('');
    dmSwap(Object.assign({}, m, { body: v, edited_at: new Date().toISOString(), versions: (+m.versions || 0) + 1 }));
  } catch (e) { auMsg2(soErr2(e, 'Could not save the change. Try again.'), 'bad'); }
}
async function dmSendText() {
  const el = $('#chat'), ta = el.querySelector('.ch-f textarea'), v = ta.value.trim(), cv = DM.cv;
  if (!cv) return;
  if (DM.ed) { dmEditSave(v); return; }
  if (!v) return;
  const rp = DM.rp, key = cvKey(cv);
  ta.value = ''; taFit(ta); auMsg2(''); SO.tyAt = 0; DM.rp = null; dmBar();
  delete DM.dr[key]; dmDraftSave();
  const o = cmPend(cv, v, rp);
  try { cmSent(o, await cvSend(cv, 'text', v, cmMeta(cv, v), rp ? rp.id : null)); }
  catch (e) { if (cmFail(o, e)) return; if (cvKey(DM.cv) === key) { ta.value = v; taFit(ta); DM.rp = rp; dmBar(); } auMsg2(soErr(e), 'bad'); }
}
async function dmImage(file) {
  const cv = DM.cv;
  if (!cv || !SB.user) return;
  if (file.size > 25e6) { auMsg2('That picture is too big. Pick one under 25 MB.', 'bad'); return; }
  const w = soCool('img', 4000);
  if (w) { auMsg2(auT('You just sent one. Wait {s} s before sending another.').replace('{s}', w), 'bad'); return; }
  auMsg2('Sending the picture…');
  try {
    let blob = file, ext = 'gif', w = 0, h = 0;
    const bm = await createImageBitmap(file);
    w = bm.width; h = bm.height;
    if (file.type !== 'image/gif' || file.size > FX.IMG) {
      const k = Math.min(1, 1600 / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      const c2 = document.createElement('canvas'); c2.width = cw; c2.height = ch;
      c2.getContext('2d').drawImage(bm, 0, 0, cw, ch);
      blob = await new Promise(r => c2.toBlob(r, 'image/webp', .85));
      if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c2.toBlob(r, 'image/jpeg', .85));
      ext = { 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg'; w = cw; h = ch;
    }
    bm.close && bm.close();
    const path = SB.user.id + '/' + cv.id + '/' + fxId() + '.' + ext;
    const c = await sbClient();
    const { error } = await c.storage.from('dm').upload(path, blob, { contentType: blob.type || 'image/' + ext, upsert: false });
    if (error) throw error;
    await cvSend(cv, 'image', null, { path, w, h });
    if (cvIs(cv.k, cv.id)) auMsg2('');
  } catch (e) { auMsg2(sbLimit(e) ? soErr(e) : 'Could not send the picture. Try another one.', 'bad'); }
}
function dmFileTip(on) {
  const el = $('#chat'), tip = el && el.querySelector('.ch-fh'), b = el && el.querySelector('[data-ch="file"]');
  if (!tip || tip.hidden === !on) return;
  tip.hidden = !on; b.setAttribute('aria-expanded', String(on));
  if (on) tip.querySelector('button').focus({ preventScroll: true });
}
function dmAttach(L) {
  if (L && L.length > 1 && cmTray(L)) return;
  const f = L && L[0];
  if (!f || !DM.cv) return;
  dmFileTip(false);
  if (/^image\//.test(f.type) && !/svg/.test(f.type)) dmImage(f); else dmFile(f);
  if (L.length > 1) toast(auT('Files are sent one at a time. Only the first one was sent.'));
}
async function dmFile(file) {
  const cv = DM.cv, pid = cvPid();
  if (!cv || !SB.user) return;
  if (DM.up) { auMsg2('Wait until the file you are sending is done.', 'bad'); return; }
  const r = await fxPrep(file);
  if (r.err) { auMsg2(r.err, 'bad'); return; }
  const it = r.it;
  if (it.img) { dmImage(file); return; }
  const w = soCool('file', 4000);
  if (w) { auMsg2(auT('You just sent one. Wait {s} s before sending another.').replace('{s}', w), 'bad'); return; }
  const say = p => { if (cvPid() === pid) auMsg2(auT('Sending “{n}”… {p}%').replace('{n}', it.name).replace('{p}', Math.round(p * 100))); };
  DM.up = true; say(0);
  try {
    const path = SB.user.id + '/' + cv.id + '/' + fxId() + '.' + it.ext;
    await fxPut('dm', path, it.blob, it.mime, say);
    await cvSend(cv, 'file', null, { path, name: it.name });
    if (cvPid() === pid) auMsg2('');
  } catch (e) { soSaid(pid, sbLimit(e) || /not friends|not_member|locked/i.test(e && e.message || '') ? soErr(e) : e && e.status !== undefined && !e.code ? await fxWhy(e) : 'Could not send the file. Try again.', 'bad'); }
  finally { DM.up = false; }
}
function soErr2(e, fb) {
  const m = String(e && e.message || ''), d = e && e.details && /^[0-9a-f-]{36}$/.test(e.details) ? e.details : '', who = d ? soUName(d) : auT('This player');
  if (sbLimit(e)) return sbLimitText(e, 'too many changes');
  const T = [['not_friends', 'You can only add your friends.'], ['group_full', 'This group is full. Groups can have up to 30 people.'], ['too_many_groups', d ? '{u} is already in too many groups.' : 'You are in too many groups. Leave one first.'], ['group_blocked', '{u} does not want to be added to this group.'], ['not_member', 'You are not in this group any more.'], ['not_allowed', 'Only group admins can do that.'], ['not_yours', 'You can only change your own messages.'], ['edit_window', 'Messages can only be edited for 24 hours.'], ['too_many_edits', 'This message cannot be edited any more.'], ['cannot_edit', 'This message cannot be edited.'], ['bad_name', 'Choose another group name.'], ['too_many_pins', 'You can pin up to 10 chats.'], ['not_found', 'This message is no longer there.'], ['bad_emoji', 'Pick one of the reactions shown.'], ['cannot_react', 'You cannot react to this message.'], ['Write a group name', 'Write a group name.'], ['Too many people', 'Too many people at once.']];
  const x = T.find(t => m.indexOf(t[0]) >= 0);
  if (x) return auT(x[1]).replace('{u}', who);
  if (/locked/i.test(m)) return auT('Your account is locked.');
  return auT(fb || 'Could not update. Check your connection and try again.');
}
const MN = { el: null, sc: null, from: null, stack: [], at: null, lp: null, lpAt: 0, x: 0, xFrom: null };
function soMenu(items, at) {
  at = at || {};
  if (MN.xFrom && at.el && MN.xFrom === at.el && Date.now() - MN.x < 350) return;
  soMenuX(true);
  const ch = $('#chat'), inChat = !!(ch && !ch.hidden && at.el && ch.contains(at.el)), host = inChat ? ch : soHostEl();
  const sheet = auCoarse() || matchMedia('(max-width:760px)').matches;
  const el = document.createElement('div');
  el.className = 'so-menu' + (sheet ? ' sheet' : '') + (inChat ? ' in' : '');
  el.setAttribute('role', 'menu'); el.tabIndex = -1;
  if (sheet) { const sc = document.createElement('div'); sc.className = 'so-scrim' + (inChat ? ' in' : ''); sc.addEventListener('click', e => { e.stopPropagation(); if (Date.now() - MN.lpAt < 650) return; soMenuX(); }); host.append(sc); MN.sc = sc; }
  MN.el = el; MN.from = at.el || document.activeElement; MN.stack = [items.filter(Boolean)]; MN.at = at; MN.kb = !!at.kb;
  host.append(el);
  el.addEventListener('click', soMenuClick);
  el.addEventListener('keydown', soMenuKey);
  el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
  soMenuDraw();
}
function soMenuDraw() {
  const el = MN.el;
  if (!el) return;
  const L = MN.stack[MN.stack.length - 1], sub = MN.stack.length > 1, me = SB.user ? SB.user.id : '';
  el.innerHTML = (sub ? `<button class="so-mi so-mbk" type="button" role="menuitem" data-mi="back">${SO_ICO.back}<span>${esc(auT('Back'))}</span></button><hr>` : '') + L.map((x, i) => {
    if (x === '-') return '<hr>';
    if (x.rx) { const R = x.m.reacts || []; return `<div class="so-mx" role="group" aria-label="${esc(auT('React'))}">${SO_RX.map(e => { const on = R.some(r => r.e === e && (r.u || []).indexOf(me) >= 0); return `<button type="button" role="menuitem" class="so-me${on ? ' on' : ''}" data-mi="rx" data-e="${e}" aria-label="${esc(auT('React with {e}').replace('{e}', e))}">${e}</button>`; }).join('')}${DM.miss ? '' : `<button type="button" role="menuitem" class="so-me cm-rxp" data-mi="rxmore" aria-label="${esc(auT('More reactions'))}" title="${esc(auT('More reactions'))}">${CM_ICO.plus}</button>`}</div>`; }
    if (x.head) return `<div class="so-mh" role="presentation"><b translate="no">${esc(x.head)}</b>${x.sub2 ? `<small>${esc(x.sub2)}</small>` : ''}</div>`;
    return `<button class="so-mi${x.danger ? ' dng' : ''}${x.on ? ' on' : ''}" type="button" role="menuitem" data-mi="${i}"${x.sub ? ' aria-haspopup="menu"' : ''}${x.dis ? ' aria-disabled="true"' : ''}${x.why ? ` title="${esc(x.why)}"` : ''}>${x.i || '<i></i>'}<span>${esc(x.t)}</span>${x.sub ? SO_ICO.chev : x.on ? SO_ICO.check : ''}</button>`;
  }).join('');
  soMenuPos();
  const f = el.querySelector('[data-mi]:not(.so-mbk)') || el.querySelector('[data-mi]');
  if ((MN.kb || sub) && f) f.focus({ preventScroll: true }); else el.focus({ preventScroll: true });
}
function soMenuPos() {
  const el = MN.el, at = MN.at || {};
  if (!el || el.classList.contains('sheet')) return;
  const inChat = el.classList.contains('in'), H = inChat ? el.parentNode.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
  el.style.left = el.style.top = '0px'; el.style.maxHeight = Math.max(160, H.height - 16) + 'px';
  const w = el.offsetWidth, h = el.offsetHeight;
  let x, y, up;
  if (at.x != null && !at.kb) { x = at.x; y = at.y; up = at.y; }
  else { const r = (at.el && at.el.isConnected ? at.el : el.parentNode).getBoundingClientRect(); x = r.right - w; y = r.bottom + 4; up = r.top - 4; if (x < H.left + 6) x = r.left; }
  x = Math.min(Math.max(x, H.left + 6), H.left + H.width - w - 6);
  if (y + h > H.top + H.height - 6) y = up - h >= H.top + 6 ? up - h : Math.max(H.top + 6, H.top + H.height - h - 6);
  el.style.left = Math.round(x - (inChat ? H.left : 0)) + 'px'; el.style.top = Math.round(y - (inChat ? H.top : 0)) + 'px';
}
function soMenuX(quiet) {
  const el = MN.el;
  if (!el) return;
  if (MN.sc) MN.sc.remove();
  el.remove(); MN.el = MN.sc = null; MN.x = Date.now(); MN.xFrom = MN.from;
  if (!quiet && MN.from && MN.from.isConnected) try { MN.from.focus({ preventScroll: true }); } catch (e) {}
}
function soMenuClick(e) {
  e.stopPropagation();
  if (Date.now() - MN.lpAt < 450) return;
  const b = e.target.closest('[data-mi]');
  if (!b) return;
  const L = MN.stack[MN.stack.length - 1], v = b.dataset.mi;
  if (v === 'back') { MN.stack.pop(); soMenuDraw(); return; }
  if (v === 'rx') { const it = L.find(x => x && x.rx); soMenuX(); if (it) dmReact(it.m, b.dataset.e); return; }
  if (v === 'rxmore') { const it = L.find(x => x && x.rx); soMenuX(true); if (it) cmEmoOpen({ mode: 'rx', m: it.m }); return; }
  const x = L[+v];
  if (!x) return;
  if (x.dis) { if (x.why) toast(x.why); return; }
  if (x.sub) { MN.stack.push(x.sub.filter(Boolean)); soMenuDraw(); return; }
  soMenuX(!!x.keep);
  if (x.fn) x.fn();
}
function soMenuKey(e) {
  const el = MN.el;
  if (!el) return;
  const L = [...el.querySelectorAll('[data-mi]')], i = L.indexOf(document.activeElement), k = e.key;
  if (k === 'Escape' || (k === 'ArrowLeft' && MN.stack.length > 1)) { e.preventDefault(); e.stopPropagation(); if (MN.stack.length > 1) { MN.stack.pop(); soMenuDraw(); } else soMenuX(); return; }
  if (k === 'Tab') { e.preventDefault(); e.stopPropagation(); soMenuX(); return; }
  if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End') { e.preventDefault(); e.stopPropagation(); const n = k === 'Home' ? 0 : k === 'End' ? L.length - 1 : (i + (k === 'ArrowDown' ? 1 : -1) + L.length) % L.length; if (L[n]) L[n].focus(); return; }
  if ((k === 'ArrowRight' || k === 'ArrowLeft') && document.activeElement && document.activeElement.classList.contains('so-me')) { e.preventDefault(); e.stopPropagation(); const n = L[i + (k === 'ArrowRight' ? 1 : -1)]; if (n) n.focus(); return; }
  if (k === 'ArrowRight' && document.activeElement && document.activeElement.getAttribute('aria-haspopup')) { e.preventDefault(); e.stopPropagation(); document.activeElement.click(); return; }
  e.stopPropagation();
}
document.addEventListener('pointerdown', e => { if (MN.el && !MN.el.contains(e.target) && !(MN.sc && MN.sc.contains(e.target))) soMenuX(true); }, true);
addEventListener('resize', () => { if (MN.el) soMenuX(true); });
function soCtxT(t) {
  if (!t || !t.closest) return null;
  const p = t.closest('[data-ch="pmenu"]'), m = t.closest('.ch-r[data-mid]'), r = t.closest('.so-fl .so-fr'), h = t.closest('.so-hd'), f = t.closest('.fr-f[data-frc]'), gm = t.closest('.so-mr[data-u]'), gi = t.closest('.so-ov[data-gi]'), gid = gi ? gi.dataset.gi : null;
  if (p) return at => memMenu(p.dataset.u, at, gid);
  if (gm) return at => memMenu(gm.dataset.u, at, gid);
  if (m && !t.closest('a,.ch-tomb')) return at => msgMenu(+m.dataset.mid, at);
  if (r) return at => cvMenu(r.dataset.k, r.dataset.id, at);
  if (h && DM.cv) return at => cvMenu(DM.cv.k, DM.cv.id, at);
  if (f && !t.closest('.fr-x')) return at => cvMenu('dm', f.dataset.frc, at);
  return null;
}
function soCtx(e) {
  const t = e.target;
  if (!t || !t.closest || t.closest('textarea,input,.so-menu,.so-ask,.so-ov .so-ovb input')) return;
  const sel = window.getSelection ? getSelection() : null;
  if (sel && String(sel) && t.closest('.ch-b') && sel.containsNode(t, true)) return;
  const fn = soCtxT(t);
  if (!fn) return;
  e.preventDefault(); e.stopPropagation();
  if (Date.now() - MN.lpAt < 900) return;
  const kb = !e.clientX && !e.clientY;
  fn(kb ? { el: t.closest('.ch-r,.so-fr,.fr-f,[data-ch]') || t, kb: true } : { x: e.clientX, y: e.clientY, el: t });
}
function soPressOn(root) {
  root.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const t = e.target;
    if (!t.closest || t.closest('textarea,input,a,.so-menu,.so-ask,.ch-rc,.ch-q,.ch-ed,.ch-mb,.so-rm,.ch-card button,.fr-x')) return;
    const fn = soCtxT(t);
    if (!fn) return;
    const s = { x: e.clientX, y: e.clientY, id: e.pointerId };
    MN.lp = s;
    s.tm = setTimeout(() => { if (MN.lp !== s) return; MN.lp = null; MN.lpAt = Date.now(); MN.lpId = s.id; try { if (navigator.vibrate) navigator.vibrate(10); } catch (x) {} fn({ x: s.x, y: s.y, el: t, touch: true }); }, 480);
  }, { passive: true });
  root.addEventListener('pointermove', e => { const s = MN.lp; if (s && e.pointerId === s.id && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) { clearTimeout(s.tm); MN.lp = null; } }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(k => root.addEventListener(k, e => { const s = MN.lp; if (s) { clearTimeout(s.tm); MN.lp = null; } if (MN.lpId === e.pointerId) { MN.lpId = null; MN.lpAt = Date.now(); } }, { passive: true }));
}
function soAsk(o) {
  return new Promise(res => {
    const ch = $('#chat'), host = ch && !ch.hidden ? ch : soHostEl(), prev = document.activeElement;
    const w = document.createElement('div');
    w.className = 'so-ask' + (host === ch ? ' in' : '');
    w.innerHTML = `<div class="so-akc" role="alertdialog" aria-modal="true" aria-labelledby="soakt"${o.b ? ' aria-describedby="soakb"' : ''}><b id="soakt">${esc(o.t)}</b>${o.b ? `<p id="soakb">${esc(o.b)}</p>` : ''}${o.x ? `<code class="so-akx">${esc(o.x)}</code>` : ''}${o.w ? `<p class="so-akw">${esc(o.w)}</p>` : ''}${o.chk ? `<label class="so-akk"><input type="checkbox"><span>${esc(o.chk)}</span></label>` : ''}<div class="so-aka"><button class="btn2" type="button" data-ak="0">${esc(auT('Cancel'))}</button><button class="btn2 ${o.danger ? 'dangerfill' : 'pri'}" type="button" data-ak="1">${esc(o.ok)}</button></div></div>`;
    const done = v => { const c = w.querySelector('input[type=checkbox]'), chk = !!(c && c.checked); w.remove(); try { if (prev && prev.isConnected) prev.focus({ preventScroll: true }); } catch (e) {} res(v ? (o.chk ? { chk } : true) : false); };
    w.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-ak]'); if (b) done(b.dataset.ak === '1'); else if (e.target === w) done(false); });
    w.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); done(false); return; }
      if (e.key === 'Tab') { const F = [...w.querySelectorAll('button,input')], i = F.indexOf(document.activeElement); e.preventDefault(); F[(i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus(); }
    });
    w.addEventListener('keyup', e => e.stopPropagation());
    soMenuX(true);
    host.append(w);
    w.querySelector(o.danger ? '[data-ak="0"]' : '[data-ak="1"]').focus({ preventScroll: true });
  });
}
function soOv(t, h, o) {
  o = o || {};
  const el = soChatEl();
  if (el.hidden) { closeAll(); soView(DM.cv ? 'conv' : 'list'); soShow(true); soList(); }
  soMenuX(true); soOvX(true);
  const ov = document.createElement('div');
  ov.className = 'so-ov' + (o.cls ? ' ' + o.cls : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', t);
  if (o.gi) ov.dataset.gi = o.gi;
  ov.innerHTML = `<div class="ch-h"><button class="x" type="button" data-ch="ovx" aria-label="${esc(auT('Back'))}" title="${esc(auT('Back'))}">${SO_ICO.back}</button><div class="ch-n"><b>${esc(t)}</b></div></div><div class="so-ovb">${h}</div>`;
  ov._from = document.activeElement;
  el.append(ov);
  const f = !auCoarse() && ov.querySelector('.so-ovb input:not([type=file]):not([type=checkbox])');
  (f || ov.querySelector('[data-ch="ovx"]')).focus({ preventScroll: true });
  return ov;
}
function soOvX(quiet) {
  const ov = $('#chat .so-ov');
  if (!ov) return;
  const f = ov._from;
  ov.remove();
  if (!quiet && f && f.isConnected) try { f.focus({ preventScroll: true }); } catch (e) {}
  if (!quiet && DM.cv) dmLater();
}
function cvMenu(k, id, at) {
  if (!id) return;
  const g = k === 'group', c = cvRow(k, id), f = g ? null : soFriend(id), name = cvTitle({ k, id }), mu = cvMuted(c), un = cvUn(c) > 0, staff = adIsAdmin(), I = [];
  if (!g && !f) return;
  I.push({ head: name, sub2: g ? auT('{n} members').replace('{n}', c ? c.members : 0) : '@' + (f.username || '') });
  if (c) {
    I.push(mu ? { t: auT('Unmute'), i: SO_ICO.bell, fn: () => cvMute(k, id, 0) } : { t: auT('Mute'), i: SO_ICO.mute, sub: SO_MUTE.map(([n, t]) => ({ t: auT(t), fn: () => cvMute(k, id, n) })) });
    I.push(un ? { t: auT('Mark all as read'), i: SO_ICO.read, fn: () => cvMark(k, id, true) } : { t: auT('Mark as unread'), i: SO_ICO.unread, fn: () => cvMark(k, id, false) });
    I.push(c.pinned_at ? { t: auT('Unpin'), i: SO_ICO.pin, fn: () => cvPin(k, id, false) } : { t: auT('Pin'), i: SO_ICO.pin, fn: () => cvPin(k, id, true) });
    I.push(...cgMenuItems(k, id, c));
  }
  if (cvIs(k, id) && SO.v === 'conv' && !DM.miss) I.push({ t: auT('Search in this chat'), i: SO_ICO.find, fn: () => dmFind(true) });
  cmCvMenu(I, k, id, c);
  I.push(g ? { t: auT('Group info'), i: SO_ICO.info, fn: () => grpInfo(id) } : { t: auT('View profile'), i: SO_ICO.user, fn: () => soProfile(id) });
  if (soCalls()) I.push({ t: auT('Voice call'), i: SO_ICO.phone, fn: () => soCall(k, id, false) }, { t: auT('Video call'), i: SO_ICO.video, fn: () => soCall(k, id, true) });
  if (g) { const a = soGActs(id); I.push({ t: a.t, i: SO_ICO.pad, fn: () => soDo(a.k, 'g:' + id) }); }
  else {
    const a = soActs(id).find(x => x.k !== 'join'), j = soActs(id).find(x => x.k === 'join');
    I.push({ t: a.t, i: SO_ICO.pad, fn: () => soDo(a.k, id) });
    if (j && !j.why) I.push({ t: j.t, i: SO_ICO.join, fn: () => soDo('join', id) });
    if (staff && window.Ameplay && typeof Ameplay.partyPull === 'function') { const ok = typeof Ameplay.partyCanPull !== 'function' || !!Ameplay.partyCanPull(); I.push({ t: auT('Bring into my party'), i: SO_ICO.join, dis: !ok, why: ok ? '' : auT('Start or join a party first.'), fn: () => soPull(id) }); }
  }
  I.push('-');
  I.push(...cgMenuEnd(k, id, c));
  if (g) I.push({ t: auT('Leave group'), i: SO_ICO.leave, danger: true, fn: () => grpLeaveAsk(id) });
  else I.push({ t: auT('Remove friend'), i: SO_ICO.unf, danger: true, fn: () => soUnfriendAsk(id) }, { t: auT('Block'), i: SO_ICO.ban, danger: true, fn: () => soBlockAsk(id) }, { t: auT('Report'), i: SO_ICO.flag, danger: true, sub: SO_REP.map(([r, t]) => ({ t: auT(t), fn: () => soReportDo(id, r) })) });
  soMenu(I, at);
}
function memMenu(uid, at, g0) {
  const me = SB.user ? SB.user.id : '', cv = DM.cv, gid = g0 || (cv && cv.k === 'group' ? cv.id : null), G = gid && DM.grp[gid], x = G && (G.members || []).find(m => m.id === uid);
  if (!uid || uid === me) return;
  const f = soFriend(uid), nm = soUName(uid, gid, x && x.name), staff = adIsAdmin(), adm = !!(G && G.role === 'admin') || staff, I = [{ head: nm, sub2: x && x.username ? '@' + x.username : f ? '@' + f.username : '' }];
  I.push({ t: auT('View profile'), i: SO_ICO.user, fn: () => soProfile(uid, gid) });
  if (f) I.push({ t: auT('Send a message'), i: SO_ICO.chat, fn: () => cvOpen({ k: 'dm', id: uid }) });
  else if (x && x.username && !blHas(uid)) I.push({ t: auT('Add friend'), i: SO_ICO.add, fn: () => soAddFriend(x.username, nm) });
  if (f && soCalls()) I.push({ t: auT('Voice call'), i: SO_ICO.phone, fn: () => soCall('dm', uid, false) }, { t: auT('Video call'), i: SO_ICO.video, fn: () => soCall('dm', uid, true) });
  if (staff && window.Ameplay && typeof Ameplay.partyPull === 'function') { const ok = typeof Ameplay.partyCanPull !== 'function' || !!Ameplay.partyCanPull(); I.push({ t: auT('Bring into my party'), i: SO_ICO.join, dis: !ok, why: ok ? '' : auT('Start or join a party first.'), fn: () => soPull(uid) }); }
  if (x && adm) { I.push('-'); I.push(x.role === 'admin' ? { t: auT('Remove as group admin'), i: SO_ICO.shield, fn: () => grpAdmin(gid, uid, false) } : { t: auT('Make group admin'), i: SO_ICO.shield, fn: () => grpAdmin(gid, uid, true) }); I.push({ t: auT('Remove from group'), i: SO_ICO.leave, danger: true, fn: () => grpKick(gid, uid, nm) }); }
  I.push('-', blHas(uid) ? { t: auT('Unblock'), i: SO_ICO.ban, fn: () => soUnblock(uid).then(() => { toast(auT('Player unblocked')); if (DM.cv) dmRender(); }, () => toast(auT('Could not update. Check your connection and try again.'))) } : { t: auT('Block'), i: SO_ICO.ban, danger: true, fn: () => soBlockAsk(uid, nm) }, { t: auT('Report'), i: SO_ICO.flag, danger: true, sub: SO_REP.map(([r, t]) => ({ t: auT(t), fn: () => soReportDo(uid, r) })) });
  soMenu(I, at);
}
function msgMenu(mid, at) {
  const m = DM.msgs.find(x => x.id === mid), cv = DM.cv;
  if (!m || !cv || m.deleted_at || m.kind === 'system' || (!m.mine && blHas(m.from) && !DM.shown.has(mid))) return;
  const g = cv.k === 'group', staff = adIsAdmin(), adm = g && DM.grp[cv.id] && DM.grp[cv.id].role === 'admin', I = [];
  if (!DM.miss) I.push({ rx: true, m });
  I.push({ t: auT('Reply'), i: SO_ICO.reply, fn: () => dmReplyTo(m) });
  if (m.kind === 'text' && m.body) I.push({ t: auT('Copy text'), i: SO_ICO.copy, fn: () => soCopy(m.body) });
  if (m.kind === 'image') I.push({ t: auT('Open picture'), i: SO_ICO.img, fn: () => { const im = $('#chat [data-mid="' + mid + '"] .ch-pic img'); if (im && im.src) soLight(im.src); } });
  if (dmCanEdit(m) && !DM.miss) I.push({ t: auT('Edit'), i: SO_ICO.edit, fn: () => dmEditStart(m) });
  if (m.edited_at) I.push({ t: auT('Show earlier versions'), i: SO_ICO.hist, fn: () => dmVersions(m) });
  if (!m.mine && !DM.miss) I.push({ t: auT('Report'), i: SO_ICO.flag, danger: true, sub: SO_REP.map(([r, t]) => ({ t: auT(t), fn: () => dmReport(m, r) })) });
  if ((m.mine || staff || adm) && !DM.miss) I.push('-', { t: m.mine ? auT('Delete') : auT('Delete for everyone'), i: SO_ICO.trash, danger: true, fn: () => dmDelAsk(m) });
  cmMenu(I, m, g, adm);
  soMenu(I, at);
}
async function cvMute(k, id, n) {
  const c = cvRow(k, id);
  try {
    const r = await adRpc('chat_mute', { p_kind: k, p_id: id, p_minutes: n });
    if (c) c.muted_until = n ? r : null;
    toast((!n ? auT('Notifications are on again.') : n < 0 ? auT('Muted until you turn it back on.') : auT('Muted for {t}.').replace('{t}', n >= 10080 ? auT('1 week') : n >= 1440 ? auT('1 day') : n >= 480 ? auT('8 hours') : auT('1 hour'))) + (n && k === 'group' && S.prefs.n_ment !== false ? ' ' + auT('You still get notified when someone mentions you.') : ''));
    DM.unread = cvSum(); ntBadge(); soList(); if (cvIs(k, id)) dmHead();
  } catch (e) { toast(soErr2(e)); }
}
async function cvMark(k, id, read) {
  const c = cvRow(k, id);
  if (!read && cvIs(k, id)) dmBack();
  if (c) { if (read) { c.unread = 0; c.marked = false; } else c.marked = true; }
  if (read && cvIs(k, id)) { DM.msgs.forEach(m => { if (!m.read_at) m.read_at = new Date().toISOString(); }); DM.unseen = null; }
  DM.unread = cvSum(); ntBadge(); soList();
  if (openK === 'friends' && FR.list) frDraw();
  try { await adRpc('chat_mark', { p_kind: k, p_id: id, p_read: !!read }); } catch (e) { toast(soErr2(e)); dmPoll(); }
}
async function cvPin(k, id, on) {
  const c = cvRow(k, id);
  try { await adRpc('chat_pin', { p_kind: k, p_id: id, p_on: !!on }); if (c) c.pinned_at = on ? new Date().toISOString() : null; soList(); }
  catch (e) { toast(soErr2(e)); }
}
async function cvMarkAll() {
  DM.inbox.forEach(c => { c.unread = 0; c.marked = false; });
  DM.unread = 0; ntBadge(); soList();
  if (openK === 'friends' && FR.list) frDraw();
  try { await adRpc('chat_mark_all'); } catch (e) { toast(soErr2(e)); }
  dmPoll();
}
function soCall(k, id, video) {
  if (!soCalls()) return;
  try { Promise.resolve(Ameplay.calls.start({ kind: k, id }, { video: !!video })).catch(() => {}); } catch (e) {}
}
function soPull(uid) {
  try { Promise.resolve(Ameplay.partyPull(uid)).then(r => { if (r && r.ok === false) toast(auT('Could not bring them into your party.')); }, () => toast(auT('Could not bring them into your party.'))); } catch (e) {}
}
function soCopy(t) {
  const ok = () => toast(auT('Copied')), bad = () => toast(auT('Could not copy. Select the text instead.'));
  try { navigator.clipboard.writeText(String(t || '')).then(ok, bad); } catch (e) { bad(); }
}
async function soUnfriendAsk(id) {
  const nm = soName(id);
  if (!await soAsk({ t: auT('Remove {u} from your friends?').replace('{u}', nm), b: auT('You will not be able to chat until you are friends again.'), ok: auT('Remove'), danger: true })) return;
  try {
    await adRpc('remove_friend', { p_friend: id });
    toast(auT('{u} was removed from your friends').replace('{u}', nm)); track('friend', { act: 'remove' });
    if (cvIs('dm', id)) dmBack();
    if (SO.last && SO.last.id === id) SO.last = null;
    await frLoad(); rtSend(id, { t: 'fr' }); soList(); ntBadge();
  } catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many changes') : auT('Could not update. Check your connection and try again.')); }
}
async function soBlockAsk(id, nm) {
  nm = nm || soName(id);
  if (!await soAsk({ t: auT('Block {u}?').replace('{u}', nm), b: auT('They will be removed from your friends and will not be able to message you. You can unblock them later in Friends.'), ok: auT('Block'), danger: true })) return;
  try { await soBlock(id); toast(auT('{u} is blocked.').replace('{u}', nm)); track('friend', { act: 'block' }); if (DM.cv && DM.cv.k === 'group') dmRender(); }
  catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many changes') : auT('Could not update. Check your connection and try again.')); }
}
async function soReportDo(id, r) {
  try { await soReport(id, r); toast(auT('Thanks. An admin will look at your report.')); track('friend', { act: 'report', r }); }
  catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many reports') : auT('Could not send. Check your connection and try again.')); }
}
async function dmReport(m, r) {
  try { await adRpc('chat_report', { p_msg: m.id, p_reason: r }); toast(auT('Thanks. An admin will look at your report.')); track('friend', { act: 'report', r }); }
  catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many reports') : soErr2(e, 'Could not send. Check your connection and try again.')); }
}
async function dmReact(m, e) {
  const me = SB.user ? SB.user.id : '', had = (m.reacts || []).some(x => x.e === e && (x.u || []).indexOf(me) >= 0), R = (m.reacts || []).map(x => ({ e: x.e, u: (x.u || []).filter(u => u !== me) }));
  if (!had) { const x = R.find(y => y.e === e); if (x) x.u.push(me); else R.push({ e, u: [me] }); }
  dmSwap(Object.assign({}, m, { reacts: R.filter(x => x.u.length) }));
  try { await adRpc('chat_react', { p_msg: m.id, p_emoji: e }); }
  catch (er) { dmSwap(m); toast(soErr2(er, 'Could not react. Try again.')); }
}
async function dmDelAsk(m) {
  if (!await soAsk({ t: auT('Delete this message?'), b: m.mine ? auT('Everyone in this chat will see that you deleted it.') : auT('Everyone in this chat will see that it was deleted.'), ok: auT('Delete'), danger: true })) return;
  try {
    await adRpc('chat_delete', { p_msg: m.id });
    if (DM.ed && DM.ed.id === m.id) dmBarX();
    if (DM.rp && DM.rp.id === m.id) { DM.rp = null; dmBar(); }
    dmSwap(Object.assign({}, m, { deleted_at: new Date().toISOString(), deleted_by: SB.user.id, body: null, meta: {}, reacts: [] }));
    dmSeenDraw(); dmPoll();
  } catch (e) { toast(soErr2(e, 'Could not delete the message. Try again.')); }
}
async function dmVersions(m) {
  const ov = soOv(auT('Edit history'), '<i class="sk sk-row"></i><i class="sk sk-row"></i>', { cls: 'so-ovv' });
  let L;
  try { L = await adRpc('chat_versions', { p_msg: m.id }); } catch (e) { if (ov.isConnected) ov.querySelector('.so-ovb').innerHTML = `<div class="so-empty"><span>${esc(soErr2(e, 'Could not load the earlier versions. Try again.'))}</span></div>`; return; }
  if (!ov.isConnected) return;
  L = Array.isArray(L) ? L : [];
  const fmt = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  ov.querySelector('.so-ovb').innerHTML = `<p class="so-ovp">${esc(auT('Everyone in this chat can see earlier versions of an edited message.'))}</p>` + L.map((v, i) => `<div class="so-ver${v.is_current ? ' cur' : ''}"><small>${esc(v.is_current ? auT('Now') : i === 0 ? auT('Original') : auT('Edit {n}').replace('{n}', i))} · ${esc(fmt(v.written_at))}</small><div class="so-vb" translate="no">${esc(v.body || '')}</div></div>`).join('');
}
function rxWho(m) {
  const me = SB.user ? SB.user.id : '';
  soOv(auT('Reactions'), (m.reacts || []).map(x => { const U = x.u || [], mine = U.indexOf(me) >= 0; return `<div class="so-rxw"><span class="so-rxe">${esc(x.e)}</span><span class="so-ft"><b>${esc(U.length)}</b><small translate="no">${esc(U.map(u => soUName(u)).join(', '))}</small></span>${mine ? `<button class="btn2" type="button" data-ch="rxdel" data-mid="${m.id}" data-e="${esc(x.e)}">${esc(auT('Remove mine'))}</button>` : `<button class="btn2" type="button" data-ch="rxadd" data-mid="${m.id}" data-e="${esc(x.e)}">${esc(auT('React'))}</button>`}</div>`; }).join(''), { cls: 'so-ovr' });
}
function soProfile(uid, g0) {
  const f = soFriend(uid), G = DM.grp[g0 || (DM.cv && DM.cv.k === 'group' ? DM.cv.id : '')], x = G && (G.members || []).find(m => m.id === uid), nm = soUName(uid, null, x && x.name), un = f ? f.username : x ? x.username : '', on = f ? soOn(uid) : null;
  const call = f && soCalls() ? `<button class="btn2" type="button" data-ch="pcall" data-u="${esc(uid)}">${SO_ICO.phone}<span>${esc(auT('Voice call'))}</span></button><button class="btn2" type="button" data-ch="pvid" data-u="${esc(uid)}">${SO_ICO.video}<span>${esc(auT('Video call'))}</span></button>` : '';
  const since = f && f.since ? `<small>${esc(auT('Friends since {d}').replace('{d}', new Date(f.since).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' })))}</small>` : '';
  const acts = blHas(uid) ? `<span class="so-why">${esc(auT('You blocked this player.'))}</span>` : f ? `<button class="btn2 pri" type="button" data-ch="pmsg" data-u="${esc(uid)}">${SO_ICO.chat}<span>${esc(auT('Message'))}</span></button>${call}${soActsHtml(uid, 'data-ch')}` : un ? `<button class="btn2 pri" type="button" data-ch="padd" data-un="${esc(un)}" data-u="${esc(uid)}">${SO_ICO.add}<span>${esc(auT('Add friend'))}</span></button>` : '';
  cgProfile(uid, soOv(auT('Profile'), `<div class="so-pf"><span class="pic" style="--h:${soHue(uid)}">${soInitU(uid, nm)}${f ? `<i class="fr-dot${soDot(on)}"></i>` : ''}</span><b translate="no">${esc(nm)}</b>${un ? `<span translate="no">@${esc(un)}</span>` : ''}${f ? `<em class="so-st${on ? on.a ? ' aw' : ' on' : ''}">${esc(soStatus(uid))}</em>` : ''}${since}<div class="so-pfa">${acts}</div></div>`, { cls: 'so-ovp2' }));
}
async function soAddFriend(un, nm) {
  try {
    const r = await sbRest('rpc/send_friend_request', { method: 'POST', body: { p_username: un } });
    toast(r === 'accepted' ? auT('You are now friends with {u}').replace('{u}', nm) : r === 'sent' ? auT('Friend request sent to {u}').replace('{u}', nm) : r === 'already_friends' ? auT('You are already friends') : r === 'cooldown' ? auT('This player declined your request recently. You can ask again in a few days.') : r === 'too_many_pending' ? auT('You have too many requests waiting. Cancel some first.') : auT('That player was not found'));
    track('friend', { act: 'request', r: String(r || '') });
    await frLoad();
    const o = (FR.req || []).find(q => q.username === un) || (FR.list || []).find(q => q.username === un);
    if (o) rtSend(o.other_id || o.friend_id, { t: 'fr' });
  } catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many friend requests') : auT('Could not update. Check your connection and try again.')); }
}
async function soLink(a) {
  const h = soHref(a.getAttribute('href') || '');
  if (!h) return;
  const u = new URL(h);
  if (u.origin === location.origin) { window.open(h, '_blank', 'noopener'); return; }
  const odd = /(^|\.)xn--/.test(u.hostname) || /^\d+(\.\d+){3}$/.test(u.hostname) || !!u.username;
  if (await soAsk({ t: auT('Open this link?'), b: auT('It opens {h} in a new tab, outside Gameplay Games. Only open links from people you trust.').replace('{h}', u.hostname), x: h, w: odd ? auT('Careful: this link may not go where it looks like it goes.') : '', ok: auT('Open link') })) window.open(h, '_blank', 'noopener,noreferrer');
}
function dmFind(on) {
  const el = $('#chat'), f = el && el.querySelector('.ch-fd');
  if (!f) return;
  const had = !!DM.fq;
  f.hidden = !on;
  DM.fq = on ? { q: '', ids: [], i: -1 } : null;
  const inp = f.querySelector('input');
  if (!on) { inp.value = ''; f.querySelector('.ch-fdn').textContent = ''; if (had) dmMarks(); el.querySelectorAll('.ch-hit').forEach(x => x.classList.remove('ch-hit')); return; }
  inp.focus({ preventScroll: true });
}
async function dmFindRun(q) {
  const cv = DM.cv, F = DM.fq, n = $('#chat .ch-fdn');
  if (!cv || !F) return;
  F.q = q.length >= 2 ? q : ''; F.ids = []; F.i = -1;
  dmMarks();
  if (!F.q) { n.textContent = ''; return; }
  let r;
  try { r = await adRpc('chat_search', { p_kind: cv.k, p_id: cv.id, p_q: q }); } catch (e) { n.textContent = auT('Search failed'); return; }
  if (DM.fq !== F || F.q !== q) return;
  F.ids = (Array.isArray(r) ? r : []).map(x => +x.id).filter(Boolean).sort((a, b) => b - a);
  if (!F.ids.length) { n.textContent = auT('No results'); return; }
  F.i = -1; dmFindGo(1);
}
async function dmFindGo(d) {
  const F = DM.fq, n = $('#chat .ch-fdn');
  if (!F || !F.ids.length) return;
  F.i = Math.min(F.ids.length - 1, Math.max(0, F.i + d));
  n.textContent = auT('{i} of {n}').replace('{i}', F.i + 1).replace('{n}', F.ids.length);
  $('#chat').querySelectorAll('.ch-hit').forEach(x => x.classList.remove('ch-hit'));
  if (await dmJump(F.ids[F.i])) { const el = $('#chat .ch-m [data-mid="' + F.ids[F.i] + '"]'); if (el) el.classList.add('ch-hit'); }
}
function dmMarks() {
  const box = $('#chat .ch-m');
  if (!box) return;
  DM.msgs.forEach(m => { if (m.kind !== 'text' || m.deleted_at) return; const b = box.querySelector('[data-mid="' + m.id + '"] .ch-b'); if (b) b.innerHTML = cmFmt(m.body || ''); });
}
async function dmJump(id) {
  let el, n = 0;
  while (!(el = $('#chat .ch-m [data-mid="' + id + '"]')) && DM.more && n++ < 20) { if (!await dmOlder()) break; }
  if (!el) { toast(auT('That message is too far back to show.')); return false; }
  el.scrollIntoView({ block: 'center', behavior: motionOK() ? 'smooth' : 'auto' });
  el.classList.remove('ch-hl'); void el.offsetWidth; el.classList.add('ch-hl');
  return true;
}
const GN = { sel: new Set(), q: '', hue: 0, file: null, url: '', gid: null };
async function grpLoad(gid) {
  if (DM.miss || !gid) return null;
  try {
    const g = await adRpc('chat_group_info', { p_group: gid });
    if (!g || !g.id) return null;
    DM.grp[gid] = g;
    if (cvIs('group', gid)) { dmHead(); soTyDraw(); }
    if ($('#chat .so-ov[data-gi="' + gid + '"]')) grpInfoDraw(gid);
    return g;
  } catch (e) { return null; }
}
function grpPick(gid) {
  if (!FR.list) frLoad().then(() => grpPickDraw());
  GN.sel = new Set(); GN.q = ''; GN.gid = gid || null; GN.file = null; GN.hue = Math.floor(Math.random() * 360);
  if (GN.url) URL.revokeObjectURL(GN.url);
  GN.url = '';
  const nw = !gid;
  const ov = soOv(auT(nw ? 'New group' : 'Add friends to the group'), (nw ? `<div class="so-gn"><button class="pic so-gav so-gpic" type="button" data-ch="gnpic" style="--h:${GN.hue}" aria-label="${esc(auT('Add a group picture'))}" title="${esc(auT('Add a group picture'))}">${SO_ICO.cam}</button><label class="so-gni"><small>${esc(auT('Group name'))}</small><input type="text" class="so-gname" maxlength="40" autocomplete="off" spellcheck="false" placeholder="${esc(auT('Optional'))}"></label></div>` : '') + `<label class="so-sr">${SO_ICO.find}<input type="search" class="so-gq" placeholder="${esc(auT('Search friends'))}" aria-label="${esc(auT('Search friends'))}" autocomplete="off" maxlength="40"></label><div class="so-gsel"></div><div class="so-gl" role="group" aria-label="${esc(auT('Friends'))}"></div><div class="so-gf"><span class="note so-gnote" role="status"></span><button class="btn2 pri" type="button" data-ch="${nw ? 'gmake' : 'gadd'}" disabled>${esc(auT(nw ? 'Create group' : 'Add to group'))}</button></div><input type="file" class="so-gfile" accept="image/*" hidden>`, { cls: 'so-ovg' });
  ov.querySelector('.so-gq').addEventListener('input', e => { GN.q = e.target.value.trim().toLowerCase().replace(/^@/, ''); grpPickDraw(); });
  const fi = ov.querySelector('.so-gfile');
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; fi.value = ''; if (!f || !/^image\//.test(f.type)) return; GN.file = f; if (GN.url) URL.revokeObjectURL(GN.url); GN.url = URL.createObjectURL(f); const b = ov.querySelector('.so-gpic'); if (b) b.innerHTML = `<img src="${esc(GN.url)}" alt="">`; });
  grpPickDraw();
}
function grpPickDraw() {
  const ov = $('#chat .so-ovg');
  if (!ov) return;
  const G = GN.gid && DM.grp[GN.gid], have = new Set(G ? (G.members || []).map(m => m.id) : []), staff = adIsAdmin(), room = staff ? 9999 : 30 - Math.max(1, have.size), q = GN.q;
  const all = (FR.list || []).filter(f => !have.has(f.friend_id) && !blHas(f.friend_id)), L = all.filter(f => !q || (f.username || '').includes(q) || (f.display_name || '').toLowerCase().includes(q)).sort((a, b) => (a.display_name || a.username || '').localeCompare(b.display_name || b.username || ''));
  const full = GN.sel.size >= room;
  ov.querySelector('.so-gl').innerHTML = !FR.list ? '<i class="sk sk-row"></i>'.repeat(3) : !all.length ? `<div class="so-empty"><span>${esc(GN.gid ? auT('All your friends are already in this group.') : auT('Add friends first, then make a group with them.'))}</span>${GN.gid ? '' : `<button class="btn2 pri" type="button" data-ch="find">${esc(auT('Find friends'))}</button>`}</div>` : !L.length ? `<div class="so-empty"><span>${esc(auT('No friend matches “{q}”.').replace('{q}', q))}</span></div>` : L.map(f => { const id = f.friend_id, on = GN.sel.has(id), nm = f.display_name || f.username || '?'; return `<button class="so-gr${on ? ' on' : ''}" type="button" role="checkbox" aria-checked="${on}" data-ch="gtog" data-id="${esc(id)}"${!on && full ? ' aria-disabled="true"' : ''}><span class="pic">${soInit(nm)}<i class="fr-dot${soDot(soOn(id))}"></i></span><span class="so-ft"><b translate="no">${esc(nm)}</b><small translate="no">@${esc(f.username || '')}</small></span><span class="so-ck">${SO_ICO.check}</span></button>`; }).join('');
  ov.querySelector('.so-gsel').innerHTML = [...GN.sel].map(id => `<button class="so-chip" type="button" data-ch="gtog" data-id="${esc(id)}" aria-label="${esc(auT('Remove {u}').replace('{u}', soName(id)))}"><span translate="no">${esc(soName(id))}</span>${SO_ICO.x}</button>`).join('');
  const b = ov.querySelector('[data-ch="gmake"],[data-ch="gadd"]');
  b.disabled = !GN.sel.size;
  ov.querySelector('.so-gnote').textContent = staff ? auT('{n} selected').replace('{n}', GN.sel.size) : auT('{n} of {m} people').replace('{n}', GN.sel.size + Math.max(1, have.size)).replace('{m}', 30);
}
async function grpPicUp(gid, file) {
  const bm = await createImageBitmap(file), s = Math.min(bm.width, bm.height), c2 = document.createElement('canvas');
  c2.width = c2.height = 256;
  c2.getContext('2d').drawImage(bm, (bm.width - s) / 2, (bm.height - s) / 2, s, s, 0, 0, 256, 256);
  bm.close && bm.close();
  let blob = await new Promise(r => c2.toBlob(r, 'image/webp', .85)), ext = 'webp';
  if (!blob || blob.type !== 'image/webp') { blob = await new Promise(r => c2.toBlob(r, 'image/jpeg', .85)); ext = blob && blob.type === 'image/png' ? 'png' : 'jpg'; }
  const path = SB.user.id + '/' + gid + '/' + fxId() + '.' + ext, c = await sbClient();
  const { error } = await c.storage.from('dm').upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) throw error;
  await adRpc('chat_group_pic', { p_group: gid, p_path: path });
}
async function grpMake(b) {
  const ov = $('#chat .so-ovg'), ids = [...GN.sel], note = m => { ov.querySelector('.so-gnote').textContent = m; };
  if (!ov || !ids.length) return;
  const typed = ov.querySelector('.so-gname').value.trim(), name = typed || ids.map(soName).join(', ').slice(0, 40);
  if (typed && window.Ameplay && typeof Ameplay.nameCheck === 'function') { try { const r = await Promise.resolve(Ameplay.nameCheck(typed, { reserved: true })); if (r && r.ok === false) { note(auT('Choose another group name.')); return; } } catch (e) {} }
  b.disabled = true; b.classList.add('is-busy');
  try {
    const gid = await adRpc('chat_group_create', { p_name: name, p_members: ids, p_hue: GN.hue });
    if (GN.file) { try { await grpPicUp(gid, GN.file); } catch (e) { toast(auT('The group was made, but the picture could not be sent.')); } }
    track('dm', { act: 'group' });
    soOvX(true); await dmPoll(); await grpLoad(gid);
    cvOpen({ k: 'group', id: gid });
  } catch (e) { b.disabled = false; b.classList.remove('is-busy'); note(soErr2(e)); }
}
async function grpAddDo(b) {
  const gid = GN.gid, ids = [...GN.sel], ov = $('#chat .so-ovg');
  if (!gid || !ids.length) return;
  b.disabled = true; b.classList.add('is-busy');
  try { const n = await adRpc('chat_group_add', { p_group: gid, p_users: ids }); cgGrpAdded(gid, ids, n); soOvX(true); await grpLoad(gid); if (cvIs('group', gid)) dmThread(); grpInfo(gid); }
  catch (e) { b.disabled = false; b.classList.remove('is-busy'); if (ov) ov.querySelector('.so-gnote').textContent = soErr2(e); }
}
function grpInfo(gid) {
  soOv(auT('Group info'), '<i class="sk sk-row"></i>'.repeat(3), { gi: gid, cls: 'so-ovi' });
  if (DM.grp[gid]) grpInfoDraw(gid);
  grpLoad(gid);
}
function grpInfoDraw(gid) {
  const ov = $('#chat .so-ov[data-gi="' + gid + '"]'), G = DM.grp[gid];
  if (!ov || !G) return;
  const me = SB.user ? SB.user.id : '', staff = adIsAdmin(), adm = G.role === 'admin' || staff, M = G.members || [], c = cvRow('group', gid), mu = cvMuted(c), inG = !!G.role;
  const ae = document.activeElement, fk = ae && ov.contains(ae) ? ae.dataset.ch + '|' + (ae.dataset.u || '') : '';
  const ab = (k, i, t, x) => `<button class="so-gib" type="button" data-ch="${k}"${x || ''}>${i}<span>${esc(t)}</span></button>`;
  const rows = M.map(m => { const nm = m.id === me ? auT('You') : soUName(m.id, gid, m.name), on = soOn(m.id); return `<div class="so-mr" data-u="${esc(m.id)}"><button class="so-mrb" type="button"${m.id === me ? ' disabled' : ` data-ch="pmenu" data-u="${esc(m.id)}" aria-haspopup="menu"`} aria-label="${esc(nm + (m.role === 'admin' ? ', ' + auT('Group admin') : ''))}"><span class="pic" style="--h:${soHue(m.id)}">${soInitU(m.id, nm)}${soFriend(m.id) ? `<i class="fr-dot${soDot(on)}"></i>` : ''}</span><span class="so-ft"><b translate="no">${esc(nm)}</b><small translate="no">@${esc(m.username || '')}${m.id === G.created_by ? ' · ' + esc(auT('Created the group')) : ''}</small></span>${m.role === 'admin' ? `<em class="so-adm">${esc(auT('Group admin'))}</em>` : ''}${m.id === me ? '' : SO_ICO.dots}</button></div>`; }).join('');
  ov.querySelector('.so-ovb').innerHTML = `<div class="so-gh"><button class="so-gip" type="button" data-ch="gpic"${inG ? '' : ' disabled'} aria-label="${esc(auT('Change the group picture'))}" title="${esc(auT('Change the group picture'))}">${cvAv({ k: 'group', id: gid })}${inG ? `<span class="so-gic">${SO_ICO.cam}</span>` : ''}</button>${DM.ren === gid ? `<form class="so-ren" novalidate><input type="text" maxlength="40" value="${esc(G.name)}" aria-label="${esc(auT('Group name'))}" autocomplete="off" spellcheck="false"><button class="btn2 pri" type="submit">${esc(auT('Save'))}</button><button class="btn2" type="button" data-ch="grenx">${esc(auT('Cancel'))}</button></form>` : `<div class="so-gin"><b translate="no">${esc(G.name)}</b>${inG ? `<button class="x" type="button" data-ch="gren" aria-label="${esc(auT('Rename the group'))}" title="${esc(auT('Rename the group'))}">${SO_ICO.edit}</button>` : ''}</div>`}<small>${esc(auT('Group chat · {n} members').replace('{n}', M.length))}</small><span class="note so-ginote" role="status"></span></div>` +
    (inG ? `<div class="so-gia">${c ? mu ? ab('gimute', SO_ICO.bell, auT('Unmute')) : ab('gimute', SO_ICO.mute, auT('Mute'), ' aria-haspopup="menu"') : ''}${ab('gisearch', SO_ICO.find, auT('Search'))}${soCalls() ? ab('gicall', SO_ICO.phone, auTc('chat', 'Call')) : ''}${ab('giadd', SO_ICO.add, auT('Add'))}</div>` : '') +
    `<div class="so-sh">${esc(auT('Members'))} — ${M.length}</div><div class="so-ml">${rows}</div><div class="so-gid">${inG && G.pic ? ab('gipicx', SO_ICO.img, auT('Remove the group picture')) : ''}${inG ? ab('gileave', SO_ICO.leave, auT('Leave group'), ' data-dng="1"') : ''}${G.created_by === me || staff ? ab('gidel', SO_ICO.trash, auT('Delete the group for everyone'), ' data-dng="1"') : ''}</div><input type="file" class="so-gfile" accept="image/*" hidden>`;
  cgInfo(ov, G, gid);
  ov.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
  const fi = ov.querySelector('.so-gfile');
  fi.addEventListener('change', async () => { const f = fi.files && fi.files[0]; fi.value = ''; if (!f || !/^image\//.test(f.type)) return; const n = ov.querySelector('.so-ginote'); if (n) n.textContent = auT('Sending the picture…'); try { await grpPicUp(gid, f); await grpLoad(gid); dmPoll(); } catch (e) { const n2 = $('#chat .so-ginote'); if (n2) n2.textContent = sbLimit(e) ? soErr2(e) : auT('Could not change the picture. Try another one.'); } });
  const ri = ov.querySelector('.so-ren input');
  if (ri) { ri.focus({ preventScroll: true }); ri.select(); }
  else if (fk) { const [k, u] = fk.split('|'), g = ov.querySelector(`[data-ch="${CSS.escape(k)}"]${u ? `[data-u="${CSS.escape(u)}"]` : ''}`); if (g) g.focus({ preventScroll: true }); }
}
async function grpRenSave() {
  const gid = DM.ren, ov = gid && $('#chat .so-ov[data-gi="' + gid + '"]'), inp = ov && ov.querySelector('.so-ren input'), note = m => { const n = ov.querySelector('.so-ginote'); if (n) n.textContent = m; };
  if (!inp) return;
  const v = inp.value.trim();
  if (!v) { note(auT('Write a group name.')); return; }
  if (DM.grp[gid] && v === DM.grp[gid].name) { DM.ren = null; grpInfoDraw(gid); return; }
  if (window.Ameplay && typeof Ameplay.nameCheck === 'function') { try { const r = await Promise.resolve(Ameplay.nameCheck(v, { reserved: true })); if (r && r.ok === false) { note(auT('Choose another group name.')); return; } } catch (e) {} }
  try { await adRpc('chat_group_rename', { p_group: gid, p_name: v }); DM.ren = null; await grpLoad(gid); dmPoll(); }
  catch (e) { note(soErr2(e)); }
}
async function grpLeaveAsk(gid) {
  const r = await soAsk({ t: auT('Leave {g}?').replace('{g}', cvTitle({ k: 'group', id: gid })), b: auT('You will stop getting its messages. The other members will see that you left.'), chk: auT('Do not let anyone add me back to this group'), ok: auT('Leave'), danger: true });
  if (!r) return;
  try {
    await adRpc('chat_group_leave', { p_group: gid, p_block: !!r.chk });
    if (cvIs('group', gid)) dmBack(); else soOvX(true);
    if (SO.last && SO.last.id === gid) SO.last = null;
    delete DM.dr['group:' + gid]; dmDraftSave();
    toast(auT('You left the group.')); dmPoll();
  } catch (e) { toast(soErr2(e)); }
}
async function grpKick(gid, uid, nm) {
  if (!await soAsk({ t: auT('Remove {u} from {g}?').replace('{u}', nm).replace('{g}', cvTitle({ k: 'group', id: gid })), b: auT('They will stop getting the messages of this group. Someone can add them again later.'), ok: auT('Remove'), danger: true })) return;
  try { await adRpc('chat_group_remove', { p_group: gid, p_user: uid }); await grpLoad(gid); if (cvIs('group', gid)) dmThread(); }
  catch (e) { toast(soErr2(e)); }
}
async function grpAdmin(gid, uid, on) {
  try { await adRpc('chat_group_admin', { p_group: gid, p_user: uid, p_on: !!on }); await grpLoad(gid); if (cvIs('group', gid)) dmThread(); }
  catch (e) { toast(soErr2(e)); }
}
async function grpDelAsk(gid) {
  if (!await soAsk({ t: auT('Delete {g} for everyone?').replace('{g}', cvTitle({ k: 'group', id: gid })), b: auT('Every member loses the group and its messages. This cannot be undone.'), ok: auT('Delete group'), danger: true })) return;
  try { await adRpc('chat_group_delete', { p_group: gid }); if (cvIs('group', gid)) dmBack(); else soOvX(true); if (SO.last && SO.last.id === gid) SO.last = null; toast(auT('The group was deleted.')); dmPoll(); }
  catch (e) { toast(soErr2(e)); }
}
async function dmAct(k, b) {
  const cv = DM.cv, pid = cvPid(), mid = b.closest('[data-mid]') ? +b.closest('[data-mid]').dataset.mid : 0, m = mid ? DM.msgs.find(x => x.id === mid) : null;
  if (k.slice(0, 2) === 'cm' && k !== 'cmenu') { cmAct(k, b, m); return; }
  if (cgAct(k, b)) return;
  if (k === 'close') { dmClose(); const l = $('#sodl'); if (l && !l.hidden) l.focus({ preventScroll: true }); return; }
  if (k === 'back') { dmBack(); return; }
  if (k === 'so') { cvOpen({ k: 'dm', id: b.dataset.id }); return; }
  if (k === 'sg') { cvOpen({ k: 'group', id: b.dataset.id }); return; }
  if (k === 'find') { dmClose(); setOpen('friends'); return; }
  if (k === 'gnew') { grpPick(null); return; }
  if (k === 'readall') { cvMarkAll(); return; }
  if (k === 'cmenu') { cvMenu(b.dataset.k, b.dataset.id, { el: b, kb: true }); return; }
  if (k === 'ovx') { soOvX(); return; }
  if (k === 'link') { soLink(b); return; }
  if (k === 'img') { $('#chat .ch-f input[type=file]').click(); return; }
  if (k === 'file') { dmFileTip($('#chat .ch-fh').hidden); return; }
  if (k === 'pickf') { dmFileTip(false); $('#chat .ch-fi').click(); return; }
  if (k === 'pkx') { soPick(false); return; }
  if (k === 'go') { dmClose(); closeAll(); go(href(b.dataset.g, b.dataset.c), false); toast(auT('Joining the party…')); return; }
  if (k === 'gtog') { if (b.getAttribute('aria-disabled') === 'true') { toast(auT('Groups can have up to 30 people.')); return; } const id = b.dataset.id; if (GN.sel.has(id)) GN.sel.delete(id); else GN.sel.add(id); grpPickDraw(); const n = $(`#chat .so-gl [data-id="${CSS.escape(id)}"]`); if (n && b.closest('.so-gl')) n.focus({ preventScroll: true }); return; }
  if (k === 'gnpic') { const f = $('#chat .so-ovg .so-gfile'); if (f) f.click(); return; }
  if (k === 'gmake') { grpMake(b); return; }
  if (k === 'gadd') { grpAddDo(b); return; }
  if (k === 'pmsg') { soOvX(true); cvOpen({ k: 'dm', id: b.dataset.u }); return; }
  if (k === 'padd') { b.disabled = true; await soAddFriend(b.dataset.un, soUName(b.dataset.u)); return; }
  if (k === 'pcall' || k === 'pvid') { soOvX(true); soCall('dm', b.dataset.u, k === 'pvid'); return; }
  const gi = b.closest('.so-ov[data-gi]'), gid = gi ? gi.dataset.gi : null;
  if (gid) {
    if (k === 'gpic') { const f = gi.querySelector('.so-gfile'); if (f) f.click(); return; }
    if (k === 'gren') { DM.ren = gid; grpInfoDraw(gid); return; }
    if (k === 'grenx') { DM.ren = null; grpInfoDraw(gid); return; }
    if (k === 'gimute') { if (cvMuted(cvRow('group', gid))) cvMute('group', gid, 0).then(() => grpInfoDraw(gid)); else soMenu(SO_MUTE.map(([n, t]) => ({ t: auT(t), fn: () => cvMute('group', gid, n).then(() => grpInfoDraw(gid)) })), { el: b, kb: true }); return; }
    if (k === 'gisearch') { soOvX(true); if (!cvIs('group', gid)) await cvOpen({ k: 'group', id: gid }); dmFind(true); return; }
    if (k === 'gicall') { soOvX(true); soCall('group', gid, false); return; }
    if (k === 'giadd') { grpPick(gid); return; }
    if (k === 'gileave') { grpLeaveAsk(gid); return; }
    if (k === 'gidel') { grpDelAsk(gid); return; }
    if (k === 'gipicx') { try { await adRpc('chat_group_pic', { p_group: gid, p_path: null }); await grpLoad(gid); dmPoll(); } catch (e) { toast(soErr2(e)); } return; }
    if (k === 'pmenu') { memMenu(b.dataset.u, { el: b, kb: true }, gid); return; }
  }
  if (!cv) return;
  if (k === 'hmenu') { cvMenu(cv.k, cv.id, { el: b, kb: true }); return; }
  if (k === 'info') { if (cv.k === 'group') grpInfo(cv.id); else soProfile(cv.id); return; }
  if (k === 'pmenu') { memMenu(b.dataset.u, { el: b, kb: true }); return; }
  if (k === 'mmenu') { msgMenu(mid, { el: b, kb: true }); return; }
  if (k === 'rx' && m) { if (auCoarse()) rxWho(m); else dmReact(m, b.dataset.e); return; }
  if ((k === 'rxdel' || k === 'rxadd') && b.dataset.mid) { const x = DM.msgs.find(y => y.id === +b.dataset.mid); soOvX(true); if (x) dmReact(x, b.dataset.e); return; }
  if (k === 'ver' && m) { dmVersions(m); return; }
  if (k === 'jump') { dmJump(+b.dataset.q); return; }
  if (k === 'latest') { const box = $('#chat .ch-m'); DM.nw = 0; box.scrollTo({ top: box.scrollHeight, behavior: motionOK() ? 'smooth' : 'auto' }); dmScroll(); return; }
  if (k === 'older') { dmOlder(); return; }
  if (k === 'rbx') { dmBarX(); $('#chat .ch-f textarea').focus({ preventScroll: true }); return; }
  if (k === 'unhide' && mid) { DM.shown.add(mid); const x = DM.msgs.find(y => y.id === mid); if (x) dmSwap(x); return; }
  if (k === 'fdx') { dmFind(false); return; }
  if (k === 'fdp') { dmFindGo(1); return; }
  if (k === 'fdn') { dmFindGo(-1); return; }
  if (k === 'pk') { soHost(b.dataset.g, pid); return; }
  if (k === 'invite' && b.dataset.g && !b.dataset.id) { b.disabled = true; await soInvite(pid, soCan(b.dataset.g) ? b.dataset.g : null); b.disabled = false; soCdApply(); return; }
  if (k === 'invite' || k === 'pick' || k === 'join') { await soDo(k, b.dataset.id || pid, b); if (DM.cv) dmHead(); }
}
function soLight(src) {
  if (cmView(src)) return;
  let lb = $('#soLight');
  if (!lb) { lb = document.createElement('div'); lb.id = 'soLight'; lb.className = 'solight'; lb.innerHTML = '<img alt="">'; lb.addEventListener('click', e => { e.stopPropagation(); vis(lb, false); }); document.body.append(lb); }
  soPlace();
  lb.querySelector('img').src = src; vis(lb, true);
}
Ameplay.chat = {
  current: () => { const c = DM.cv; return c ? { kind: c.k, id: c.id, title: cvTitle(c), members: cvMembers(c) } : null; },
  info: conv => { if (!conv || !conv.id) return null; const c = { k: conv.kind === 'group' ? 'group' : 'dm', id: conv.id }; if (c.k === 'dm' ? !soFriend(c.id) && !cvRow('dm', c.id) : !cvRow('group', c.id) && !DM.grp[c.id]) return null; return { title: cvTitle(c), members: cvMembers(c) }; },
  muted: conv => cgDnd() || (!!conv && cvMuted(cvRow(conv.kind === 'group' ? 'group' : 'dm', conv.id))),
  onOpen: fn => { if (typeof fn !== 'function') return () => {}; DM.hk.open.push(fn); return () => { DM.hk.open = DM.hk.open.filter(f => f !== fn); }; },
  headerSlot: () => DM.cv ? $('#chat .so-cv .ch-calls') : null,
  bannerSlot: () => DM.cv ? $('#chat .so-cv .ch-banner') : null,
  open: conv => cvOpen({ k: conv && conv.kind === 'group' ? 'group' : 'dm', id: conv && conv.id }),
  registerSystem: (type, fn) => { if (typeof type !== 'string' || typeof fn !== 'function') return; DM.sys[type] = fn; if (DM.cv && DM.msgs.some(m => m.kind === 'system' && m.meta && m.meta.type === type)) dmRender(); },
  onNudge: (t, fn) => { if (typeof fn !== 'function') return () => {}; (DM.hk.n[t] = DM.hk.n[t] || []).push(fn); return () => { DM.hk.n[t] = (DM.hk.n[t] || []).filter(f => f !== fn); }; }
};

function soFriendRow(f) {
  const id = f.friend_id, on = soOn(id), open = FR.open === id, c = cvRow('dm', id), un = cvUn(c);
  const name = f.display_name || f.username || '?';
  const x = open ? `<div class="fr-x">${FR.rep === id ? soRepHtml(id, 'data-fr') : `<button class="btn2" type="button" data-fr="chat" data-id="${esc(id)}">${SO_ICO.chat}<span>${esc(auT('Chat'))}</span></button>${soActsHtml(id, 'data-fr')}<button class="btn2" type="button" data-fr="remove" data-id="${esc(id)}">${esc(auT('Remove'))}</button><button class="btn2" type="button" data-fr="block" data-id="${esc(id)}">${esc(auT('Block'))}</button><button class="btn2" type="button" data-fr="report" data-id="${esc(id)}">${esc(auT('Report'))}</button>`}</div>` : '';
  return `<div class="frow fr-f${open ? ' open' : ''}" role="listitem" tabindex="0" data-frc="${esc(id)}"><span class="pic">${esc(gpIni(name))}<i class="fr-dot${soDot(on)}"></i></span><div class="fr-n"><b>${esc(name)}</b><span>@${esc(f.username || '')}</span><em class="fr-st${on ? on.a ? ' aw' : ' on' : ''}">${esc(soStatus(id))}</em></div><div class="fr-a">${un ? `<span class="fr-un">${un > 9 ? '9+' : un}</span>` : ''}<button class="btn2 icon2" type="button" data-fr="chat" data-id="${esc(id)}" aria-label="${esc(auT('Chat'))}">${SO_ICO.chat}</button></div>${x}</div>`;
}
async function soFrAct(k, b) {
  if (!['chat', 'invite', 'pick', 'join'].includes(k)) return false;
  const id = b.dataset.id;
  if (b.getAttribute('aria-disabled') === 'true') { toast(b.title); return true; }
  await soDo(k, id, b);
  if (openK === 'friends' && FR.list) frDraw();
  return true;
}
async function frNudge() {
  const old = new Set((FR.req || []).filter(r => r.direction === 'incoming').map(r => r.id)), oldF = new Set((FR.list || []).map(f => f.friend_id)), had = !!FR.list;
  await frLoad();
  soList();
  if (!had) return;
  (FR.req || []).filter(r => r.direction === 'incoming' && !old.has(r.id)).forEach(r => { if (S.prefs.n_req !== false) ntPush({ k: 'fr', from: r.other_id, t: auT('{u} sent you a friend request').replace('{u}', r.display_name || r.username), b: '@' + r.username, a: { type: 'friends' } }); });
  (FR.list || []).filter(f => !oldF.has(f.friend_id)).forEach(f => ntPush({ k: 'fr', from: f.friend_id, t: auT('You are now friends with {u}').replace('{u}', f.display_name || f.username), b: '@' + f.username, a: { type: 'chat', uid: f.friend_id } }));
  ntBadge();
  rtSync();
}
function soNewGames() {
  const ids = games.map(g => g.id);
  let known = null;
  try { known = JSON.parse(localStorage.getItem('gameplay:known') || 'null'); } catch (e) {}
  try { localStorage.setItem('gameplay:known', JSON.stringify(ids)); } catch (e) {}
  if (!Array.isArray(known) || S.prefs.n_game === false) return;
  const K = new Set(known), fresh = ids.filter(id => !K.has(id));
  fresh.slice(0, 3).forEach(id => ntPush({ k: 'game', t: auT('New game: {g}').replace('{g}', soGameName(id)), b: auT('Just added. Be the first to set a record!'), a: { type: 'game', game: id } }));
  if (fresh.length > 3) ntPush({ k: 'game', t: auT('{n} new games').replace('{n}', fresh.length), b: auT('Check the home page to see them all.'), a: {} });
}
function soStart() {
  ntLoad();
  if (!SB.user) return;
  blLoad(); blSync();
  rtStart();
  pbStart();
  DM.first = true; DM.last = {}; DM.miss = false; DM.grp = {};
  DM.dk = 'gameplay:drafts:' + SB.user.id;
  try { const d = JSON.parse(localStorage.getItem(DM.dk) || '{}'); DM.dr = d && typeof d === 'object' && !Array.isArray(d) ? d : {}; } catch (e) { DM.dr = {}; }
  SO.key = 'gameplay:dock:' + SB.user.id;
  let st = null;
  try { st = JSON.parse(localStorage.getItem(SO.key) || 'null'); } catch (e) {}
  if (st) { if (!$('#chat') || $('#chat').hidden) SO.v = st.v === 'conv' ? 'conv' : 'list'; SO.last = typeof st.g === 'string' && st.g ? { k: 'group', id: st.g } : typeof st.u === 'string' && st.u ? { k: 'dm', id: st.u } : null; }
  soDockSync();
  frLoad().then(() => {
    ntBadge(); rtSync(); soList();
    if (st && st.o && !auCoarse() && matchMedia('(min-width:761px)').matches && (!$('#chat') || $('#chat').hidden)) { if (SO.v === 'conv' && SO.last && (SO.last.k === 'group' || soFriend(SO.last.id))) cvOpen(SO.last, true); else { soView('list'); soShow(true); soList(); } }
  });
  dmPoll();
  cgStart();
}
function soStop() {
  pbStop(false);
  rtStop(); dmClose();
  if (DM.dk) try { localStorage.removeItem(DM.dk); } catch (e) {}
  DM.inbox = []; DM.unread = 0; DM.msgs = []; DM.last = {}; dmUrlsDrop(true); DM.grp = {}; DM.dr = {}; DM.dk = ''; DM.miss = false; DM.shown = new Set(); DM.ren = null;
  SO.pend = SO.want = null; SO.last = null; SO.v = 'list'; SO.key = ''; SO.ty = {}; SO.gty = {}; SO.rep = SO.bc = null; SO.more = false; clearInterval(SO.pt);
  BL.ids = new Set(); BL.list = null; BL.key = '';
  NT.on = {}; ntClear();
  ntLoad();
  soDockSync();
  cgStop();
}
function soBoot() {
  MENUS.notifs = ['#nmenu', '#nbtn'];
  const right = document.querySelector('#top .right');
  right.insertAdjacentHTML('afterbegin', `<span class="onl" id="onl" hidden><i></i><b translate="no">0</b> <span>online</span></span><button class="icon" id="nbtn" type="button" aria-label="${esc(auT('Notifications'))}" aria-haspopup="true" aria-expanded="false" aria-controls="nmenu">${SO_ICO.bell}<em hidden></em></button>`);
  $('#abtn').insertAdjacentHTML('beforeend', '<em hidden></em>');
  right.insertAdjacentHTML('beforeend', `<div class="menu r nmenu" id="nmenu" hidden><div class="nm-h"><b>${esc(auT('Notifications'))}</b><button class="au-link" type="button" id="nall">${esc(auT('Mark all as read'))}</button></div><div class="nlist" id="nlist"></div></div>`);
  document.body.insertAdjacentHTML('beforeend', `<button class="so-dl" id="sodl" type="button" hidden aria-expanded="false" aria-controls="chat">${SO_ICO.chat}<span class="so-dlt">${esc(auT('Chat'))}</span><span class="so-dlo" hidden translate="no"><i></i><b>0</b></span><em hidden></em></button>`);
  $('#sodl').addEventListener('click', e => { e.stopPropagation(); soDock(); });
  $('#nbtn').addEventListener('click', e => { e.stopPropagation(); setOpen('notifs'); if (openK === 'notifs') ntDraw(); });
  $('#nall').addEventListener('click', e => { e.stopPropagation(); NT.list.forEach(n => { n.r = true; }); ntSave(); ntBadge(); ntDraw(); });
  $('#nlist').addEventListener('click', e => { const b = e.target.closest('[data-nid]'); if (!b) return; const n = NT.list.find(x => x.id === b.dataset.nid); if (!n) return; ntRead(n.id); closeAll(); ntAct(n); });
  $('#fr-l').addEventListener('contextmenu', soCtx);
  soPressOn($('#fr-l'));
  $('#fr-l').addEventListener('click', async e => {
    if (Date.now() - MN.lpAt < 650) { e.preventDefault(); e.stopPropagation(); return; }
    const b = e.target.closest('[data-fr]');
    if (b && ['chat', 'invite', 'pick', 'join'].includes(b.dataset.fr)) { e.stopPropagation(); await soFrAct(b.dataset.fr, b); return; }
    if (b) return;
    const r = e.target.closest('[data-frc]');
    if (r) { e.stopPropagation(); FR.open = FR.open === r.dataset.frc ? null : r.dataset.frc; frDraw(); }
  }, true);
  $('#fr-l').addEventListener('keydown', e => { const r = e.target.closest && e.target.closest('[data-frc]'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); r.click(); } });
  setInterval(() => { if (SB.user && document.visibilityState === 'visible') dmPoll(); }, 30000);
  setInterval(() => {
    if (!SB.user) return;
    const pa = soParty(), k = (cur ? cur.g.id : '') + '|' + (pa ? pa.code : '');
    if (k !== SO.gk) { SO.gk = k; if (DM.cv) dmHead(); if (openK === 'friends' && FR.list) frDraw(); rtTrack(true); }
    else if (soIdle() !== SO.away) rtTrack(true);
  }, 1000);
  const act = () => { SO.act = Date.now(); if (SO.away) { SO.away = false; rtTrack(true); } };
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pointermove'].forEach(t => addEventListener(t, act, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (SB.user && document.visibilityState === 'visible') { act(); dmPoll(); rtTrack(true); if (DM.cv && DM.unseen === cvKey(DM.cv) && dmSeeing()) dmRead(); } else if (SB.user) rtTrack(true); });
  addEventListener('pagehide', () => { if (SB.user && PB.t) pbStop(true); });
  addEventListener('pageshow', e => { if (e.persisted && SB.user && !PB.t) pbStart(); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(t => document.addEventListener(t, () => setTimeout(soPlace, 0)));
  new MutationObserver(() => { const c = $('#chat'); if (document.body.classList.contains('modal-open') && c && !c.hidden && !c.classList.contains('out')) dmClose(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  ntLoad();
  setTimeout(soNewGames, 3000);
}
const CHL = { last: '', at: 0 };
function gpChatLog(kind, game, room, body) {
  body = String(body == null ? '' : body).replace(/\s+/g, ' ').trim().slice(0, 500);
  if (!body || !SB.user || AD.locked) return;
  const k = kind + '|' + body, t = Date.now();
  if (CHL.last === k && t - CHL.at < 2500) return;
  CHL.last = k; CHL.at = t;
  adRpc('log_chat', { p_kind: kind, p_game: game || null, p_room: room || null, p_body: body }).catch(() => {});
}
const clText = el => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|)$/i.test(el.getAttribute('type') || ''))) && !el.closest('.g-lobby');
function clGame(v) {
  if (!cur) return;
  let room = null;
  try { const n = cur.api && cur.api.online && cur.api.net; room = n && n.code ? String(n.code) : null; } catch (e) {}
  if (!room) return;
  gpChatLog('game', cur.g.id, room, v);
}
(() => {
  const gb = document.getElementById('gamebox');
  if (!gb) return;
  gb.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && clText(e.target)) clGame(e.target.value); }, true);
  gb.addEventListener('submit', e => { const f = e.target; if (f && f.querySelectorAll) f.querySelectorAll('input, textarea').forEach(i => { if (clText(i)) clGame(i.value); }); }, true);
  gb.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if (!b || b.closest('.g-lobby') || (b.form && b.type === 'submit')) return;
    let p = b.parentElement;
    for (let i = 0; i < 2 && p && p !== gb; i++, p = p.parentElement) {
      const t = [...p.querySelectorAll('input, textarea')].filter(x => clText(x) && x.value.trim());
      if (t.length === 1) { clGame(t[0].value); return; }
      if (t.length > 1) return;
    }
  }, true);
})();
window.gpChatLog = gpChatLog;
window.gpParty = {
  signed: () => !!SB.user,
  friends: () => (FR.list || []).filter(f => !blHas(f.friend_id)).map(f => ({ id: f.friend_id, name: f.display_name || f.username || '?', status: soStatus(f.friend_id), on: !!soOn(f.friend_id) })).sort((a, b) => b.on - a.on || a.name.localeCompare(b.name)),
  invite: id => { const p = soParty(); if (!p) return Promise.reject(new Error('No party')); return soDm(id, 'invite', p, true); },
  err: e => soErr(e),
  signIn: () => { closeAll(); auOpen('main', '', '', 'in'); }
};
const PUB = { ch: null, me: 'p' + Math.random().toString(36).slice(2, 12), list: {}, mine: null, tt: 0, st: false, mo: null, q: 0, pr: {}, rj: 0, rn: 0 };
function pubStart() {
  if (PUB.st) return;
  PUB.st = true;
  sbClient().then(async c => {
    if (PUB.ch) return;
    prDrop(PUB.pr);
    const ch = PUB.ch = c.channel('parties', { config: { private: false, presence: { key: PUB.me } } });
    ch.on('presence', { event: 'sync' }, pubSync).subscribe(s => {
      if (PUB.ch !== ch) return;
      if (s === 'SUBSCRIBED') { PUB.rn = 0; PUB.pr.last = null; pubTrack(true); }
      else if (s === 'CLOSED') {
        DIAG.ev('net', { a: 'presence-closed', ch: 'parties' });
        if (PUB.dead === ch) return;
        PUB.dead = ch;
        clearTimeout(PUB.rj);
        PUB.rj = setTimeout(() => { if (PUB.ch !== ch) return; PUB.ch = null; PUB.st = false; try { c.removeChannel(ch); } catch (e) {} pubStart(); }, Math.min(60000, 9000 * Math.pow(2, PUB.rn = (PUB.rn || 0) + 1)));
      }
    });
  }).catch(() => { PUB.st = false; });
}
function pubSync() {
  const s = PUB.ch ? PUB.ch.presenceState() : {}, L = {};
  for (const k in s) {
    if (k === PUB.me) continue;
    const a = s[k], p = a && a[a.length - 1];
    if (!p || typeof p.g !== 'string' || typeof p.c !== 'string' || !byId.has(p.g) || !/^[A-Z0-9]{4,8}$/.test(p.c) || sfOff(p.g)) continue;
    const n = Math.max(1, Math.min(16, +p.n || 1)), m = Math.max(2, Math.min(16, +p.m || 2));
    if (n >= m) continue;
    (L[p.g] = L[p.g] || []).push({ c: p.c, n, m, h: String(p.h || '').replace(/[<>&"'`]/g, '').slice(0, 16), b: !!p.b, t: +p.t || 0 });
  }
  for (const k in L) L[k].sort((x, y) => x.b - y.b || y.n - x.n || x.t - y.t);
  PUB.list = L;
  cardPills();
  pubStrip();
  document.dispatchEvent(new CustomEvent('gp:pub'));
}
function pubTrack(fresh) {
  if (!PUB.ch) return;
  prSend(PUB.pr, PUB.ch, PUB.mine, fresh === true);
}
window.gpPubSet = (gid, o) => {
  if (!o && (!PUB.mine || PUB.mine.g !== gid)) return;
  PUB.mine = o || null;
  if (o) pubStart();
  pubTrack();
};
window.gpPubList = gid => (PUB.list[gid] || []).slice();
function cardPills() {
  const by = Date.now() - PB.at < 110000 ? PB.games : {};
  document.querySelectorAll('.card[data-id]').forEach(el => {
    const id = el.dataset.id, art = el.querySelector('.art') || el, c = by[id] || 0, P = PUB.list[id];
    let b = el.querySelector('.livepill');
    if (!c) { if (b) b.remove(); }
    else {
      if (!b) { b = document.createElement('span'); b.className = 'livepill'; b.setAttribute('translate', 'no'); art.append(b); }
      const t = auT('{n} playing').replace('{n}', c); if (b.textContent !== t) b.textContent = t;
    }
    let q = el.querySelector('.pubpill');
    if (!P || !P.length) { if (q) q.remove(); return; }
    if (!q) { q = document.createElement('span'); q.className = 'pubpill'; q.setAttribute('role', 'button'); q.tabIndex = 0; art.append(q); }
    const p = P[0], t = P.length > 1 ? auT('{n} public parties').replace('{n}', P.length) : auT('Public party · {n}/{m}').replace('{n}', p.n).replace('{m}', p.m), h = `<i></i>${esc(t)}<b>${esc(auT('Join'))}</b>`;
    if (q.dataset.h !== h) { q.dataset.h = h; q.innerHTML = h; q.title = auT('Join {u}’s public party').replace('{u}', p.h || p.c); q.dataset.c = p.c; }
  });
}
function pubStrip() {
  const sec = $('#pubs'), box = $('#pubsl');
  if (!sec) return;
  const all = [];
  for (const id in PUB.list) if (byId.has(id)) PUB.list[id].forEach(p => all.push([id, p]));
  all.sort((a, b) => a[1].b - b[1].b || b[1].n - a[1].n);
  sec.hidden = !all.length;
  const h = all.slice(0, 8).map(([id, p]) => { const g = byId.get(id); return `<a class="pubc" href="${href(id, p.c)}" data-pid="${esc(id)}"><span class="pubc-i" style="background:${esc(tint(g))}">${img(g) || esc(g.title.charAt(0))}</span><span class="pubc-t"><b>${esc(g.title)}</b><small>${esc(p.h || p.c)} · ${p.n}/${p.m}${p.b ? ' · ' + esc(auT('In game')) : ''}</small></span><i>${esc(auT('Join'))}</i></a>`; }).join('');
  if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
  document.querySelectorAll('#slist .srow').forEach(r => r.classList.toggle('haspub', !!(PUB.list[r.dataset.id] || []).length));
}
function pubJoin(q) {
  const el = q.closest('[data-id]'), id = el && el.dataset.id, c = q.dataset.c;
  if (!id || !c) return;
  go(href(id, c), false);
}
document.addEventListener('click', e => { const q = e.target.closest && e.target.closest('.pubpill'); if (!q) return; e.preventDefault(); e.stopPropagation(); pubJoin(q); }, true);
document.addEventListener('keydown', e => { const q = e.target.closest && e.target.closest('.pubpill'); if (!q || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); e.stopPropagation(); pubJoin(q); }, true);
(() => {
  if (window.MutationObserver) {
    PUB.mo = new MutationObserver(() => { if (PUB.q) return; PUB.q = requestAnimationFrame(() => { PUB.q = 0; cardPills(); }); });
    ['grid', 'rail', 'favrail', 'gotd', 'shelves', 'more'].forEach(id => { const n = document.getElementById(id); if (n) PUB.mo.observe(n, { childList: true }); });
    const sl = document.getElementById('slist'); if (sl) new MutationObserver(() => document.querySelectorAll('#slist .srow').forEach(r => r.classList.toggle('haspub', !!(PUB.list[r.dataset.id] || []).length))).observe(sl, { childList: true });
  }
  const st = () => setTimeout(pubStart, 2500);
  if (document.readyState === 'complete') st(); else addEventListener('load', st, { once: true });
})();
