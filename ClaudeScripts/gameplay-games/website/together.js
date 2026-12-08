const TG = { me: null, hi: null, calls: [], ch: new Map(), want: new Set(), wantT: 0, run: null, play: null, bd: null, bdG: '', bdAll: '', bdAt: 0, bdBusy: false, done: new Set(), recSent: null, nudge: false, pick: null, pt: 0 };
const TG_ICO = {
  cup: '<svg viewBox="0 0 24 24"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7z"/></svg>',
  ask: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M18 6v6M15 9h6"/></svg>'
};
const tgT = (s, o) => { let v = auT(s); if (o) Object.keys(o).forEach(k => { v = v.split('{' + k + '}').join(String(o[k])); }); return v; };
const tgOn = k => { try { return typeof gpOn === 'function' ? gpOn(k) !== false : true; } catch (e) { return true; } };
const tgGame = id => byId.get(id) || null;
const tgFmt = (id, v) => { const g = tgGame(id); try { return g ? fmt(g, v) : String(v); } catch (e) { return String(v); } };
const tgName = r => r.me || (SB.user && r.id === SB.user.id) ? auT('You') : r.n || r.u || '?';
const tgOff = e => /feature_off/.test(String(e && e.message || ''));
const tgErr = (e, what) => tgOff(e) ? auT('This is turned off right now.') : sbLimit(e) ? sbLimitText(e, what || 'too many invites') : auT('Could not send. Check your connection and try again.');
const tgLeft = t => { const m = Math.max(0, Math.ceil((Date.parse(t) - Date.now()) / 60000)); return m <= 1 ? auT('1 min left') : tgT('{n} min left', { n: m }); };
function tgCurGame() { return view === 'game' ? ((cur && cur.g) || pend || null) : null; }

async function tgHello() {
  if (!SB.user) return;
  try {
    const r = await adRpc('tg_hello');
    TG.hi = r;
    if (r && !r.set && S.prefs.p_inv === 'Nobody') { adRpc('tg_pref_set', { p_invites: 'nobody' }).catch(() => {}); return; }
    if (r) {
      S.prefs.p_rec = r.records !== false; TG.recSent = S.prefs.p_rec;
      if (r.set) S.prefs.p_inv = r.invites === 'nobody' ? 'Nobody' : 'Friends';
      try { syncSwitches(); } catch (e) {}
    }
  } catch (e) {}
}
function tgPrivRow() {
  const pane = document.querySelector('[data-pane="privacy"] .scard');
  if (!pane || $('#tgRecRow')) return;
  pane.insertAdjacentHTML('beforeend', `<div class="srw" id="tgRecRow" data-gpf="friendsboard"><div><b>${esc(auT('Show my records to friends'))}</b><small>${esc(auT('Friends see your best score in each game on the game page. Turn this off to hide it from them.'))}</small></div><button class="sw" type="button" role="switch" data-sw="p_rec" aria-label="${esc(auT('Show my records to friends'))}"></button></div>`);
  if (S.prefs.p_rec === undefined) S.prefs.p_rec = true;
  try { syncSwitches(); } catch (e) {}
}
function tgRecPush() {
  if (!SB.user) return;
  const v = S.prefs.p_rec !== false;
  if (v === TG.recSent) return;
  TG.recSent = v;
  adRpc('tg_pref_set', { p_records: v }).then(() => { TG.bdAt = 0; tgBoard(true); }).catch(() => { TG.recSent = null; toast(auT('Could not save. Check your connection and try again.')); });
}

