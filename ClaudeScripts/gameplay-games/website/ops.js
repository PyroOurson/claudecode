const FT_RE = /^[a-z][a-z0-9_]{1,31}$/, FT_MODES = [['off', 'Off'], ['staff', 'Staff only'], ['share', 'Some players'], ['on', 'Everyone']];
const GP_FEATURES = [
  ['today', 'Today card', 'Home'], ['popular', 'Popular now from real plays', 'Home'], ['streak', 'Gentle streak', 'Home'], ['welcome', 'First-visit welcome', 'Home'],
  ['likes', 'What players think of each game', 'Game page'], ['friendsboard', 'Friends board on each game', 'Game page'],
  ['findme', 'Who can find you', 'Friends'], ['friendcode', 'Friend codes', 'Friends'], ['playcall', 'Who wants to play?', 'Friends'],
  ['sendgame', 'Send a game to a friend', 'Chat'], ['challenge', 'Challenge a friend', 'Chat'],
  ['showcase', 'Profile showcase', 'Profile'], ['badges', 'Badges', 'Profile'], ['recap', 'Your year on gameplay', 'Profile'],
  ['help', 'Help and safety centre', 'Help']
];
const FT = { k: null, ls: [], adm: null, busy: new Set(), at: 0, seq: 0, err: null };
function gpFeatAdd(id, l, a) { if (!FT_RE.test(id || '')) return; const r = [id, String(l || id), String(a || '')], i = GP_FEATURES.findIndex(x => x[0] === id); if (i < 0) GP_FEATURES.push(r); else GP_FEATURES[i] = r; }
function ftBucket(name) { const s = name + ':' + (GP_DK || ''); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h % 100; }
const ftAll = () => { const F = SF.d && SF.d.features; return F && typeof F === 'object' && !Array.isArray(F) ? F : {}; };
function gpOn(name) {
  const f = ftAll()[name];
  if (!f || typeof f !== 'object') return true;
  if (f.mode === 'off') return false;
  if (f.mode !== 'staff' && f.mode !== 'share') return true;
  if (adIsAdmin()) return true;
  return f.mode === 'share' && !!GP_DK && ftBucket(name) < Math.max(0, Math.min(100, +f.share || 0));
}
function gpFeat(name, fn) {
  if (typeof fn !== 'function') return;
  const x = { n: name, fn, v: gpOn(name) };
  FT.ls.push(x);
  try { fn(x.v); } catch (e) {}
}
function ftSync() {
  const off = Object.keys(ftAll()).filter(n => FT_RE.test(n) && !gpOn(n)).sort(), k = off.join(',');
  if (k === FT.k) return;
  const first = FT.k == null;
  FT.k = k;
  let st = document.getElementById('gpfst');
  if (!st) { st = document.createElement('style'); st.id = 'gpfst'; document.head.append(st); }
  st.textContent = off.map(n => `[data-gpf="${n}"]`).join(',') + (off.length ? '{display:none!important}' : '');
  FT.ls.forEach(x => { const v = gpOn(x.n); if (v !== x.v) { x.v = v; try { x.fn(v); } catch (e) {} } });
  if (!first) try { dispatchEvent(new CustomEvent('gp-features')); } catch (e) {}
}
const ftLabel = id => { const r = GP_FEATURES.find(x => x[0] === id); return r ? auT(r[1]) : id; };
function ftRows() {
  const M = new Map();
  if (FT.adm) FT.adm.forEach(x => { if (x && FT_RE.test(x.name || '')) M.set(x.name, x); });
  else Object.entries(ftAll()).forEach(([k, v]) => { if (FT_RE.test(k) && v && typeof v === 'object') M.set(k, Object.assign({ name: k }, v)); });
  const ids = [...new Set(GP_FEATURES.map(x => x[0]).concat([...M.keys()]))];
  const area = id => { const r = GP_FEATURES.find(x => x[0] === id); return r ? r[2] : ''; };
  return ids.map(id => ({ id, l: ftLabel(id), a: area(id), d: M.get(id) || null })).sort((x, y) => (!x.a - !y.a) || auTc('area', x.a).localeCompare(auTc('area', y.a)) || x.l.localeCompare(y.l));
}
function ftRow(r) {
  const d = r.d, mode = d && FT_MODES.some(m => m[0] === d.mode) ? d.mode : 'on', share = d ? Math.max(0, Math.min(100, +d.share || 0)) : 50, busy = FT.busy.has(r.id);
  const meta = [`<code>${esc(r.id)}</code>`];
  if (r.a) meta.push(esc(auTc('area', r.a)));
  meta.push(d ? esc(auT('Added {d}').replace('{d}', d.added ? stDay(d.added, { day: 'numeric', month: 'short', year: 'numeric' }) : '—')) : esc(auT('Not set yet: on for everyone')));
  if (d && d.at) meta.push(`<span title="${esc(adDate(d.at, 1))}">${esc((d.by_name ? auT('Changed {t} by {u}').replace('{u}', '@' + d.by_name) : auT('Changed {t}')).replace('{t}', adAgo(d.at)))}</span>`);
  return `<div class="ft-r${busy ? ' is-busy' : ''}" data-k="ft:${esc(r.id)}"><div class="ft-n"><b>${esc(r.l)}</b><small>${meta.join(' · ')}</small></div><div class="ft-c"><div class="sx-rng ft-m" role="group" aria-label="${esc(r.l)}">${FT_MODES.map(([m, l]) => `<button type="button" data-ft="${esc(r.id)}" data-ftm="${m}" aria-pressed="${m === mode}"${busy ? ' disabled' : ''}>${esc(auT(l))}</button>`).join('')}</div>${mode === 'share' ? `<label class="ft-s"><input type="number" inputmode="numeric" min="0" max="100" step="1" value="${share}" data-fts="${esc(r.id)}" aria-label="${esc(auT('Share of players for {f} (%)').replace('{f}', r.l))}"${busy ? ' disabled' : ''}><span>${esc(auT('% of players'))}</span></label>` : ''}${d ? `<button class="btn2 ft-x" type="button" data-ftx="${esc(r.id)}" aria-label="${esc(auT('Reset {f} to the default (on for everyone)').replace('{f}', r.l))}"${busy ? ' disabled' : ''}>${esc(auT('Reset'))}</button>` : ''}</div></div>`;
}
function ftHtml() {
  const R = ftRows(), n = R.filter(r => r.d && r.d.mode !== 'on').length;
  return `<div class="sfa-row"><div><h3>${esc(auT('Feature switches'))}${n ? ` <span class="adm-pill warn">${esc(auT(n === 1 ? '1 not on for everyone' : '{n} not on for everyone').replace('{n}', stN(n)))}</span>` : ''}</h3><p class="sx-note">${esc(auT('Turn a new feature off, on for staff only, on for some players, or on for everyone. Open pages follow within a minute, without a new version. Every change is in the admin log.'))}</p></div></div>${FT.err ? `<div class="note bad" role="status">${esc(auT(FT.err))}</div>` : ''}<div class="ft-l" translate="no">${R.map(ftRow).join('')}</div>`;
}
function ftCard() { setTimeout(() => ftLoad()); return `<div class="st-card sfa-c ft-card" id="ftc">${ftHtml()}</div>`; }
function ftPaint() { const el = $('#ftc'); if (el) adMorph(el, ftHtml()); }
async function ftLoad() {
  if (!adIsAdmin() || !$('#ftc')) return;
  const n = ++FT.seq;
  try { const r = await adRpc('admin_features'); if (n !== FT.seq) return; FT.adm = Array.isArray(r) ? r : []; FT.err = null; FT.at = Date.now(); }
  catch (e) { if (n !== FT.seq) return; FT.err = sbMissing(e) ? 'Load the latest gameplay.sql in the Supabase SQL editor to use feature switches.' : FT.adm ? null : 'Could not load. Check your connection and try again.'; }
  ftPaint();
}
async function ftSet(id, mode, share, drop) {
  if (!adIsAdmin() || !FT_RE.test(id) || FT.busy.has(id)) return;
  FT.busy.add(id); FT.seq++; ftPaint();
  try {
    const r = drop ? await adRpc('admin_drop_feature', { p_name: id }) : await adRpc('admin_set_feature', { p_name: id, p_mode: mode, p_share: share == null ? null : share });
    FT.adm = Array.isArray(r) ? r : FT.adm; FT.err = null;
    const F = {}; (FT.adm || []).forEach(x => { F[x.name] = { mode: x.mode, share: +x.share || 0 }; });
    if (SF.d && typeof SF.d === 'object') { SF.q = (SF.q || 0) + 1; SF.d = Object.assign({}, SF.d, { features: F }); try { localStorage.setItem(SF_KEY, JSON.stringify(SF.d)); } catch (e) {} }
    sfPaint(); sfNudge();
    toast(auT(drop ? 'Switch reset: on for everyone' : 'Saved. Open pages follow within a minute.'));
    track('admin', { act: 'feature' });
    AL.list = [];
  } catch (e) { toast(auT(adErr(e))); }
  finally { FT.busy.delete(id); ftPaint(); }
}
function ftClick(e) {
  const t = e.target, m = t.closest && t.closest('[data-ftm]'), x = t.closest && t.closest('[data-ftx]');
  if (m && !m.disabled) { const id = m.dataset.ft, r = FT.adm ? FT.adm.find(z => z.name === id) : ftAll()[id], cur = r && r.mode || 'on'; if (m.dataset.ftm !== cur) ftSet(id, m.dataset.ftm, m.dataset.ftm === 'share' ? (r ? +r.share || 50 : 50) : null); return; }
  if (x && !x.disabled) { if (adConfirm(x)) ftSet(x.dataset.ftx, null, null, true); }
}
function ftShare(e) {
  const i = e.target;
  if (!i.matches || !i.matches('[data-fts]')) return;
  const v = Math.round(+i.value);
  if (!(v >= 0 && v <= 100) || i.value === '') { toast(auT('Use a number from 0 to 100.')); ftPaint(); return; }
  ftSet(i.dataset.fts, 'share', v);
}
const FT_LOG = { off: 'Off', staff: 'Staff only', share: 'Some players', on: 'Everyone', unset: 'Not set' };
function opsLogEx(x, d) {
  if (/^alert_/.test(x)) return [adGame(d.game), x === 'alert_open' ? auT('{n} errors in the last hour from {s} sessions').replace('{n}', stN(d.n)).replace('{s}', stN(d.sessions)) : x === 'alert_quiet' ? '' : auT('Peak: {n} errors in an hour').replace('{n}', stN(d.n))].filter(Boolean).join(' · ');
  const out = [ftLabel(d.name || '')];
  if (x === 'feature_share') out.push(auT('{n} % of players').replace('{n}', +d.share || 0));
  if (d.from && FT_LOG[d.from] && 'feature_' + d.from !== x) out.push(auT('Was: {m}').replace('{m}', auT(FT_LOG[d.from])) + (d.from === 'share' && d.share_from != null ? ' (' + auT('{n} % of players').replace('{n}', +d.share_from) + ')' : ''));
  else if (x === 'feature_share' && d.share_from != null && +d.share_from !== +d.share) out.push(auT('Was: {m}').replace('{m}', auT('{n} % of players').replace('{n}', +d.share_from)));
  return out.join(' · ');
}

