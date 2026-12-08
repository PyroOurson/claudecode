const PF = { code: null, find: null, at: 0, busy: false, look: null, lookC: '', lookBusy: false, rst: 0, me: null, sc: null, scAt: 0, scBusy: false, bd: null, bdAt: 0, bdBusy: false, pend: {}, seq: 0, svT: 0, all: false, onp: false };
const pfOn = k => { try { return typeof gpOn === 'function' ? gpOn(k) !== false : true; } catch (e) { return true; } };
const pfPl = (n, one, other) => { let r = 'other'; try { const l = (window.gpI18n && gpI18n.lang) || 'en'; r = new Intl.PluralRules(l === 'pt' ? 'pt-PT' : l).select(+n || 0); } catch (e) {} return auT(r === 'one' ? one : other); };
const pfTried = () => Object.keys(S.plays || {}).filter(id => byId.has(id) && S.plays[id] > 0).length;
const pfNorm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const pfOk = c => /^[A-HJ-NP-Z2-9]{8}$/.test(c);
const pfFmt = c => c ? c.slice(0, 4) + '-' + c.slice(4) : '····-····';
const pfLink = c => location.origin + '/?add=' + c;
(() => {
  try {
    const u = new URL(location.href), c = pfNorm(u.searchParams.get('add'));
    if (!u.searchParams.has('add')) return;
    u.searchParams.delete('add');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    if (pfOk(c)) sessionStorage.setItem('gameplay:addcode', c);
  } catch (e) {}
})();
function pfQr(text) {
  const data = [...new TextEncoder().encode(text)], V = [[16, 1, 10], [28, 1, 16], [44, 1, 26], [32, 2, 18], [43, 2, 24], [27, 4, 16]];
  let v = 0;
  while (v < V.length && data.length + 2 > V[v][0] * V[v][1]) v++;
  if (v >= V.length) return null;
  const [dc, nb, ec] = V[v], D = dc * nb, N = 21 + 4 * v, bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
  put(4, 4); put(data.length, 8); data.forEach(b => put(b, 8)); put(0, Math.min(4, D * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const cw = [];
  for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0; cw.length < D; p ^= 1) cw.push(p ? 0x11 : 0xEC);
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
  const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  let g = [1];
  for (let i = 0; i < ec; i++) { const n = new Array(g.length + 1).fill(0); g.forEach((c, j) => { n[j] ^= c; n[j + 1] ^= mul(c, EXP[i]); }); g = n; }
  const rs = blk => { const r = blk.concat(new Array(ec).fill(0)); for (let i = 0; i < blk.length; i++) { const c = r[i]; if (c) g.forEach((x, j) => { r[i + j] ^= mul(x, c); }); } return r.slice(blk.length); };
  const B = [], E = [], out = [];
  for (let b = 0; b < nb; b++) { const blk = cw.slice(b * dc, (b + 1) * dc); B.push(blk); E.push(rs(blk)); }
  for (let i = 0; i < dc; i++) B.forEach(b => out.push(b[i]));
  for (let i = 0; i < ec; i++) E.forEach(e => out.push(e[i]));
  const M = Array.from({ length: N }, () => new Array(N).fill(0)), F = Array.from({ length: N }, () => new Array(N).fill(false));
  const sf = (x, y, d) => { M[y][x] = d ? 1 : 0; F[y][x] = true; };
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy; if (x >= 0 && y >= 0 && x < N && y < N) { const d = Math.max(Math.abs(dx), Math.abs(dy)); sf(x, y, d !== 2 && d !== 4); } } };
  finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
  for (let i = 8; i < N - 8; i++) { sf(6, i, i % 2 === 0); sf(i, 6, i % 2 === 0); }
  if (v) { const c = N - 7; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) sf(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
  for (let i = 0; i < 9; i++) { F[8][i] = true; F[i][8] = true; }
  for (let i = 0; i < 8; i++) { F[8][N - 1 - i] = true; F[N - 1 - i][8] = true; }
  sf(8, N - 8, 1);
  let k = 0;
  const total = out.length * 8;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < N; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? N - 1 - vert : vert;
      if (F[y][x]) continue;
      M[y][x] = k < total ? (out[k >>> 3] >>> (7 - (k & 7))) & 1 : 0; k++;
    }
  }
  const MASK = [(i, j) => (i + j) % 2 === 0, i => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0, (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0, (i, j) => (i * j) % 2 + (i * j) % 3 === 0, (i, j) => ((i * j) % 2 + (i * j) % 3) % 2 === 0, (i, j) => ((i + j) % 2 + (i * j) % 3) % 2 === 0];
  const fmt = m => { let r = m; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); return ((m << 10) | r) ^ 0x5412; };
  const draw = (A, m) => {
    const f = fmt(m), bit = i => (f >>> i) & 1, s = (x, y, d) => { A[y][x] = d; };
    for (let i = 0; i <= 5; i++) s(8, i, bit(i));
    s(8, 7, bit(6)); s(8, 8, bit(7)); s(7, 8, bit(8));
    for (let i = 9; i < 15; i++) s(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) s(N - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) s(8, N - 15 + i, bit(i));
    s(8, N - 8, 1);
  };
  const score = A => {
    let p = 0, dark = 0;
    const runs = L => { let c = 1; for (let i = 1; i <= L.length; i++) { if (i < L.length && L[i] === L[i - 1]) c++; else { if (c >= 5) p += c - 2; c = 1; } } const s = L.join(''); for (let i = 0; i + 11 <= s.length; i++) { const w = s.slice(i, i + 11); if (w === '10111010000' || w === '00001011101') p += 40; } };
    for (let i = 0; i < N; i++) { runs(A[i]); runs(A.map(r => r[i])); }
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const c = A[y][x]; if (c === A[y][x + 1] && c === A[y + 1][x] && c === A[y + 1][x + 1]) p += 3; }
    A.forEach(r => r.forEach(c => { dark += c; }));
    return p + (Math.ceil(Math.abs(dark * 20 - N * N * 10) / (N * N)) - 1) * 10;
  };
  let best = null, bs = Infinity;
  for (let m = 0; m < 8; m++) {
    const A = M.map((r, y) => r.map((c, x) => F[y][x] ? c : c ^ (MASK[m](y, x) ? 1 : 0)));
    draw(A, m);
    const s = score(A);
    if (s < bs) { bs = s; best = A; }
  }
  return best;
}
function pfQrSvg(text) {
  const A = pfQr(text);
  if (!A) return '';
  const N = A.length, q = 4;
  let d = '';
  A.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + q} ${y + q}h1v1h-1z`; }));
  return `<svg class="pf-qrs" viewBox="0 0 ${N + q * 2} ${N + q * 2}" role="img" aria-label="${esc(auT('QR code with your friend code'))}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