function tgBoxHtml(g) {
  const sig = !!SB.user, ol = soCan(g.id), A = [];
  if (sig) {
    A.push(`<button class="btn2" type="button" data-tg="send" data-gpf="sendgame">${TG_ICO.send}<span>${esc(auT('Send to a friend'))}</span></button>`);
    if (ol) A.push(`<button class="btn2" type="button" data-tg="ask" data-gpf="playcall">${TG_ICO.ask}<span>${esc(auT('Ask friends to play'))}</span></button>`);
    const sc = tgScore(g);
    if (sc != null) A.push(`<button class="btn2" type="button" data-tg="chal" data-gpf="challenge">${TG_ICO.cup}<span>${esc(auT('Challenge a friend'))}</span></button>`);
  }
  return `<div class="tg-box" data-tgbox="${esc(g.id)}"><div class="tg-bd" data-gpf="friendsboard">${tgBoardHtml(g)}</div>${A.length ? `<div class="tg-act">${A.join('')}</div>` : ''}</div>`;
}
function tgRows(g) {
  const d = TG.bd && TG.bdG === g.id ? TG.bd : null;
  if (!d) return null;
  const me = SB.user ? SB.user.id : '', L = (d.rows || []).filter(r => r.me || !blHas(r.id)).map(r => Object.assign({}, r));
  const lo = g.better === 'low', mine = S.best[g.id];
  let m = L.find(r => r.me);
  if (mine != null) { if (!m) L.push(m = { id: me, me: true, n: '', b: mine, at: null }); else if (lo ? mine < m.b : mine > m.b) m.b = mine; }
  L.sort((a, b) => lo ? a.b - b.b : b.b - a.b);
  L.forEach((r, i) => { r.rk = i > 0 && r.b === L[i - 1].b ? L[i - 1].rk : i + 1; });
  return { L, scored: !!d.scored || L.length > 0 };
}
function tgBoardHtml(g) {
  if (!SB.user || !tgOn('friendsboard')) return '';
  const R = tgRows(g);
  if (!R) return `<div class="tg-h"><h4>${esc(auT('Friends'))}</h4></div><i class="sk sk-blk2" aria-hidden="true"></i>`;
  const { L } = R, me = L.find(r => r.me), fr = L.filter(r => !r.me).length;
  if (!fr) return R.scored ? `<div class="tg-h"><h4>${esc(auT('Friends'))}</h4></div><div class="nofr">${esc(auT('None of your friends has a record in this game yet.'))}</div>` : '';
  const rank = me ? `<span class="tg-rk">${esc(tgT('Your rank: {r} of {n}', { r: me.rk, n: L.length }))}</span>` : '';
  const all = TG.bdAll === g.id, cap = matchMedia('(max-width:760px)').matches ? 3 : 5, cut = L.length > cap + 1;
  const S = cut && !all ? (me && L.indexOf(me) >= cap ? L.slice(0, cap - 1).concat(me) : L.slice(0, cap)) : L;
  const more = cut ? `<tr class="tg-mo"><td colspan="4"><button type="button" data-tg="all" aria-expanded="${all}">${esc(all ? auT('Show less') : auT('Show all {n}').replace('{n}', L.length))}</button></td></tr>` : '';
  return `<div class="tg-h"><h4>${esc(auT('Friends'))}</h4>${rank}</div><div class="tw"><table class="rec tg-rec"><thead><tr><th>#</th><th>${esc(auT('Player'))}</th><th>${esc(auT('Best'))}</th><th>${esc(auT('When'))}</th></tr></thead><tbody>${S.map(r => `<tr${r.me ? ' class="tg-me"' : ''}><td>${r.rk}</td><td><span class="tg-who"><span class="pic" style="--h:${soHue(r.id)}" aria-hidden="true">${r.me ? soInit(soMyName()) : soInitU(r.id, tgName(r))}</span><span translate="no">${esc(tgName(r))}</span></span></td><td translate="no">${esc(tgFmt(g.id, r.b))}</td><td>${r.at ? esc(ago(r.at)) : '—'}</td></tr>`).join('')}${more}</tbody></table></div>`;
}
async function tgBoard(force) {
  const g = tgCurGame();
  if (!g || !SB.user || !tgOn('friendsboard') || TG.bdBusy) return;
  if (!force && TG.bdG === g.id && Date.now() - TG.bdAt < 60000) return;
  TG.bdBusy = true;
  try { const r = await adRpc('friends_bests', { p_game: g.id }); TG.bd = r || { rows: [] }; TG.bdG = g.id; TG.bdAt = Date.now(); }
  catch (e) { if (tgOff(e)) { TG.bd = { rows: [] }; TG.bdG = g.id; TG.bdAt = Date.now(); } }
  TG.bdBusy = false;
  tgPaint();
}
function tgPaint() {
  const box = $('#ginfo'), g = tgCurGame();
  if (!box || !g) return;
  let el = box.querySelector('.tg-box');
  const h = tgBoxHtml(g);
  if (el && el.dataset.tgbox === g.id && el._h === h) return;
  if (!el) { box.insertAdjacentHTML('beforeend', h); el = box.querySelector('.tg-box'); }
  else { const t = document.createElement('div'); t.innerHTML = h; const n = t.firstElementChild; el.replaceWith(n); el = n; }
  el._h = h;
  tgBar();
}
function tgScore(g) {
  if (TG.run && TG.run.g === g.id) return TG.run.v;
  return S.best[g.id] != null && S.best[g.id] > 0 ? S.best[g.id] : null;
}
function tgBar() {
  const g = tgCurGame(), side = document.querySelector('#gamebox .play-side');
  if (!side) return;
  let b = $('#tgCh');
  if (!b) { const fav = $('#pFav'); side.insertBefore(Object.assign(document.createElement('button'), { className: 'icon', id: 'tgCh', type: 'button', hidden: true, innerHTML: TG_ICO.cup }), fav || side.firstChild); b = $('#tgCh'); b.dataset.tg = 'chal'; b.dataset.gpf = 'challenge'; }
  const on = !!(g && SB.user && tgOn('challenge') && TG.run && TG.run.g === g.id);
  b.hidden = !on;
  if (on) { const t = tgT('Challenge a friend to beat {s}', { s: tgFmt(g.id, TG.run.v) }); b.title = t; b.setAttribute('aria-label', t); }
}
function tgRun(g, v) {
  if (!g || typeof v !== 'number' || !isFinite(v) || !(v > 0)) return;
  TG.run = { g: g.id, v, lo: g.better === 'low', t: Date.now() };
  tgBar(); tgPaint();
  const P = TG.play;
  if (P && P.g === g.id && SB.user && tgOn('challenge') && Date.now() - P.t < 6 * 3600e3) {
    adRpc('challenge_result', { p_id: P.c, p_score: v }).then(r => {
      if (!r) return;
      TG.ch.set(r.id, r); tgPatch(r.id);
      const m = r.mine || {};
      if (r.max) { toast(auT('You used your 3 tries. Your best counts.')); TG.play = null; tgPlaySave(); return; }
      toast(tgT('Challenge: {s} saved (try {n} of 3)', { s: tgFmt(g.id, v), n: m.t || 1 }));
      if ((m.t || 0) >= 3) { TG.play = null; tgPlaySave(); }
    }).catch(e => { if (/challenge_over/.test(String(e && e.message))) { toast(auT('This challenge has ended.')); TG.play = null; tgPlaySave(); } });
  }
}
function tgPlaySave() { try { if (TG.play) sessionStorage.setItem('gameplay:tgplay', JSON.stringify(TG.play)); else sessionStorage.removeItem('gameplay:tgplay'); } catch (e) {} }