const OA = { d: null, at: 0, busy: false, seq: 0, act: new Set(), t: 0 };
function oaHtml() {
  const L = OA.d && Array.isArray(OA.d.open) ? OA.d.open : [];
  return L.map(a => {
    const busy = OA.act.has(+a.id), base = +a.base || 0;
    const line = +a.n ? auT('{n} errors in the last hour from {s} sessions').replace('{n}', stN(a.n)).replace('{s}', stN(a.sessions)) : auT('No errors in the last hour. Peak: {n} errors in an hour.').replace('{n}', stN(a.peak));
    const usual = base >= .05 ? auT('Usually about {n} an hour').replace('{n}', base < 10 ? base.toLocaleString(adLang(), { maximumFractionDigits: 1 }) : stN(Math.round(base))) : auT('Usually no errors');
    return `<div class="st-card oa-c${busy ? ' is-busy' : ''}" data-k="oa:${+a.id}" role="alert"><span class="oa-i">${AD_SI.bug}</span><div class="oa-t"><b>${esc(auT('Errors jumped in {g}').replace('{g}', adGame(a.game)))}</b><span>${esc(line)} · ${esc(usual)} · <span title="${esc(adDate(a.since, 1))}">${esc(auT('Since {t}').replace('{t}', adAgo(a.since)))}</span></span>${a.msg ? `<code translate="no">${esc(String(a.msg).slice(0, 200))}</code>` : ''}</div><div class="oa-b">${a.off ? adPill('Turned off', 'warn') : `<button class="btn2 dangerfill" type="button" data-oaoff="${+a.id}"${busy ? ' disabled' : ''}>${esc(auT('Turn off this game'))}</button>`}<button class="btn2" type="button" data-oaerr="${esc(a.game)}">${esc(auT('See the errors'))}</button><button class="btn2" type="button" data-oax="${+a.id}"${busy ? ' disabled' : ''}>${esc(auT('Dismiss'))}</button></div></div>`;
  }).join('');
}
function oaPaint() {
  const el = $('#oal');
  if (!el) return;
  const h = oaHtml();
  el.hidden = !h;
  if (el.dataset.h !== h) { adMorph(el, h); el.dataset.h = h; }
  const tb = document.querySelector('#adtabs [data-adtab="stats"]');
  if (tb) { let m = tb.querySelector('.oa-n'); const n = (OA.d && OA.d.open || []).filter(a => !a.off).length; if (n && !m) { tb.insertAdjacentHTML('beforeend', '<em class="oa-n"></em>'); m = tb.querySelector('.oa-n'); } if (m) { m.hidden = !n; m.textContent = n || ''; m.title = auT(n === 1 ? '1 error alert' : '{n} error alerts').replace('{n}', n); } }
}
async function oaLoad() {
  if (!adIsAdmin() || OA.busy) return;
  OA.busy = true; OA.at = Date.now();
  const n = ++OA.seq;
  try { const d = await adRpc('admin_alerts'); if (n === OA.seq && d && typeof d === 'object') { OA.d = d; oaPaint(); if (INS.sub === 'gh' && MX.d.gh) { MX.d.gh.checked_at = d.checked_at; MX.d.gh.cron = d.cron; } } }
  catch (e) {}
  finally { OA.busy = false; }
}
async function oaAct(id, act) {
  if (!adIsAdmin() || OA.act.has(id)) return;
  OA.act.add(id); oaPaint();
  const a = ((OA.d && OA.d.open) || []).find(x => +x.id === id);
  try {
    const d = await adRpc('admin_alert_act', { p_id: id, p_act: act });
    if (d && typeof d === 'object') OA.d = d;
    if (act === 'off') { await sfLoad(true); sfNudge(); if (AD.tab === 'site') sfaDraw(); toast(auT('{g} is turned off for players. Turn it back on in Site.').replace('{g}', a ? adGame(a.game) : '')); }
    else toast(auT('Alert dismissed'));
    track('admin', { act: 'alert_' + act });
    AL.list = [];
    if (MX.d.gh) mxLoad('gh', true);
  } catch (e) { toast(auT(adErr(e))); if (/not found/i.test(e.message || '')) oaLoad(); }
  finally { OA.act.delete(id); oaPaint(); }
}
function oaClick(e) {
  const t = e.target;
  if (!t.closest) return;
  const off = t.closest('[data-oaoff]'), x = t.closest('[data-oax]'), er = t.closest('[data-oaerr]');
  if (off && !off.disabled) { oaAct(+off.dataset.oaoff, 'off'); return; }
  if (x && !x.disabled) { oaAct(+x.dataset.oax, 'dismiss'); return; }
  if (er) { INS.sub = 'err'; MX.q = ''; adTab('stats'); return; }
  if (t.closest('#adref')) setTimeout(() => { oaLoad(); if (INS.sub === 'gh') mxLoad('gh', true); });
}
function oaTick() {
  if (view !== 'admin' || document.visibilityState === 'hidden' || !adIsAdmin()) { OA.vis = false; return; }
  if (!OA.vis || Date.now() - OA.at > 60000) { OA.vis = true; oaLoad(); }
}
const OH_LV = s => s >= 150 ? ['High', 'bad'] : s >= 40 ? ['Some', 'warn'] : ['Low', 'ok'];
function ohDraw(D) {
  const q = MX.q.trim().toLowerCase(), all = (D.games || []).filter(g => g && g.id);
  let L = q ? all.filter(g => adGame(g.id).toLowerCase().includes(q) || g.id.includes(q)) : all;
  L = mxSorted('gh', L, (g, k) => k === 'name' ? adGame(g.id).toLowerCase() : k === 'avg' ? (+g.launches ? g.sec / g.launches : null) : k === 'errp' ? (+g.sess ? g.err_ls / g.sess : +g.errors ? 9 : null) : k === 'slowp' ? (+g.pn ? g.pbad / g.pn : null) : k === 'likes' ? (+g.votes ? g.up / g.votes : null) : +g[k] || 0);
  const need = all.filter(g => !g.off && +g.score >= 40).length, chk = D.checked_at;
  const kp = insKpis([
    { k: 'Games with data', v: stN(all.length), n: all.length, tip: 'Games launched, with errors or with votes in this period' },
    { k: 'Need attention', v: stN(need), n: need, tip: 'Games ranked Some or High: sessions with errors, slow sessions and dislikes, weighted by how much the game is played' },
    { k: 'Error alerts', v: stN(D.alerts), n: +D.alerts || 0 },
    { k: 'Turned off', v: stN(D.off), n: +D.off || 0, tip: 'Games turned off for players in Site' },
    { k: 'Last check', v: chk ? adAgo(chk) : auT('Never'), s: auT(D.cron ? 'Every 5 minutes' : 'Only while the dashboard is open'), tip: 'When errors per game were last compared with the 7 days before' }
  ]);
  const cron = D.cron ? '' : `<p class="sx-note oh-cron" role="note">${esc(auT('The scheduled check (pg_cron) is off, so errors are only checked while this dashboard is open. The owner can turn it on in Supabase (Database, Extensions, pg_cron), then load gameplay.sql again.'))}</p>`;
  const more = L.length > 40 && !MX.all && !q;
  const rows = L.slice(0, more ? 40 : L.length).map((g, i) => {
    const [lv, lk] = OH_LV(+g.score || 0), ep = +g.sess ? 100 * g.err_ls / g.sess : null, sp = +g.pn ? 100 * g.pbad / g.pn : null, lp = +g.votes ? 100 * g.up / g.votes : null;
    const st = g.alert ? adPill('Error alert', 'bad') : g.off ? adPill('Turned off', 'warn') : adPill('OK', 'ok');
    return `<tr data-k="gh:${esc(g.id)}" style="--i:${Math.min(i, 14)}"><td>${mxGame(g.id)}</td><td>${adPill(lv, lk)}</td><td>${stN(g.launches)}</td><td>${stN(g.players)}</td><td>${+g.launches ? esc(insDur(g.sec / g.launches)) : '—'}</td><td>${ep == null ? (+g.errors ? `<span class="adm-pill bad">${esc(stPl(g.errors, '{n} error', '{n} errors'))}</span>` : '<span class="adm-mut">—</span>') : `<span class="adm-pill ${ep >= 20 ? 'bad' : ep >= 5 ? 'warn' : 'ok'}" title="${esc(auT('{a} of {b}').replace('{a}', stN(g.err_ls)).replace('{b}', stN(g.sess)))}">${mxPc(g.err_ls, g.sess)}</span> <span class="adm-mut">· ${esc(stPl(g.errors, '{n} error', '{n} errors'))}</span>`}</td><td>${sp == null ? '<span class="adm-mut">—</span>' : `<span class="adm-pill ${sp >= 30 ? 'bad' : sp >= 10 ? 'warn' : 'ok'}" title="${esc(auT('{a} of {b}').replace('{a}', stN(g.pbad)).replace('{b}', stN(g.pn)))}">${mxPc(g.pbad, g.pn)}</span>`}</td><td>${lp == null ? '<span class="adm-mut">—</span>' : `<span class="adm-pill ${+g.votes < 5 ? '' : lp < 50 ? 'bad' : lp < 70 ? 'warn' : 'ok'}">${esc(stPf(Math.round(lp)))}</span> <span class="adm-mut">· ${esc(stPl(g.votes, '{n} vote', '{n} votes'))}</span>`}</td><td>${st}</td></tr>`;
  }).join('');
  return `${kp}${cron}
    <div class="st-card ins-tc mx-tc"><div class="sx-gh"><h3>${esc(auT('Game health'))}</h3><label class="sx-cb mx-q"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="mxq" type="search" placeholder="${esc(auT('Search games'))}" aria-label="${esc(auT('Search games'))}" autocomplete="off" spellcheck="false" value="${esc(MX.q)}"></label></div><p class="sx-note">${esc(auT('One row per game, the games that need attention first. Likes count every vote so far; staff and test accounts are left out.'))}</p>
    <div class="adm-tw"><table class="adm-t st-t ins-t mx-t">${mxTh('gh', [['name', 'Game'], ['score', 'Needs attention', 'Sessions with errors, slow sessions and dislikes, weighted by how much the game is played'], ['launches', 'Launches', 'Times the game started'], ['players', 'Players', 'Different players who launched it'], ['avg', 'Per launch', 'Average active time per launch'], ['errp', 'Sessions with errors', 'Play sessions of this game with at least one error, and the number of errors'], ['slowp', 'Slow sessions', 'Sessions under 30 frames per second on average, or with 1 frame in 5 slow'], ['likes', 'Likes', 'Thumbs up out of all votes'], [null, 'Status']])}<tbody>${rows || `<tr><td colspan="9">${mxNone(q ? 'No games match.' : 'No game was played in this period.')}</td></tr>`}</tbody></table></div>${more ? `<button class="btn2 al-more" type="button" data-mxall>${esc(auT('Show all {n}').replace('{n}', L.length))}</button>` : ''}</div>`;
}