const PF_ICO = {
  code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/></svg>',
  qr: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>'
};
function pfGroupHtml() {
  return `<div class="grp pf-grp" id="g-code" data-gpf="friendcode" hidden><button class="sech" type="button" aria-expanded="true" aria-controls="pf-cl"><svg class="chev2" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg><span>${esc(auT('Friend code'))}</span></button>
<div class="flist" id="pf-cl"><div class="frow pf-mine"><span class="pic pf-ico">${PF_ICO.code}</span><div class="fr-n"><b class="pf-cv" translate="no" aria-live="polite">${pfFmt('')}</b><span>${esc(auT('Your code. Share it with people you know.'))}</span></div><div class="fr-a"><button class="btn2" type="button" data-pf="copy" disabled>${esc(auT(navigator.share && auCoarse() ? 'Share code' : 'Copy'))}</button><button class="btn2" type="button" data-pf="qr" aria-expanded="false" aria-controls="pf-qr" disabled>${PF_ICO.qr}<span>${esc(auT('QR code'))}</span></button></div></div>
<div class="pf-qr" id="pf-qr" hidden><div class="pf-qrb"></div><div class="pf-qrt"><b>${esc(auT('Scan to add me'))}</b><span>${esc(auT('A friend points their phone camera at this code. It opens gameplay with your code filled in.'))}</span><span>${esc(auT('Anyone with your code can send you a friend request. Shared it by mistake? Get a new code and the old one stops working.'))}</span><button class="btn2" type="button" data-pf="reset">${esc(auT('New code'))}</button></div></div>
<form class="pf-add" id="pf-add" novalidate><input id="pfcin" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" enterkeyhint="search" placeholder="${esc(auT('Enter a friend’s code'))}" aria-label="${esc(auT('Friend’s code'))}" aria-describedby="pf-res"><button class="btn2 pri" type="submit">${esc(auT('Find'))}</button></form>
<div class="pf-res" id="pf-res" role="status"></div></div></div>`;
}
function pfFrDraw(searching) {
  let g = $('#g-code');
  if (!g) {
    const ref = $('#g-req');
    if (!ref) return;
    ref.insertAdjacentHTML('beforebegin', pfGroupHtml());
    g = $('#g-code');
    g.querySelector('.sech').addEventListener('click', e => { e.stopPropagation(); const c = g.classList.toggle('collapsed'); e.currentTarget.setAttribute('aria-expanded', String(!c)); });
    g.addEventListener('click', pfClick);
    $('#pf-add').addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); pfLook(); });
    $('#pfcin').addEventListener('input', e => { e.stopPropagation(); const v = e.target.value, n = v.toUpperCase().replace(/[^A-Z0-9-]/g, ''); if (n !== v) e.target.value = n; if (PF.look && pfNorm(n) !== PF.lookC) { PF.look = null; pfResDraw(); } });
  }
  g.hidden = !!searching || !SB.user || !pfOn('friendcode');
  if (g.hidden) return;
  if (!PF.code && !PF.busy && Date.now() - PF.at > 10000) pfLoad();
  pfMineDraw();
  pfResDraw();
}
function pfMineDraw() {
  const g = $('#g-code');
  if (!g) return;
  const cv = g.querySelector('.pf-cv'), t = pfFmt(PF.code);
  if (cv.textContent !== t) cv.textContent = t;
  g.querySelectorAll('[data-pf="copy"], [data-pf="qr"]').forEach(b => { b.disabled = !PF.code; });
  const box = g.querySelector('.pf-qrb');
  if (PF.code && box.dataset.c !== PF.code) { box.dataset.c = PF.code; box.innerHTML = pfQrSvg(pfLink(PF.code)); }
}
function pfResDraw() {
  const r = $('#pf-res');
  if (!r) return;
  const p = PF.look;
  if (!p || typeof p !== 'object') { r.innerHTML = typeof p === 'string' ? `<div class="nofr">${esc(p)}</div>` : ''; return; }
  const [st0, rid] = ppState(p), st = p.state === 'self' ? 'self' : st0, un = p.username || '', dn = p.display_name || un || '?';
  const act = st === 'self' ? `<span class="fr-tag">${esc(auT('This is your code'))}</span>` : st === 'friend' ? `<span class="fr-tag">${esc(auT('Friends'))}</span>` : st === 'incoming' && rid ? `<button class="btn2 pri" type="button" data-fr="accept" data-id="${+rid}">${esc(auT('Accept'))}</button>` : st === 'outgoing' ? `<span class="fr-tag">${esc(auT('Requested'))}</span>` : `<button class="btn2 pri" type="button" data-pf="add">${esc(auT('Add friend'))}</button>`;
  r.innerHTML = `<div class="frow pp-row pf-hit" role="group" aria-label="${esc(dn)}"><span class="pic">${esc(gpIni(dn))}</span><div class="fr-n"><b translate="no"><span>${esc(dn)}</span></b><span translate="no">@${esc(un)}</span></div><div class="fr-a">${act}</div></div>`;
}
async function pfLoad(force) {
  if (!SB.user || PF.busy) return;
  PF.busy = true; PF.at = Date.now();
  try {
    const r = await adRpc('friend_code_get');
    if (!SB.user || !r) return;
    PF.code = r.code || null; PF.find = r.find_me !== false; PF.me = SB.user.id;
    pfFindSync();
    pfMineDraw();
  } catch (e) {
    if (sbMissing(e)) PF.at = Date.now() + 36e5;
  } finally { PF.busy = false; }
}
function pfFindSync() {
  if (PF.find == null) return;
  const v = PF.find ? 'Everyone' : 'Nobody';
  if (S.prefs.p_find !== v) { S.prefs.p_find = v; save(); }
  document.querySelectorAll('[data-sel="p_find"]').forEach(s => { s.value = v; });
  try { ddSync(); } catch (e) {}
}
async function pfLook(code) {
  const inp = $('#pfcin');
  const c = pfNorm(code != null ? code : inp ? inp.value : '');
  if (code != null && inp) inp.value = pfFmt(c);
  if (!c) { PF.look = auT('Type the 8 letters and numbers of your friend’s code.'); pfResDraw(); if (inp) inp.focus({ preventScroll: true }); return; }
  if (!pfOk(c)) { PF.look = auT('A friend code has 8 letters and numbers, like K7QM-4TZP.'); pfResDraw(); return; }
  if (PF.lookBusy) return;
  PF.lookBusy = true;
  const b = $('#pf-add button[type="submit"]');
  if (b) { b.disabled = true; b.classList.add('is-busy'); }
  try {
    const r = await adRpc('friend_by_code', { p_code: c });
    const p = Array.isArray(r) && r[0];
    PF.lookC = c;
    PF.look = p && typeof p.id === 'string' ? p : auT('No player has this code. Check it and try again.');
    track('friend', { act: 'code_look', r: p ? 'hit' : 'miss' });
  } catch (e) {
    PF.look = sbLimit(e) ? sbLimitText(e, 'too many friend code checks') : auT('Could not check the code. Check your connection and try again.');
  } finally {
    PF.lookBusy = false;
    if (b) { b.disabled = false; b.classList.remove('is-busy'); }
  }
  pfResDraw();
}
async function pfAdd(b) {
  const p = PF.look;
  if (!p || typeof p !== 'object' || !PF.lookC) return;
  b.disabled = true; b.classList.add('is-busy');
  try {
    const r = await adRpc('friend_code_add', { p_code: PF.lookC });
    const nm = p.display_name || p.username || '';
    toast(r === 'accepted' ? auT('You are now friends with {u}').replace('{u}', nm) : r === 'sent' ? auT('Friend request sent to {u}').replace('{u}', nm) : r === 'already_friends' ? auT('You are already friends') : r === 'cooldown' ? auT('This player declined your request recently. You can ask again in a few days.') : r === 'too_many_pending' ? auT('You have too many requests waiting. Cancel some first.') : r === 'self' ? auT('This is your code') : auT('No player has this code. Check it and try again.'));
    track('friend', { act: 'request', via: 'code', r: String(r || '') });
    if (r === 'sent' || r === 'accepted') rtSend(p.id, { t: 'fr' });
    await frLoad();
    ntBadge();
  } catch (e) {
    toast(sbLimit(e) ? sbLimitText(e, 'too many friend requests') : auT('Could not update. Check your connection and try again.'));
  }
  pfResDraw();
}
async function pfCopy(b) {
  if (!PF.code) return;
  const t = auT('Add me on gameplay with my friend code {c}').replace('{c}', pfFmt(PF.code));
  if (navigator.share && auCoarse()) { try { await navigator.share({ title: 'gameplay', text: t, url: pfLink(PF.code) }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  let ok = false;
  try { await navigator.clipboard.writeText(pfFmt(PF.code)); ok = true; } catch (e) { ok = adCopyFallback(pfFmt(PF.code)); }
  if (ok) { const l = b.dataset.l || (b.dataset.l = b.textContent); b.textContent = auT('Copied'); clearTimeout(b._ct); b._ct = setTimeout(() => { if (b.isConnected) b.textContent = l; }, 1500); toast(auT('Friend code copied')); }
}
async function pfReset(b) {
  if (!(PF.rst && Date.now() - PF.rst < 4000)) {
    PF.rst = Date.now(); b.textContent = auT('Click again to change it'); b.classList.add('dangerfill');
    setTimeout(() => { if (PF.rst && Date.now() - PF.rst >= 3900 && b.isConnected) { PF.rst = 0; b.textContent = auT('New code'); b.classList.remove('dangerfill'); } }, 4000);
    return;
  }
  PF.rst = 0; b.disabled = true; b.classList.add('is-busy');
  try {
    const r = await adRpc('friend_code_reset');
    if (r && r.code) { PF.code = r.code; pfMineDraw(); toast(auT('New friend code ready. The old one no longer works.')); track('friend', { act: 'code_reset' }); }
  } catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many new codes') : auT('Could not update. Check your connection and try again.')); }
  b.disabled = false; b.classList.remove('is-busy', 'dangerfill'); b.textContent = auT('New code');
}
function pfClick(e) {
  const b = e.target.closest('[data-pf]');
  if (!b) return;
  e.stopPropagation();
  const k = b.dataset.pf;
  if (k === 'copy') pfCopy(b);
  else if (k === 'qr') { const q = $('#pf-qr'), on = q.hidden; q.hidden = !on; b.setAttribute('aria-expanded', String(on)); }
  else if (k === 'reset') pfReset(b);
  else if (k === 'add') pfAdd(b);
}
function pfWatch() {
  const u = SB.user ? SB.user.id : null;
  if (u !== PF.me) { PF.me = u; PF.code = null; PF.find = null; PF.look = null; PF.at = 0; PF.sc = null; PF.scAt = 0; PF.bd = null; PF.bdAt = Date.now() - 114000; PF.pend = {}; PF.bdq = []; if (u) pfLoad(); pfOwnDraw(); }
  const row = $('#pfFindRow'), srow = $('#pfShowRow');
  if (row) row.hidden = !u || !pfOn('findme');
  if (srow) srow.hidden = !u || !pfOn('showcase');
  const fk = String(!!u && pfOn('showcase')) + pfOn('badges');
  if (fk !== PF.fk) { if (PF.fk) PF.scAt = 0; PF.fk = fk; pfOwnDraw(); }
  pfHook();
  if (u && pfOn('badges') && !cur && document.visibilityState === 'visible' && Date.now() - PF.bdAt > 12e4) pfBadges();
  pfBadgeToast();
  let c = null;
  try { c = sessionStorage.getItem('gameplay:addcode'); } catch (e) {}
  if (c && u && pfOn('friendcode') && !auLocked()) {
    try { sessionStorage.removeItem('gameplay:addcode'); } catch (e) {}
    if (openK !== 'friends') setOpen('friends');
    setTimeout(() => { const g = $('#g-code'); if (g) { g.classList.remove('collapsed'); pfLook(c); } }, 300);
  }
}
const PF_GEN = ['Action', 'Arcade', 'Board', 'Brain', 'Puzzle', 'Racing', 'Runner', 'Skill', 'Sports', 'Strategy'];
const PF_BI = {
  play: '<path d="M8 5v14l11-7z"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9s1-6.3 3.5-9z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  again: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 10.5 6 3h4l2 4 2-4h4l-2.5 7.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sand: '<path d="M6 3h12M6 21h12M7 3v2a5 5 0 0 0 5 5 5 5 0 0 1 5 5v6M17 3v2a5 5 0 0 1-5 5 5 5 0 0 0-5 5v6"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4v4h-4z"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  friend: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/>',
  friends: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M18 15a6 6 0 0 1 4 6"/>',
  party: '<path d="m4 20 5-14 9 9zM14 4v2M18 6l-1.5 1.5M20 10h-2M15 9l3-3"/>',
  crown: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  thumb: '<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.3 20H7"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.4.3.5.7.5 1.1v1h6v-1c0-.4.2-.8.5-1.1A6 6 0 0 0 12 3z"/>',
  cake: '<path d="M4 21h16v-8H4zM4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 3 1 4 0M12 13V9M12 6V5"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'
};
const PF_BADGES = [
  ['first_game', 'First game', 'Play your first game', 'tried', 1, 'play'],
  ['getting_started', 'Getting started', 'Play 3 games and a daily puzzle, and add a friend', 'welcome', 3, 'flag'],
  ['tried_10', 'Explorer', 'Try 10 different games', 'tried', 10, 'compass'],
  ['tried_25', 'Adventurer', 'Try 25 different games', 'tried', 25, 'map'],
  ['tried_50', 'Globetrotter', 'Try 50 different games', 'tried', 50, 'globe'],
  ['tried_100', 'Collector', 'Try 100 different games', 'tried', 100, 'grid'],
  ['plays_100', 'Keen player', 'Play 100 rounds', 'plays', 100, 'again'],
  ['plays_500', 'Veteran', 'Play 500 rounds', 'plays', 500, 'medal'],
  ['hours_10', '10 hours', 'Play for 10 hours in total', 'hours', 10, 'clock'],
  ['hours_50', '50 hours', 'Play for 50 hours in total', 'hours', 50, 'sand'],
  ['devoted', 'Devoted', 'Play one game for 2 hours in total', 'top_hours', 2, 'heart'],
  ['records_10', 'Record setter', 'Set a personal record in 10 games', 'records', 10, 'trophy'],
  ['records_50', 'Record breaker', 'Set a personal record in 50 games', 'records', 50, 'bolt'],
  ['first_friend', 'First friend', 'Make your first friend', 'friends', 1, 'friend'],
  ['friends_10', 'Friend group', 'Have 10 friends', 'friends', 10, 'friends'],
  ['first_party', 'Party time', 'Join or host a party', 'parties', 1, 'party'],
  ['host_10', 'Party host', 'Host 10 parties', 'hosted', 10, 'crown'],
  ['group_chat', 'Group chat', 'Be in a group chat', 'groups', 1, 'chat'],
  ['favs_5', 'Favourites', 'Add 5 games to your favourites', 'favs', 5, 'star'],
  ['critic_10', 'Critic', 'Vote on 10 games', 'votes', 10, 'thumb'],
  ['idea', 'Ideas', 'Send us an idea or a report', 'ideas', 1, 'bulb'],
  ['year_one', 'One year', 'Be on gameplay for a year', 'days', 365, 'cake'],
  ['class_2026', 'Class of 2026', 'Join gameplay in 2026', 'y2026', 1, 'cal']
];
const PF_BD = new Map(PF_BADGES.map(b => [b[0], b]));
const PF_CK = '<svg class="pf-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
const pfMedal = (id, on) => { const b = PF_BD.get(id); return `<span class="pf-md${on ? '' : ' off'}" aria-hidden="true"><svg viewBox="0 0 24 24">${PF_BI[b ? b[5] : 'star']}</svg></span>`; };
const pfMonth = t => { try { return new Date(t).toLocaleDateString(adLang(), { month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
const pfBName = id => auT(PF_BD.get(id)[1]);
function pfGenre() {
  const t = {};
  Object.keys(S.time || {}).forEach(id => { const g = byId.get(id), k = g && g.info && g.info.genres[0]; if (k && PF_GEN.includes(k)) t[k] = (t[k] || 0) + (+S.time[id] || 0); });
  let best = null;
  Object.keys(t).forEach(k => { if (t[k] >= 60 && (!best || t[k] > t[best])) best = k; });
  return best;
}
function pfShowHtml(r) {
  const pins = (r.pins || []).map(id => byId.get(id)).filter(Boolean), bd = pfOn('badges') ? (r.badges || []).filter(id => PF_BD.has(id)) : [];
  let h = `<div class="so-sh">${esc(auT('Profile showcase'))}</div><div class="pf-facts"><div><b>${numFmt(+r.tried || 0)}</b><small>${esc(pfPl(+r.tried || 0, 'Game tried', 'Games tried'))}</small></div><div><b>${esc(r.genre ? auT(gname(r.genre)) : '—')}</b><small>${esc(auT('Favourite genre'))}</small></div><div><b>${esc(r.since ? pfMonth(r.since) : '—')}</b><small>${esc(auT('Member since'))}</small></div></div>`;
  if (pins.length) h += `<div class="pf-pins" role="list" aria-label="${esc(auT('Pinned games'))}">${pins.map(g => `<a class="pf-pin" role="listitem" href="${esc(href(g.id))}" data-pfgo="${esc(g.id)}" style="--c:${tint(g)}"><span class="pf-art">${img(g)}</span><b translate="no">${esc(g.title)}</b></a>`).join('')}</div>`;
  if (bd.length) h += `<div class="pf-bdl" data-gpf="badges" role="list" aria-label="${esc(auT('Badges'))}">${bd.map(id => `<div class="pf-bdi" role="listitem" title="${esc(auT(PF_BD.get(id)[2]))}">${pfMedal(id, true)}<span>${esc(pfBName(id))}</span></div>`).join('')}</div>${r.badge_n > bd.length ? `<small class="pf-bdn" data-gpf="badges">${esc(pfPl(r.badge_n, '{n} badge in total', '{n} badges in total').replace('{n}', numFmt(r.badge_n)))}</small>` : ''}`;
  return h;
}
async function pfCard(uid, card) {
  if (!card || !uid || !SB.user || !pfOn('showcase')) return;
  let slot = card.querySelector('.cg-pshow') || card.querySelector('.pf-slot');
  if (!slot) { const a = card.querySelector('.so-pfa'); if (!a) return; a.insertAdjacentHTML('afterend', '<div class="pf-slot"></div>'); slot = card.querySelector('.pf-slot'); }
  if (slot.dataset.pf) return;
  slot.dataset.pf = '1';
  if (uid !== SB.user.id && (!soFriend(uid) || blHas(uid))) return;
  let r = null;
  try { r = await adRpc('profile_showcase', { p_uid: uid }); } catch (e) { return; }
  if (!slot.isConnected || !r || !r.shown) return;
  slot.classList.add('pf-show');
  slot.dataset.gpf = 'showcase';
  slot.innerHTML = pfShowHtml(r);
  slot.addEventListener('click', e => {
    const a = e.target.closest('[data-pfgo]');
    if (!a) return;
    e.preventDefault(); e.stopPropagation();
    soOvX(true);
    if (innerWidth < 900) soShow(false);
    closeAll();
    go(href(a.dataset.pfgo), false);
  });
  lzScan(true);
}
function pfHook() {
  if (PF.onp) return;
  const C = window.Ameplay && Ameplay.chat;
  if (C && typeof C.onProfile === 'function') { PF.onp = true; C.onProfile((uid, card) => { pfCard(uid, card); }); }
}
const pfSoProfile0 = soProfile;
soProfile = function (uid, g0) {
  pfSoProfile0(uid, g0);
  pfHook();
  if (PF.onp) return;
  const ov = $('#chat .so-ov');
  const card = ov && ov.querySelector('.so-pf');
  if (card) pfCard(uid, card);
};
function pfOwnDraw() {
  const main = $('#prmodal .pmain');
  if (!main) return;
  let box = $('#pf-own');
  const on = !!SB.user && (pfOn('showcase') || pfOn('badges'));
  if (!box) {
    if (!on) return;
    main.insertAdjacentHTML('beforeend', '<div class="scard pf-own" id="pf-own"></div>');
    box = $('#pf-own');
    box.addEventListener('click', pfOwnClick);
  }
  box.hidden = !on;
  if (!on || main.closest('.modal').hidden) return;
  if (!PF.scBusy && Date.now() - PF.scAt > 15000) pfOwnLoad();
  pfOwnPaint();
}
async function pfOwnLoad() {
  if (!SB.user || PF.scBusy) return;
  PF.scBusy = true; PF.scAt = Date.now();
  const s0 = PF.seq, calm = () => PF.seq === s0 && !Object.keys(PF.pend).length;
  try {
    const [r] = await Promise.all([pfOn('showcase') ? adRpc('profile_showcase') : null, pfOn('badges') ? pfBadges(true) : null]);
    if (!SB.user) return;
    if (!r) { pfOwnPaint(); return; }
    if (calm()) PF.sc = r;
    pfShowSync();
    const g = pfGenre();
    if (g && g !== r.genre && SY.at) { const x = await adRpc('profile_showcase_set', { p_genre: g }).catch(() => null); if (x && calm()) PF.sc = x; }
  } catch (e) {
    if (sbMissing(e)) PF.scAt = Date.now() + 36e5;
  } finally { PF.scBusy = false; }
  pfOwnPaint();
}
function pfShowSync() {
  if (!PF.sc || !PF.sc.audience) return;
  const v = PF.sc.audience === 'nobody' ? 'Nobody' : 'Friends';
  if (S.prefs.p_show !== v) { S.prefs.p_show = v; save(); }
  document.querySelectorAll('[data-sel="p_show"]').forEach(s => { s.value = v; });
  try { ddSync(); } catch (e) {}
}
function pfPinIds() {
  const pins = (PF.pend.pins || (PF.sc && PF.sc.pins) || []).filter(id => byId.has(id));
  const played = [...new Set([...Object.keys(S.plays || {}), ...Object.keys(S.time || {})])].filter(id => byId.has(id) && ((S.plays[id] || 0) > 0 || (S.time[id] || 0) > 0)).sort((a, b) => (S.time[b] || 0) - (S.time[a] || 0) || (S.plays[b] || 0) - (S.plays[a] || 0));
  return { pins, list: [...new Set([...pins, ...played])].slice(0, Math.max(12, pins.length)) };
}
function pfOwnPaint() {
  const box = $('#pf-own');
  if (!box || box.hidden) return;
  const r = PF.sc || {}, son = pfOn('showcase');
  if (son && !PF.sc) { if (box._h !== 'sk') { box._h = 'sk'; box.innerHTML = `<h4>${esc(auT('Profile showcase'))}</h4><i class="sk sk-blk"></i>`; } return; }
  const { pins, list } = pfPinIds(), bon = pfOn('badges'), B = PF.bd;
  const head = `<h4>${esc(auT('Profile showcase'))}</h4><p class="pf-d">${esc(auT(r.audience === 'nobody' ? 'Only you see this. Change it in Settings > Privacy.' : 'Your friends see this on your profile card.'))}</p>`;
  const tried = pfTried(), facts = `<div class="pf-facts pf-big"><div><b>${numFmt(tried)}</b><small>${esc(pfPl(tried, 'Game tried', 'Games tried'))}</small></div><div><b>${esc(r.genre ? auT(gname(r.genre)) : '—')}</b><small>${esc(auT('Favourite genre'))}</small></div><div><b>${esc(r.since ? pfMonth(r.since) : '—')}</b><small>${esc(auT('Member since'))}</small></div></div>`;
  const pinH = `<h4>${esc(auT('Pinned games'))} <i class="pf-n">${pins.length}/3</i></h4><p class="pf-d">${esc(auT('Pin up to 3 games you played. Friends can open them from your profile.'))}</p>${list.length ? `<div class="chips pf-chips" role="group" aria-label="${esc(auT('Pinned games'))}">${list.map(id => `<button class="chip" type="button" data-pf="pin" data-id="${esc(id)}" aria-pressed="${pins.includes(id)}" translate="no">${pins.includes(id) ? PF_CK : ''}${esc(byId.get(id).title)}</button>`).join('')}</div>` : `<div class="nofr">${esc(auT('Play a game to pin it here.'))}</div>`}`;
  let bdH = '';
  if (bon) {
    const E = new Map(((B && B.earned) || []).map(x => [x.id, x.at])), st = (B && B.stats) || {}, shown = PF.pend.badges || (B && B.shown) || [];
    const earned = PF_BADGES.filter(b => E.has(b[0])), locked = PF_BADGES.filter(b => !E.has(b[0])).map(b => [b, Math.min(1, (+st[b[3]] || 0) / b[4])]).sort((a, b) => b[1] - a[1]);
    const all = PF.all, shownL = all ? locked : locked.slice(0, 4);
    const cell = b => { const tt = esc(auT('Earned {d}').replace('{d}', new Date(E.get(b[0])).toLocaleDateString(adLang(), { day: 'numeric', month: 'long', year: 'numeric' }))), inner = `${pfMedal(b[0], true)}<span class="pf-bt"><b>${esc(auT(b[1]))}</b><small>${esc(auT(b[2]))}</small></span>`; return son ? `<button class="pf-b" type="button" data-pf="bdg" data-id="${b[0]}" aria-pressed="${shown.includes(b[0])}" title="${tt}">${inner}${PF_CK}</button>` : `<div class="pf-b" role="listitem" data-id="${b[0]}" title="${tt}">${inner}</div>`; };
    const lcell = ([b, p]) => { const v = Math.min(+st[b[3]] || 0, b[4]); return `<div class="pf-b off" role="listitem">${pfMedal(b[0], false)}<span class="pf-bt"><b>${esc(auT(b[1]))}</b><small>${esc(auT(b[2]))}</small>${b[4] > 1 ? `<span class="pf-pg" role="progressbar" aria-label="${esc(auT(b[1]))}" aria-valuemin="0" aria-valuemax="${b[4]}" aria-valuenow="${v}"><i style="width:${Math.round(p * 100)}%"></i></span><small class="pf-pv">${numFmt(v)} / ${numFmt(b[4])}</small>` : ''}</span></div>`; };
    bdH = `<h4>${esc(auT('Badges'))} <i class="pf-n">${earned.length}/${PF_BADGES.length}</i></h4>`;
    if (!B) bdH += '<i class="sk sk-blk2"></i>';
    else {
      if (son || !earned.length) bdH += `<p class="pf-d">${esc(auT(earned.length ? shown.length ? 'Choose up to 3 badges to show your friends.' : 'Choose up to 3 badges to show your friends. Until you do, they see your 3 newest.' : 'No badges yet. Play games and make friends to earn them.'))}</p>`;
      if (earned.length) bdH += `<div class="pf-shelf" role="${son ? 'group' : 'list'}" aria-label="${esc(auT('Badges'))}">${earned.map(cell).join('')}</div>`;
      if (locked.length) bdH += `<div class="pf-sub">${esc(auT(all ? 'Badges to earn' : 'Next badges'))}</div><div class="pf-shelf${all ? ' all' : ''}" role="list">${shownL.map(lcell).join('')}</div>${locked.length > 4 ? `<button class="btn2 pf-more" type="button" data-pf="more" aria-expanded="${all}">${esc(auT(all ? 'Show fewer badges' : 'Show all badges'))}</button>` : ''}`;
    }
  }
  const html = (son ? head + facts + pinH : '') + bdH;
  if (box._h === html) return;
  box._h = html;
  const fa = document.activeElement, fk = fa && box.contains(fa) && fa.dataset ? fa.dataset.pf + ':' + (fa.dataset.id || '') : '';
  box.innerHTML = html;
  if (fk) { const [k, id] = fk.split(':'), n = box.querySelector(`[data-pf="${k}"]${id ? `[data-id="${id}"]` : ''}`); if (n) n.focus({ preventScroll: true }); }
}
function pfOwnClick(e) {
  const b = e.target.closest('[data-pf]');
  if (!b) return;
  e.stopPropagation();
  const k = b.dataset.pf, id = b.dataset.id;
  if (k === 'more') { PF.all = !PF.all; setTimeout(pfOwnPaint); return; }
  if (k === 'pin') {
    const cur0 = (PF.pend.pins || PF.sc.pins || []).filter(x => byId.has(x)), on = cur0.includes(id);
    if (!on && cur0.length >= 3) { toast(auT('You can pin up to 3 games. Unpin one first.')); return; }
    pfSave('pins', on ? cur0.filter(x => x !== id) : [...cur0, id]);
  } else if (k === 'bdg') {
    const cur0 = PF.pend.badges || (PF.bd && PF.bd.shown) || [], on = cur0.includes(id);
    if (!on && cur0.length >= 3) { toast(auT('You can show up to 3 badges. Hide one first.')); return; }
    pfSave('badges', on ? cur0.filter(x => x !== id) : [...cur0, id]);
  }
}
function pfSave(k, v) {
  PF.pend[k] = v;
  setTimeout(pfOwnPaint);
  clearTimeout(PF.svT);
  PF.svT = setTimeout(async () => {
    const p = Object.assign({}, PF.pend), body = {}, seq = ++PF.seq;
    if (p.pins) body.p_pins = p.pins;
    if (p.badges) body.p_badges = p.badges;
    try {
      const r = await adRpc('profile_showcase_set', body);
      if (r && seq === PF.seq) { PF.sc = r; if (p.badges && PF.bd) PF.bd.shown = p.badges; }
      track('setting', { k: 'showcase', v: Object.keys(body).join(',') });
    } catch (e) {
      toast(sbLimit(e) ? sbLimitText(e, 'too many changes') : e && e.hint === 'not_played' ? auT('Play this game first, then pin it.') : auT('Could not save. Check your connection and try again.'));
      PF.scAt = 0;
    }
    if (seq !== PF.seq) return;
    PF.pend = {};
    pfShowSync();
    pfOwnDraw();
  }, 450);
}
function pfBadgeToast() {
  const q = PF.bdq || [];
  if (!q.length || cur || toastEl.classList.contains('show') || document.visibilityState !== 'visible') return;
  PF.bdq = [];
  toast(q.length === 1 ? auT('New badge: {b}').replace('{b}', pfBName(q[0])) : auT('You earned {n} new badges. See them on your profile.').replace('{n}', q.length));
}
async function pfBadges(quiet) {
  if (PF.bdBusy || !SB.user) return;
  PF.bdBusy = true; PF.bdAt = Date.now();
  try {
    const r = await adRpc('badges_mine');
    if (!r || !SB.user) return;
    PF.bd = r;
    const f = (r.fresh || []).filter(id => PF_BD.has(id));
    PF.bdq = (PF.bdq || []).concat(f);
    pfBadgeToast();
    if (!quiet) pfOwnPaint();
  } catch (e) {
    if (sbMissing(e)) PF.bdAt = Date.now() + 36e5;
  } finally { PF.bdBusy = false; }
}
function pfBoot() {
  setInterval(pfWatch, 1500);
  document.addEventListener('change', e => {
    const s = e.target.closest && e.target.closest('[data-sel="p_find"], [data-sel="p_show"]');
    if (!s || !SB.user) return;
    if (s.dataset.sel === 'p_show') {
      adRpc('profile_showcase_set', { p_audience: s.value === 'Nobody' ? 'nobody' : 'friends' }).then(r => { if (r) { PF.sc = r; pfShowSync(); pfOwnPaint(); } }).catch(e => { toast(sbLimit(e) ? sbLimitText(e, 'too many changes') : auT('Could not save. Check your connection and try again.')); pfShowSync(); });
      return;
    }
    const on = s.value !== 'Nobody';
    adRpc('friend_find_set', { p_on: on }).then(r => { if (r) { PF.find = r.find_me !== false; pfFindSync(); } }).catch(e => { toast(sbLimit(e) ? sbLimitText(e, 'too many changes') : auT('Could not save. Check your connection and try again.')); pfFindSync(); });
  });
  document.addEventListener('DOMContentLoaded', pfHook);
}
pfBoot();