function tgModal() {
  let m = $('#tgmodal');
  if (m) return m;
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="tgmodal" hidden role="dialog" aria-modal="true" aria-labelledby="tgmt"><div class="mc sm"><div class="mh"><h3 id="tgmt"></h3><button class="x" type="button" data-close aria-label="${esc(auT('Close'))}">${SO_ICO.x}</button></div><div class="mb"><p class="mtext" id="tgms"></p><div class="fld"><input id="tgmq" type="search" autocomplete="off" spellcheck="false" placeholder="${esc(auT('Search friends and groups'))}" aria-label="${esc(auT('Search friends and groups'))}"></div><div class="flist tg-pl" id="tgml" role="list"></div></div></div></div>`);
  m = $('#tgmodal');
  MENUS.mtg = ['#tgmodal'];
  $('#tgmq').addEventListener('input', tgPickDraw);
  m.addEventListener('click', e => { const b = e.target.closest('[data-tgto]'); if (b) { e.stopPropagation(); tgPickSend(b); } });
  return m;
}
async function tgPick(mode) {
  const g = tgCurGame();
  if (!g) return;
  if (!SB.user) { if (typeof auOpen === 'function') auOpen('in'); return; }
  const s = mode === 'chal' ? tgScore(g) : null;
  if (mode === 'chal' && s == null) return;
  TG.pick = { mode, g: g.id, s, lo: g.better === 'low' };
  tgModal();
  $('#tgmt').textContent = mode === 'chal' ? auT('Challenge a friend') : tgT('Send {g} to a friend', { g: g.title });
  $('#tgms').textContent = mode === 'chal' ? tgT('Beat {s} in {g}', { s: tgFmt(g.id, s), g: g.title }) : auT('They get a card in the chat with a Play button.');
  $('#tgmq').value = '';
  if (openK !== 'mtg') setOpen('mtg');
  tgPickDraw();
  if (!FR.list) { try { await frLoad(); } catch (e) {} tgPickDraw(); }
}
function tgPickDraw() {
  const box = $('#tgml'), P = TG.pick;
  if (!box || !P) return;
  const q = ($('#tgmq').value || '').trim().toLowerCase();
  const F = (FR.list || []).filter(f => !blHas(f.friend_id)).map(f => ({ k: 'dm', id: f.friend_id, n: f.display_name || f.username || '?', u: f.username || '' }));
  const G = (DM.inbox || []).filter(c => c.k === 'group').map(c => ({ k: 'group', id: c.id, n: cvTitle(c), u: '' }));
  const L = F.concat(G).filter(x => !q || x.n.toLowerCase().includes(q) || x.u.toLowerCase().includes(q));
  const lab = esc(auT(P.mode === 'chal' ? 'Challenge' : 'Send'));
  box.innerHTML = L.length ? L.slice(0, 80).map(x => `<div class="frow" role="listitem"><span class="pic" style="--h:${soHue(x.id)}">${x.k === 'group' ? SO_ICO.grp : esc(gpIni(x.n))}</span><div class="fr-n"><b translate="no">${esc(x.n)}</b>${x.u ? `<span translate="no">@${esc(x.u)}</span>` : `<span>${esc(auT('Group chat'))}</span>`}</div><div class="fr-a"><button class="btn2 pri" type="button" data-tgto="${esc(x.k + ':' + x.id)}" aria-label="${lab} · ${esc(x.n)}">${lab}</button></div></div>`).join('') : `<div class="nofr">${esc(auT(FR.list ? 'No friends yet.' : 'Loading…'))}</div>`;
}
async function tgPickSend(b) {
  const P = TG.pick;
  if (!P || b.disabled) return;
  const [k, id] = b.dataset.tgto.split(':'), meta = { g: P.g };
  if (P.mode === 'chal') { meta.s = P.s; meta.lo = !!P.lo; }
  b.disabled = true;
  try {
    await adRpc('chat_send', { p_kind: k, p_id: id, p_type: 'game', p_body: null, p_meta: meta, p_reply: null });
    const nm = k === 'group' ? cvTitle({ k: 'group', id }) : soName(id);
    if (openK === 'mtg') closeAll();
    toast(tgT(P.mode === 'chal' ? 'Challenge sent to {u}' : 'Sent to {u}', { u: nm }));
    try { dmPoll(); } catch (e) {}
  } catch (e) { b.disabled = false; toast(tgErr(e, 'too many messages')); }
}

function tgCard(m, grp, nm, on) {
  const d = m.meta || {}, g = tgGame(d.g), title = g ? g.title : d.g || '', me = m.mine;
  const cov = g && thumbsOn() ? `<span class="tg-cov" aria-hidden="true">${img(g)}</span>` : SO_ICO.pad;
  if (!d.c) {
    const t = grp ? me ? auT('You sent the group a game') : tgT('{u} sent the group a game', { u: nm }) : me ? tgT('You sent {u} a game', { u: on }) : tgT('{u} sent you a game', { u: on });
    return `<div class="ch-card tg-card">${cov}<div><b>${esc(t)}</b><span translate="no">${esc(title)}</span></div>${g ? `<button class="btn2 pri" type="button" data-tg="open" data-g="${esc(d.g)}">${esc(auT('Play'))}</button>` : ''}</div>`;
  }
  return `<div class="ch-card tg-card tg-chal" data-tgc="${esc(d.c)}" data-tgm="${me ? 1 : 0}" data-tgk="${grp ? 1 : 0}" data-tgn="${esc(grp ? nm : on)}">${tgChInner(d, me, grp, grp ? nm : on)}</div>`;
}
function tgChInner(d, me, grp, who) {
  const g = tgGame(d.g), title = g ? g.title : d.g || '', st = TG.ch.get(d.c), s = tgFmt(d.g, d.s);
  const cov = g && thumbsOn() ? `<span class="tg-cov" aria-hidden="true">${img(g)}</span>` : TG_ICO.cup;
  const t = me ? grp ? auT('You challenged the group') : tgT('You challenged {u}', { u: who }) : grp ? tgT('{u} challenged the group', { u: who }) : tgT('{u} challenged you', { u: who });
  let res = '', btn = '';
  if (st) {
    const R = (st.res || []).filter(r => !blHas(r.id));
    res = R.length ? R.slice(0, 8).map(r => { const w = d.lo ? r.b < d.s : r.b > d.s, tie = r.b === d.s; return `<span class="tg-res${w ? ' w' : ''}"><span translate="no">${esc(tgName(r))}</span>: <span translate="no">${esc(tgFmt(d.g, r.b))}</span> · ${esc(auT(tie ? 'tied' : w ? 'won' : 'lost'))}</span>`; }).join('') : `<span>${esc(auT('No results yet'))}</span>`;
    const days = Math.ceil((Date.parse(st.ends) - Date.now()) / 864e5), left = 3 - ((st.mine && st.mine.t) || 0);
    res += `<span>${esc(st.over || days <= 0 ? auT('Ended') : days === 1 ? auT('Ends today') : tgT('Ends in {n} days', { n: days }))}</span>`;
    if (!me && !st.over && g) btn = left > 0 ? `<button class="btn2 pri" type="button" data-tg="chplay" data-g="${esc(d.g)}" data-c="${esc(d.c)}" title="${esc(left === 1 ? auT('1 try left') : tgT('{n} tries left', { n: left }))}">${esc(auT('Play'))}</button>` : `<span class="ch-ist">${esc(auT('No tries left'))}</span>`;
  } else if (!me && g) btn = `<button class="btn2 pri" type="button" data-tg="chplay" data-g="${esc(d.g)}" data-c="${esc(d.c)}">${esc(auT('Play'))}</button>`;
  return `${cov}<div><b>${esc(t)}</b><span>${esc(tgT('Beat {s} in {g}', { s, g: title }))}</span>${res}</div>${btn}`;
}
function tgPatch(id) {
  document.querySelectorAll('[data-tgc]').forEach(el => {
    if (id && el.dataset.tgc !== id) return;
    const r = el.closest('[data-mid]'), m = r && DM.msgs ? DM.msgs.find(x => String(x.id) === r.dataset.mid) : null, d = m && m.meta;
    if (!d) return;
    const h = tgChInner(d, el.dataset.tgm === '1', el.dataset.tgk === '1', el.dataset.tgn || '');
    if (el.innerHTML !== h) el.innerHTML = h;
  });
}
let tgChT = 0;
function tgChLoad() {
  clearTimeout(tgChT);
  tgChT = setTimeout(async () => {
    const ids = [...new Set([...document.querySelectorAll('[data-tgc]')].map(el => el.dataset.tgc))].filter(id => !TG.ch.has(id) || Date.now() - (TG.ch.get(id)._at || 0) > 60000).slice(0, 50);
    if (!ids.length || !SB.user) return;
    try { const r = await adRpc('challenge_get', { p_ids: ids }); (r || []).forEach(x => { x._at = Date.now(); TG.ch.set(x.id, x); }); ids.forEach(id => { if (!TG.ch.has(id)) TG.ch.set(id, { _at: Date.now(), res: [], over: true, ends: new Date().toISOString() }); }); tgPatch(); } catch (e) {}
  }, 120);
}
async function tgChOne(id) {
  try { const r = await adRpc('challenge_get', { p_ids: [id] }); const x = r && r[0]; if (!x) return null; const old = TG.ch.get(id); x._at = Date.now(); TG.ch.set(id, x); tgPatch(id); return { x, old }; } catch (e) { return null; }
}
const tgPreview = (k, m) => k === 'game' ? tgT(m && m.c ? 'Challenge · {g}' : 'Game · {g}', { g: soGameName(m && m.g) }) : null;

async function tgCalls() {
  if (!SB.user || !tgOn('playcall')) { TG.calls = []; tgFrDraw(); return; }
  try { const r = await adRpc('play_call_list'); TG.calls = Array.isArray(r) ? r : []; } catch (e) { return; }
  const me = SB.user.id;
  TG.calls.forEach(c => {
    if (c.mine) { (c.who || []).forEach(w => { const k = c.id + ':' + w.id; if (!TG.done.has(k)) { TG.done.add(k); tgHostFor(c, w); } }); return; }
    if (blHas(c.from) || S.prefs.p_inv === 'Nobody') return;
    if (!NT.list.some(n => n.a && n.a.type === 'tg' && n.a.id === c.id)) tgQuiet(c);
  });
  tgFrDraw();
}
function tgQuiet(c) {
  const now = Date.now();
  NT.list.unshift({ k: 'game', from: c.from, t: tgT('{u} wants to play {g}', { u: c.n || c.u, g: soGameName(c.g) }), b: auT('Tap “I’m in” to play together.'), a: { type: 'tg', id: c.id, game: c.g, uid: c.from, lab: "I'm in" }, id: now.toString(36) + Math.random().toString(36).slice(2, 6), at: now, r: false, c: 1, key: 'tg|' + c.id });
  NT.list = NT.list.slice(0, 60);
  ntSave(); ntBadge();
  if (openK === 'notifs') ntDraw();
}
async function tgAct(a) {
  if (!a || !a.id) return;
  const c = TG.calls.find(x => x.id === a.id);
  if (!c && a.game) { await tgCalls(); }
  tgJoin(a.id, a.uid);
}
async function tgJoin(id, uid) {
  try {
    const r = await adRpc('play_call_join', { p_id: id });
    TG.want.add(r.from); SO.want = { id: r.from, t: Date.now() };
    toast(tgT('Waiting for {u} to start the party…', { u: soName(r.from) }));
    tgCalls();
  } catch (e) {
    const m = String(e && e.message || '');
    toast(/call_full/.test(m) ? auT('Someone else was quicker. The party is full.') : /call_over|no_call/.test(m) ? auT('This request to play has ended.') : tgErr(e));
    tgCalls();
  }
}
function tgHostFor(c, w) {
  if (blHas(w.id)) return;
  toast(tgT('{u} is in! Starting the party…', { u: w.n || w.u }));
  try { const p = soParty(); if (p && p.game === c.g) soInvite(w.id, c.g); else soHost(c.g, w.id); } catch (e) {}
}
async function tgAsk() {
  const g = tgCurGame();
  if (!g || !SB.user) return;
  const n = Math.max(2, onlineMax(g.info.pl) || 2);
  try {
    const r = await adRpc('play_call_open', { p_game: g.id, p_seats: n });
    toast(r && r.on ? (r.on === 1 ? tgT('Asked your friends to play {g}. 1 friend is online.', { g: g.title }) : tgT('Asked your friends to play {g}. {n} friends are online.', { g: g.title, n: r.on })) : tgT('Asked your friends to play {g}. Friends who come online in the next 15 minutes see it too.', { g: g.title }));
    tgCalls();
  } catch (e) { toast(sbLimit(e) && e.details === 'playcall' ? tgT('You can ask friends to play 5 times an hour. Try again in {t}.', { t: soSecs(sbWait(e) || 60) }) : tgErr(e)); }
}
async function tgClose(id) {
  try { await adRpc('play_call_close', { p_id: id }); } catch (e) {}
  tgCalls();
}
function tgFrDraw() {
  const req = $('#g-req');
  if (!req) return;
  let gp = $('#g-pc');
  if (!gp) { req.insertAdjacentHTML('beforebegin', `<div class="grp" id="g-pc" hidden data-gpf="playcall"><button class="sech" type="button" aria-expanded="true"><svg class="chev2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg><span>${esc(auT('Who wants to play?'))}</span><i id="pc-n">0</i></button><div class="flist" id="pc-l" role="list"></div></div>`); gp = $('#g-pc'); gp.querySelector('.sech').addEventListener('click', e => { e.stopPropagation(); const c = gp.classList.toggle('collapsed'); e.currentTarget.setAttribute('aria-expanded', String(!c)); }); }
  const L = (TG.calls || []).filter(c => c.mine || (!blHas(c.from) && S.prefs.p_inv !== 'Nobody'));
  gp.hidden = !L.length || !!(FR.q && FR.q.length);
  $('#pc-n').textContent = L.length;
  const h = L.map(c => {
    const nm = c.n || c.u || '?', gn = soGameName(c.g);
    const t = c.mine ? tgT('You asked friends to play {g}', { g: gn }) : tgT('{u} wants to play {g}', { u: nm, g: gn });
    const sub = c.mine ? ((c.who || []).length ? (c.who || []).map(w => w.n || w.u).join(', ') + ' · ' + tgLeft(c.ends) : tgLeft(c.ends)) : c.in ? auT('You are in. Waiting for the party…') : tgLeft(c.ends);
    const b = c.mine ? `<button class="btn2" type="button" data-tg="pcx" data-id="${esc(c.id)}">${esc(auT('Cancel'))}</button>` : c.in ? '' : `<button class="btn2 pri" type="button" data-tg="pcin" data-id="${esc(c.id)}">${esc(auT("I'm in"))}</button>`;
    return `<div class="frow" role="listitem"><span class="pic" style="--h:${soHue(c.from)}">${esc(gpIni(c.mine ? soMyName() : nm))}</span><div class="fr-n"><b>${esc(t)}</b><span>${esc(sub)}</span></div><div class="fr-a">${b}</div></div>`;
  }).join('');
  const box = $('#pc-l');
  if (box.innerHTML !== h) box.innerHTML = h;
}