const HC_I = {
  ban: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  hand: '<path d="M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z"/><path d="M12 8v4M12 15.5h.01"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01"/>',
  sync: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  home: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M17.5 12.5a2.5 2.5 0 1 0 0-5M17 15a5 5 0 0 1 4.5 5"/>',
  sos: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'
};
const HC_LAW = { terms: 'Terms of Service', privacy: 'Privacy Policy' };
const HC_Q = [
  ['block', 'ban', 'How do I block someone?', ['Open Friends, choose the player and press Block. You can also block from the menu at the top of your chat with that player, or by pressing their name in a group chat.', 'They stop being your friend and can no longer send you messages or call you. They are not told. Blocking does not take either of you out of a group chat you are both in: leave the group if you need to.', 'You can unblock them later from the Blocked list in Friends.'], [['go', 'friends', 'Open Friends'], ['law', 'privacy', 10]]],
  ['report', 'flag', 'How do I report someone?', ['Open Friends, choose the player, press Report and pick a reason. To report one message, open the menu of that message and choose Report.', 'If you have chatted with the player, the latest messages between you are added to the report so staff can check them. Staff read every report and may answer you through support, but they may not tell you what happened to the other player.'], [['go', 'friends', 'Open Friends'], ['go', 'msupport', 'Contact support', 'in'], ['law', 'terms', 26]]],
  ['contact', 'chat', 'Who can contact me?', ['Other players can send you a friend request. Only friends can send you messages and invite you to a party. Friends and people in your group chats can call you.', 'A player can only find you by typing your exact username, or with your friend code. In Privacy, set Find me by username to Nobody so that only people with your friend code can find you.', 'A friend can add you to a group chat. You can leave it at any time and choose that nobody can add you back. In a public party, anyone who joins can chat with you.', 'In Privacy you choose who can reach you: you can hide that you are online and turn off calls and party invites. Staff can still bring you into a party, and can call you unless Calls from is set to Nobody.'], [['set', 'privacy', '[data-sel="p_status"]', 'Open Privacy'], ['set', 'privacy', '[data-sel="p_find"]', 'Find me by username', '', 'findme'], ['law', 'terms', 16]]],
  ['staff', 'eye', 'What can staff see?', ['To keep players safe, staff can read messages, group chats and party chat, including deleted messages for 30 days. When they open someone’s messages, it is written in a log.', 'They can see your account details, such as your email address, and whether you are online, even if you hide it. They can never see your password, and calls are not recorded. Other players never see your email address.'], [['law', 'privacy', 15]]],
  ['photos', 'hand', 'Someone asks for photos or my address', ['Do not send them, and stop replying. gameplay never asks for your photo, address, school or phone number, and staff never ask for your password.', 'Block and report the player, then tell a trusted adult. It is not your fault.', 'If you or someone else is in danger, call the emergency services or tell a trusted adult now: staff do not watch the site all the time.'], [['go', 'friends', 'Open Friends'], ['go', 'msupport', 'Contact support', 'in'], ['law', 'privacy', 35]]],
  ['delete', 'trash', 'How do I delete my account?', ['Go to Settings, Your data, Delete my account, and type DELETE to confirm. It happens at once and cannot be undone: your account, profile, records, saves, friends and messages are removed, also for the people you talked to.', 'Want a copy first? Press Download my data before. Deleting your account does not clear this browser: use Delete my data for that.'], [['set', 'data', '[data-dz="adelbox"]', 'Open Your data'], ['law', 'privacy', 31]]],
  ['school', 'wifi', 'A game does not load on a school network', ['Some school networks block games or the services gameplay needs. Run the connection check to see what is blocked, and try reloading the page: big games can take a while the first time.', 'If your school does not allow games, follow its rules and do not try to get around them.'], [['url', 'Run a connection check'], ['law', 'terms', 7]]],
  ['progress', 'sync', 'I lost my progress', ['When you are signed in, your records, favourites and saves are kept with your account and come back on any device. Check that you are signed in to the same account, then press Sync now in Settings, Account.', 'Big saves and the worlds built in some games stay only in this browser. They are lost if the browser data is cleared, in private browsing, or in another browser.'], [['set', 'account', '#aunow', 'Open Account'], ['law', 'terms', 20]]],
  ['password', 'key', 'I forgot my password', ['On the sign-in page, press Forgot password? and enter your email address: you get a 6-digit code to choose a new password. If you sign in with Google, use Continue with Google instead.', 'Never tell anyone your password or a code, even someone who says they work for gameplay. If you think someone knows it, change it in Settings, Account, and tell support.'], [['set', 'account', '#aupw2', 'Change my password', 'in'], ['law', 'terms', 9]]],
  ['username', 'at', 'What are the rules for usernames?', ['A username has 4 to 20 lowercase letters, numbers, dots or underscores. It cannot start or end with a dot or have two dots in a row, and nobody else can have it.', 'Do not put your real name, school, phone number or where you live in it, and do not pretend to be someone else or staff. Rude names are refused. Signed-in players can see your username.', 'You can change it in your profile, but not too often.'], [['go', 'mprofile', 'Edit profile', 'in'], ['law', 'terms', 10]]]
];
const HC_P = ['parents', 'home', 'What parents should know', ['gameplay is free, shows no ads and sells nothing. Children under 13 may not create an account. We never ask for a real name, date of birth, address, school or photo.', 'Private messages can only be sent between friends. Only a friend can add your child to a group chat, and your child can choose to be asked first. A group can also be joined with an invite link, and by default an admin of the group must approve each request. Staff can read messages, including in group chats, to keep players safe. Calls are not recorded. Players can block and report others, hide that they are online and turn off calls.', 'There is no parent account or parental dashboard. Look at the site together with your child on their device, and agree on time limits.', 'To ask us to close or restrict your child’s account, or for any safety concern, write to the address in section 42 of the Terms of Service.'], [['law', 'terms', 5], ['law', 'privacy', 35], ['law', 'terms', 42]]];
const HC_SOS = 'In danger? Call the emergency services or tell a trusted adult now. Staff do not watch the site all the time.';
const HC = { sec: null, t: 0 };
const hcSvg = k => `<span class="hc-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${HC_I[k]}</svg></span>`;
function hcGo(L) {
  const inn = auState() === 'in';
  return L.map(x => {
    if (x[0] === 'law') return `<a class="btn2" href="${esc(legalHref(x[1]))}" data-legal="${x[1]}" data-hcsec="${+x[2]}">${esc(HC_LAW[x[1]] + ', section ' + x[2])}</a>`;
    if (x[0] === 'url') return `<a class="btn2" href="${esc(PATH_MODE ? '/check' : 'gameplay/check.html')}" target="_blank" rel="noopener" data-hcurl>${esc(x[1])}</a>`;
    const au = (x[0] === 'go' ? x[3] : x[4]) === 'in' ? ` data-au="in"${inn ? '' : ' hidden'}` : '', gf = x[0] === 'set' && x[5] ? ` data-gpf="${x[5]}"` : '';
    return x[0] === 'go' ? `<button class="btn2" type="button" data-go="${x[1]}"${au}>${esc(x[2])}</button>` : `<button class="btn2" type="button" data-go="msettings" data-pane="${x[1]}" data-hcrow="${esc(x[2])}"${au}${gf}>${esc(x[3])}</button>`;
  }).join('');
}
const hcItem = x => `<div class="srw hc-r"><details class="hc-i" data-hc="${x[0]}"><summary tabindex="0">${hcSvg(x[1])}<span class="hc-q">${esc(x[2])}</span></summary><div class="hc-a">${x[3].map(p => `<p>${esc(p)}</p>`).join('')}<div class="hc-go">${hcGo(x[4])}</div></div></details></div>`;
const hcHtml = () => HC_Q.map(hcItem).join('') + `<p class="hc-sos" role="note">${hcSvg('sos')}<span>${esc(HC_SOS)}</span></p><h4 class="hc-ph">For parents</h4>${hcItem(HC_P)}`;
function hcKb() {
  return `<div class="grp hc hc-kb" data-gpf="help"${gpOn('help') ? '' : ' hidden'}><h4>Help and safety</h4>${hcHtml()}</div>`;
}
function hcSet() {
  const p = document.querySelector('#semain [data-pane="legal"]');
  if (!p || $('#hcset')) return;
  const h = `<div class="scard hc" id="hcset" data-gpf="help"${gpOn('help') ? '' : ' hidden'}><h4>Help and safety</h4>${hcHtml()}</div>`, c = p.querySelector('.scard');
  if (c) c.insertAdjacentHTML('beforebegin', h); else p.insertAdjacentHTML('beforeend', h);
}
function hcFlash(el) {
  el.classList.remove('hc-hl'); void el.offsetWidth; el.classList.add('hc-hl');
  clearTimeout(el._hct); el._hct = setTimeout(() => el.classList.remove('hc-hl'), 2600);
}
function hcRow(sel) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (openK !== 'msettings') return;
    const el = document.querySelector('#semain ' + sel);
    if (!el) return;
    const r = el.closest('.srw, .fld') || el, f = focusables(r)[0];
    r.scrollIntoView({ block: 'center', behavior: motionOK() ? 'smooth' : 'instant' });
    hcFlash(r);
    if (f) f.focus({ preventScroll: true });
  }));
}
function hcSec(k, n) {
  clearInterval(HC.t);
  HC.sec = { k, re: new RegExp('^\\s*' + (+n) + '\\.\\s'), until: Date.now() + 10000 };
  HC.t = setInterval(() => {
    const s = HC.sec;
    if (!s || Date.now() > s.until) { clearInterval(HC.t); HC.sec = null; return; }
    const tab = document.querySelector('.ltabs a[aria-current="page"]');
    if (view !== 'legal' || !tab || tab.dataset.legal !== s.k) return;
    const h = [...document.querySelectorAll('#doc h2')].find(x => s.re.test(x.textContent));
    if (!h) return;
    clearInterval(HC.t); HC.sec = null;
    h.setAttribute('tabindex', '-1');
    h.classList.add('hc-sec');
    h.scrollIntoView({ block: 'start', behavior: 'instant' });
    h.focus({ preventScroll: true });
    hcFlash(h);
  }, 50);
}
function hcClick(e) {
  const t = e.target;
  if (!t || !t.closest || e.button) return;
  const s = t.closest('[data-hcsec]');
  if (s && !e.metaKey && !e.ctrlKey && !e.shiftKey) { hcSec(s.dataset.legal, s.dataset.hcsec); return; }
  const r = t.closest('[data-hcrow]');
  if (r) hcRow(r.dataset.hcrow);
}
function hcFind() {
  const q = !!$('#seq').value.trim();
  document.querySelectorAll('#hcset .hc-r').forEach(r => {
    const d = r.querySelector('details');
    if (!d) return;
    if (q && !r.classList.contains('se-no')) { if (!d.open) { d.open = true; d.dataset.hcq = '1'; } }
    else if (d.dataset.hcq) { d.open = false; delete d.dataset.hcq; }
  });
}
function hcBoot() {
  hcSet();
  document.addEventListener('click', hcClick, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'seq') hcFind(); });
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#seqx')) setTimeout(hcFind); });
  gpFeat('help', on => { document.querySelectorAll('.hc').forEach(el => { el.hidden = !on; }); });
}
function opsBoot() {
  Object.assign(AL_T, { feature_off: '{a} turned the feature “{g}” off for everyone', feature_staff: '{a} turned the feature “{g}” on for staff only', feature_share: '{a} turned the feature “{g}” on for some players', feature_on: '{a} turned the feature “{g}” on for everyone', feature_drop: '{a} reset the feature “{g}” to the default (on for everyone)' });
  Object.assign(AL_T, { alert_open: 'Error alert: errors jumped in a game', alert_off: '{a} turned off a game after an error alert', alert_dismiss: '{a} dismissed an error alert', alert_quiet: 'An error alert closed after a quiet day' });
  if (!ST_SUB.some(x => x[0] === 'gh')) { const i = ST_SUB.findIndex(x => x[0] === 'err'); ST_SUB.splice(i < 0 ? ST_SUB.length : i + 1, 0, ['gh', 'Game health']); }
  MX_T.gh = 'game_health'; MX_EVERY.gh = 60000; MX.sort.gh = ['score', -1]; MXV.gh = ohDraw;
  const tl = $('#adtiles');
  if (tl && !$('#oal')) tl.insertAdjacentHTML('afterend', '<div class="oa" id="oal" hidden></div>');
  const sb = $('#adstats');
  if (sb) { sb.addEventListener('input', e => { if (e.target.id === 'mxq' && INS.sub === 'gh') mxDraw('gh'); }); sb.addEventListener('click', e => { if (INS.sub === 'gh' && e.target.closest && e.target.closest('[data-mxall]')) mxDraw('gh'); }); }
  setInterval(oaTick, 5000);
  const va = $('#vAdmin');
  if (va) { va.addEventListener('click', oaClick); va.addEventListener('click', ftClick); va.addEventListener('change', ftShare); va.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-fts]')) { e.preventDefault(); e.target.blur(); } }); }
  Ameplay.debug.ops = { on: gpOn, feat: gpFeat, bucket: ftBucket, features: () => Object.assign({}, ftAll()), check: n => sbRest('rpc/feature_check', { method: 'POST', body: { p_name: n } }), help: () => HC_Q.concat([HC_P]).map(x => ({ id: x[0], q: x[2], a: x[3], go: x[4] })) };
  ftSync();
  hcBoot();
}
document.addEventListener('DOMContentLoaded', () => setTimeout(opsBoot));