function tgNudge(p) {
  if (!p || !SB.user) return;
  if (p.k === 'pc' || p.k === 'pj') { tgCalls(); return; }
  if (p.k === 'ch' && typeof p.i === 'string') {
    tgChOne(p.i).then(r => {
      if (!r || !r.x || r.x.from !== SB.user.id) return;
      const x = r.x, was = new Map(((r.old && r.old.res) || []).map(z => [z.id, z.b]));
      x.res.filter(z => z.id !== SB.user.id && was.get(z.id) !== z.b && !blHas(z.id)).forEach(z => {
        const row = cvRow(x.k === 'group' ? 'group' : 'dm', x.k === 'group' ? x.cv : z.id);
        if (row && cvMuted(row)) return;
        const w = x.lo ? z.b < x.s : z.b > x.s;
        ntPush({ k: 'game', from: z.id, t: tgT('{u} played your challenge in {g}', { u: z.n || z.u, g: soGameName(x.g) }), b: tgT(w ? '{u}: {s} · won' : z.b === x.s ? '{u}: {s} · tied' : '{u}: {s} · lost', { u: z.n || z.u, s: tgFmt(x.g, z.b) }), a: { type: 'game', game: x.g } });
      });
    });
  }
}
function tgClick(e) {
  const b = e.target.closest && e.target.closest('[data-tg]');
  if (!b) return;
  const k = b.dataset.tg;
  e.preventDefault(); e.stopPropagation();
  if (k === 'send' || k === 'chal') tgPick(k);
  else if (k === 'ask') tgAsk();
  else if (k === 'all') { const g = tgCurGame(); if (!g) return; TG.bdAll = TG.bdAll === g.id ? '' : g.id; tgPaint(); const n = $('#ginfo [data-tg="all"]'); if (n) n.focus(); }
  else if (k === 'open') { const g = b.dataset.g; if (tgGame(g)) { try { dmClose(); } catch (x) {} closeAll(); go(href(g), false); } }
  else if (k === 'chplay') { const g = b.dataset.g; if (!tgGame(g)) return; TG.play = { c: b.dataset.c, g, t: Date.now() }; tgPlaySave(); try { dmClose(); } catch (x) {} closeAll(); go(href(g), false); toast(auT('Challenge on: your next 3 results count. Your best one is kept.')); }
  else if (k === 'pcin') { b.disabled = true; tgJoin(b.dataset.id); }
  else if (k === 'pcx') { b.disabled = true; tgClose(b.dataset.id); }
}
function tgWatch() {
  const u = SB.user ? SB.user.id : null;
  if (u !== TG.me) {
    TG.me = u; TG.hi = null; TG.calls = []; TG.ch.clear(); TG.done.clear(); TG.bd = null; TG.bdG = ''; TG.bdAll = ''; TG.recSent = null;
    if (u) { tgHello(); tgCalls(); }
    tgFrDraw();
  }
  if (!TG.nudge && window.Ameplay && Ameplay.chat && Ameplay.chat.onNudge) { TG.nudge = true; Ameplay.chat.onNudge('tg', tgNudge); }
  tgPrivRow();
  const g = tgCurGame();
  if (g) { tgPaint(); tgBoard(false); } else if (TG.run && view !== 'game') TG.run = null;
  if (u && Date.now() - TG.pt > 90000) { TG.pt = Date.now(); tgCalls(); }
  if (document.querySelector('[data-tgc]')) tgChLoad();
}
function tgBoot() {
  try { const p = JSON.parse(sessionStorage.getItem('gameplay:tgplay') || 'null'); if (p && p.c && p.g && Date.now() - p.t < 6 * 3600e3) TG.play = p; } catch (e) {}
  document.addEventListener('click', tgClick, true);
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#tgRecRow')) setTimeout(tgRecPush, 0); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('#tgRecRow')) setTimeout(tgRecPush, 0); });
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-sel="p_inv"]'); if (s && SB.user) adRpc('tg_pref_set', { p_invites: s.value === 'Nobody' ? 'nobody' : 'friends' }).then(() => tgCalls()).catch(() => toast(auT('Could not save. Check your connection and try again.'))); });
  const gi = $('#ginfo');
  if (gi) new MutationObserver(() => { if (!gi.querySelector('.tg-box')) tgPaint(); }).observe(gi, { childList: true });
  const ch = $('#chat');
  if (ch) new MutationObserver(() => { if (ch.querySelector('[data-tgc]')) tgChLoad(); if (typeof lzScan === 'function' && ch.querySelector('.tg-cov img[data-cv]:not(.rq)')) lzScan(true); }).observe(ch, { childList: true, subtree: true });
  const fm = $('#fmodal');
  if (fm) new MutationObserver(() => { if (!fm.hidden) { tgFrDraw(); tgCalls(); } }).observe(fm, { attributes: true, attributeFilter: ['hidden'] });
  addEventListener('gp-features', () => { tgPaint(); tgFrDraw(); });
  setInterval(tgWatch, 1500);
  tgWatch();
}
tgBoot();
