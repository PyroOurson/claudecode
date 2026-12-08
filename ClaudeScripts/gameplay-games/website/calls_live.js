function clxP(C) {
  let p = 0;
  const c = C.loc.cam, s = C.loc.scr;
  if (c && (c.muted || c.readyState !== 'live' || C.camRe || (document.hidden && auCoarse()))) p |= 1;
  if (s && (s.muted || s.readyState !== 'live')) p |= 2;
  return p;
}
function clxLocal(C) {
  if (!C || C.dead) return;
  const p = clxP(C);
  if (p === (C.lp || 0)) return;
  C.lp = p; clState(C); clDraw(C);
}
function clxWatch(C, t) {
  if (!t || t.clx) return;
  t.clx = 1;
  ['mute', 'unmute', 'ended'].forEach(e => t.addEventListener(e, () => { if (CLS.call === C) clxLocal(C); }));
}
async function clxCamLost(C, t) {
  if (C.dead || C.loc.cam !== t || C.camRe) return;
  C.camRe = 1; clxLocal(C);
  for (let i = 0; i < 3; i++) {
    await new Promise(r => setTimeout(r, 1200));
    if (C.dead || C.loc.cam !== t) { C.camRe = 0; return; }
    C.loc.cam = null;
    if (await clCamOn(C, true)) { C.camRe = 0; t.onended = null; try { t.stop(); } catch (e) {} clxLocal(C); return; }
    if (C.dead) return;
    C.loc.cam = t;
  }
  C.camRe = 0;
  if (!C.dead && C.loc.cam === t) { clCamOff(C); clNotice(C, auT('Your camera stopped. Turn it on again when it is back.')); }
}
async function clxPoll(C) {
  if (C.dead || C.polling) return;
  C.polling = true;
  try {
    const now = Date.now(), gap = C.pollAt ? now - C.pollAt : 0;
    C.pollAt = now;
    if (gap > 6000) clxWake(C);
    clxWatch(C, C.loc.cam); clxWatch(C, C.loc.scr);
    if (C.loc.cam && C.loc.cam.readyState === 'ended') clxCamLost(C, C.loc.cam);
    clxLocal(C);
    if (C.loc.mic && C.loc.mic.readyState === 'ended' && !C.micRe) clxDevChange();
    clxMuted(C);
    let ch = false;
    for (const P of [...C.peers.values()]) {
      if (!P.pc || !P.tx) continue;
      if (!P.fr) P.fr = [];
      for (const i of [1, 2]) {
        const want = i === 1 ? P.st.v : P.st.s, r = P.tx[i] && P.tx[i].receiver;
        if (!want || !r) { if (P.fr[i]) { P.fr[i] = null; ch = true; } continue; }
        let n = -1;
        try { (await r.getStats()).forEach(x => { if (x.type === 'inbound-rtp') n = Math.max(n, x.framesReceived || x.framesDecoded || 0); }); } catch (e) {}
        if (C.dead) return;
        const f = P.fr[i] || (P.fr[i] = { n: -1, at: 0, t0: now, live: false });
        if (n > f.n) { if (f.n >= 0 || n > 0) f.at = now; f.n = n; }
        const live = !!f.at && now - f.at < (i === 1 ? 2000 : 6000);
        f.live = live;
      }
      if (await clxNet(C, P, now)) ch = true;
      if (C.dead) return;
      const k = [1, 2].map(i => (clxLive(P, i) ? 'l' : '') + (clxWaited(P, i) ? 'w' : '')).join() + (P.nq || '');
      if (k !== P.pk) { P.pk = k; ch = true; }
    }
    if (clxChan(C, now)) return;
    if (ch) clDraw(C);
  } finally { C.polling = false; }
}
const CLX_LAD = [null, [500000, 1.5, 20, 900000], [200000, 2, 15, 300000], [30000, 4, 5, 60000]];
function clxLad(P, cam) {
  const L = P && P.lad || 0, s = CLX_LAD[L];
  return s ? [Math.min(cam[0], s[0]), Math.max(cam[1], s[1]), Math.min(cam[2], s[2])] : cam;
}
function clxLadS(P, scr) {
  const L = P && P.lad || 0, s = CLX_LAD[L];
  return s ? [Math.min(scr[0], s[3]), Math.min(scr[1], L > 1 ? 8 : 15)] : scr;
}
const CLX_DN = [400000, 220000, 120000], CLX_UP = [0, 650000, 380000, 200000], CLX_PB = [0, 520000, 260000, 100000];
async function clxNet(C, P, now) {
  const N = P.nw || (P.nw = { t: 0, ar: -1, al: 0, bad: 0, good: 0, dn: 0, up: 0, st: 0 });
  if (now - N.t < 1900) return false;
  let st = null;
  try { st = await P.pc.getStats(); } catch (e) {}
  if (!st || C.dead) return false;
  let ar = 0, al = 0, lim = false, fl = 0, sel = '';
  st.forEach(x => {
    if (x.type === 'inbound-rtp' && x.kind === 'audio') { ar += x.packetsReceived || 0; al += x.packetsLost || 0; }
    else if (x.type === 'outbound-rtp' && x.kind === 'video' && x.qualityLimitationReason === 'bandwidth') lim = true;
    else if (x.type === 'remote-inbound-rtp') fl = Math.max(fl, x.fractionLost || 0);
    else if (x.type === 'transport' && x.selectedCandidatePairId) sel = x.selectedCandidatePairId;
  });
  const pr = sel ? st.get(sel) : null, avail = pr && pr.availableOutgoingBitrate || 0, rtt = pr && pr.currentRoundTripTime || 0;
  if (pr && P.up) { const lc = st.get(pr.localCandidateId), rc = st.get(pr.remoteCandidateId); C.rt = (C.rt || 0) | ((lc && lc.candidateType === 'relay') || (rc && rc.candidateType === 'relay') ? 2 : 1); }
  if (P.up && P.bad && !P.wb) C.rc = (C.rc || 0) + 1;
  P.wb = !!P.bad;
  const first = N.ar < 0, dr = ar - N.ar, dl = al - N.al;
  N.t = now; N.ar = ar; N.al = al;
  if (first || !P.up) return false;
  const loss = dr + dl > 10 ? Math.max(0, dl) / (dr + dl) : 0, old = P.nq || '';
  N.st = dr > 0 ? 0 : N.st + 1;
  if (N.st >= 2 && !P.bad && P.pc.connectionState === 'connected') clxStall(C, P);
  else if (!N.st && P.sb) clxUnstall(C, P);
  const L = P.lad || 0, poor = loss > 0.04 || fl > 0.06 || rtt > 0.5 || (L >= 2 && avail < CLX_PB[L]) || (!L && lim && avail > 0 && avail < 200000);
  if (poor) { N.bad++; N.good = 0; } else { N.good++; N.bad = 0; }
  let q = old;
  if (P.bad || N.st) q = 'bad';
  else if (N.bad >= 2) q = 'weak';
  else if (old === 'bad') q = poor ? 'weak' : '';
  else if (old === 'weak' && N.good >= 3) q = '';
  P.nq = q; P.net = { loss: Math.round(loss * 1000) / 10, fl: Math.round(fl * 1000) / 10, rtt: Math.round(rtt * 1000), avail: Math.round(avail / 1000), lad: P.lad || 0 };
  N.n = (N.n || 0) + 1;
  if (!P.bad && N.n > 5) {
    const hard = fl > 0.15 || rtt > 0.6;
    let T = L;
    while (T < 3 && avail > 0 && avail < CLX_DN[T]) T++;
    const down = L < 3 && (hard || T > L);
    const up = L > 0 && !hard && fl < 0.03 && rtt < 0.4 && avail > CLX_UP[L];
    const probe = L > 0 && fl < 0.02 && rtt < 0.3 && avail >= CLX_PB[L];
    if (down) { N.dn += hard || T > L + 1 ? 1.5 : 1; N.up = 0; } else if (up) { N.up++; N.dn = 0; } else if (probe) { N.up += 0.5; N.dn = 0; } else N.dn = N.up = 0;
    let nl = L;
    if (N.dn >= 3) nl = Math.max(L + 1, T); else if (N.up >= 3) nl = L - 1;
    if (nl !== L) { P.lad = nl; N.dn = N.up = 0; N.n = 3; clTune(C); }
  }
  return q !== old;
}
function clxPrio(x, hi) {
  try {
    const p = x.sender.getParameters(), e = p.encodings && p.encodings[0], v = hi ? 'high' : 'low';
    if (!e || (e.priority === v && e.networkPriority === v)) return;
    e.priority = v; e.networkPriority = v;
    x.sender.setParameters(p).catch(() => {});
  } catch (e) {}
}
function clxStall(C, P) {
  P.bad = true; P.sb = true;
  clearTimeout(P.rt); P.rt = setTimeout(() => clRestart(C, P), 0);
  if (!P.lost) P.lost = setTimeout(() => clLostPeer(C, P), 25000);
}
function clxUnstall(C, P) {
  P.sb = false;
  const s = P.pc && P.pc.iceConnectionState;
  if (P.bad && (s === 'connected' || s === 'completed')) { P.bad = false; clearTimeout(P.rt); clearTimeout(P.lost); P.rt = P.lost = 0; }
}
function clxFall(C, P) {
  P.rsb = (P.rsb || 0) + 1;
  if (P.rsb < 3 || P.fb) return;
  P.fb = true;
  try { const c = P.pc.getConfiguration(); if (c.iceTransportPolicy !== 'relay' && (c.iceServers || []).some(x => [].concat(x.urls).some(u => /^turns?:/.test(u)))) P.pc.setConfiguration(Object.assign({}, c, { iceTransportPolicy: 'relay' })); } catch (e) {}
}
function clxUp(C) { return [...C.peers.values()].some(P => P.up && !P.bad); }
function clxGone(C) { return [...C.peers.values()].some(P => P.bad) ? 'lost' : 'remote'; }
function clxLost(C, P) { clNotice(C, auT('Lost the connection to {u}.').replace('{u}', clName(C, P.uid))); }
function clxRestart(C) {
  if (C.dead || !C.id) return;
  C.peers.forEach(P => {
    if (!P.pc || P.pc.connectionState === 'closed' || !P.tx) return;
    if (P.off) P.q = P.q.then(() => clOffer(C, P, true)).catch(() => {});
    else clSay(C, 'rq', { f: C.sid, t: P.sid, u: SB.user.id, k: 'ice' });
  });
}
function clxWake(C) {
  if (C.dead || !C.id) return;
  C.wakes = (C.wakes || 0) + 1;
  clSync(C); clBeat(C);
  if (C.ch && C.joined) clTrack(C, true);
  clxRestart(C);
}
function clxChan(C, now) {
  if (!C.ch || C.state === 'ended') return false;
  const down = C.joined === false || C.ch.state === 'closed' || C.ch.state === 'errored';
  if (!down) { C.chDown = 0; C.downAt = 0; return false; }
  if (!C.chDown) C.chDown = now;
  if (now - C.chDown > 9000 && now - (C.chTry || 0) > 9000 && navigator.onLine !== false) { C.chTry = now; C.rejoins = (C.rejoins || 0) + 1; clChan(C); }
  if (C.state === 'live' && !clxUp(C)) { if (!C.downAt) C.downAt = now; else if (now - C.downAt > 40000) { clEnd(C, 'lost', { msg: auT('The call ended: the connection could not be restored. Check your internet connection.') }); return true; } }
  else C.downAt = 0;
  return false;
}
const CLX_NC = { t: 0 };
function clxNetChange() {
  clearTimeout(CLX_NC.t);
  CLX_NC.t = setTimeout(() => { const C = CLS.call; if (C && !C.dead && C.state !== 'ended' && navigator.onLine !== false) clxWake(C); }, 500);
}
function clxLive(P, i) { const t = P && P.tr[i], f = P && P.fr && P.fr[i]; return !!(t && t.readyState === 'live' && !t.muted && !(P.st.p & i) && f && f.live); }
function clxCamLive(C, P) { return clxLive(P, 1); }
function clxScrLive(C, P) { return clxLive(P, 2); }
function clxWaited(P, i) { const f = P && P.fr && P.fr[i]; return !!(P && P.up && ((P.st.p & i) || (f && !f.live && (f.at > 0 || Date.now() - f.t0 > (i === 1 ? 4000 : 6000))))); }
function clxTile(C, t, x) {
  let b = t.querySelector('.cl-tb');
  if (!b) { b = document.createElement('span'); b.className = 'cl-tb'; t.append(b); }
  const paused = x.self ? !!C.loc.cam && !!(C.lp & 1) : !!x.st.v && !clxCamLive(C, x.P) && clxWaited(x.P, 1);
  const hand = clxHandNo(C, x.uid), weak = !x.self && !!x.P && !x.P.bad && x.P.nq === 'weak';
  const key = (paused ? 'p' : '') + '|' + hand + (weak ? '|w' : '');
  t.classList.toggle('paused', paused);
  t.classList.toggle('hand', !!hand);
  if (b.dataset.k === key) return;
  b.dataset.k = key;
  b.innerHTML = (hand ? `<span class="cl-bg cl-bh" role="img" aria-label="${esc(auT('Hand raised ({n})').replace('{n}', hand))}">${CLX_ICO.hand}<span aria-hidden="true">${hand}</span></span>` : '') + (paused ? `<span class="cl-bg">${CL_ICO.videoOff}<span>${esc(auT('Camera paused'))}</span></span>` : '') + (weak ? `<span class="cl-bg cl-bq" role="img" aria-label="${esc(auT('Weak connection'))}">${CLX_ICO.weak}<span aria-hidden="true">${esc(auT('Weak connection'))}</span></span>` : '');
}
function clxBig(C, big, sharer) {
  const paused = !!sharer && !sharer.self && !clxScrLive(C, sharer) && clxWaited(sharer, 2);
  big.classList.toggle('paused', paused);
  let o = big.querySelector('.cl-bp');
  if (!paused) { if (o) o.remove(); return; }
  if (!o) { o = document.createElement('div'); o.className = 'cl-bp'; o.innerHTML = `${CL_ICO.screenOff}<b>${esc(auT('Screen paused'))}</b>`; big.append(o); }
}
const CLX_ICO = {
  hand: CL_SVG('<path d="M8 12.5V5.8a1.6 1.6 0 0 1 3.2 0v5.7M11.2 11V4.1a1.6 1.6 0 0 1 3.2 0V11M14.4 11.2V5.6a1.6 1.6 0 0 1 3.2 0v8.2a7.2 7.2 0 0 1-7.2 7.2h-.6a6 6 0 0 1-4.9-2.6l-2.8-4a1.6 1.6 0 0 1 2.5-2l2.2 2.4"/>'),
  people: CL_SVG('<circle cx="9" cy="8" r="3.4"/><path d="M2.6 20a6.4 6.4 0 0 1 12.8 0M15.8 4.8a3.4 3.4 0 0 1 0 6.4M17.8 14.3A6.4 6.4 0 0 1 21.4 20"/>'),
  crown: CL_SVG('<path d="M3.5 8.5 8 12l4-6.5 4 6.5 4.5-3.5L19 18H5z"/>'),
  x: CL_SVG('<path d="M6 6l12 12M18 6 6 18"/>'),
  spk: CL_SVG('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/>'),
  star: CL_SVG('<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>'),
  weak: CL_SVG('<path d="M4 19v-2M9 19v-5"/><path d="M14 19v-8M19 19V7" opacity=".35"/>')
};
CL_TONES.hand = [0, (ac, t) => { clNote(ac, t, 880, 0.12, 0.05); clNote(ac, t + 0.09, 1174.7, 0.2, 0.05); }];
Object.assign(AL_T, { call_mute: '{a} muted {t} in a group call', call_muteall: '{a} asked everyone to mute in a group call (group created by {t})', call_stopscr: '{a} stopped the screen share of {t} in a group call', call_remove: '{a} removed {t} from a group call' });
const clxMe = () => SB.user ? SB.user.id : '';
const clxGroup = C => !!C && C.conv.kind === 'group';
const clxLead = C => clxGroup(C) && !!C.lead && C.lead.has(clxMe());
function clxAllow(C, uid) { const s = C.people[uid]; if (s && s.state === 'removed') { if (Date.now() - (C.allowAt || 0) > 4000) { C.allowAt = Date.now(); clSync(C); } return false; } return true; }
function clxHandNo(C, uid) { const H = C.hands || {}; if (!H[uid]) return 0; return Object.keys(H).sort((a, b) => H[a] - H[b] || (a < b ? -1 : 1)).indexOf(uid) + 1; }
function clxView(C, r) {
  if (!r || C.dead) return;
  const me = clxMe(), old = C.hands || {}, H = {};
  C.lead = new Set(Array.isArray(r.lead) ? r.lead : []);
  (r.people || []).forEach(p => { if (!p || !p.id) return; if (p.hand && p.state === 'in') H[p.id] = Date.parse(p.hand) || 1; if (C.people[p.id]) C.people[p.id].staff = !!p.staff; });
  if (C.hview && C.lead.has(me) && Object.keys(H).some(u => u !== me && !old[u])) clTone('hand');
  C.hands = H; C.hview = true;
  const my = r.my || {}, by = u => clName(C, u), t0 = Date.parse(my.in_at || r.at || '') || 0;
  if (!C.seen) C.seen = { m: t0, a: t0, s: t0 };
  const tm = Date.parse(my.muted_at || '') || 0, ta = Date.parse(r.mute_at || '') || 0, ts = Date.parse(my.stop_at || '') || 0;
  if (r.me === 'removed') { clEnd(C, 'removed', { msg: auT('{u} removed you from the call.').replace('{u}', by(my.out_by)) }); return; }
  if (tm > C.seen.m) { C.seen.m = tm; if (C.on.m) clMic(C, false); clNotice(C, auT('{u} muted you. You can unmute yourself.').replace('{u}', by(my.muted_by))); }
  if (ta > C.seen.a) { C.seen.a = ta; if (r.mute_by !== me) { if (C.on.m) clMic(C, false); clNotice(C, auT('{u} asked everyone to mute. You can unmute yourself.').replace('{u}', by(r.mute_by))); } }
  if (ts > C.seen.s) { C.seen.s = ts; if (C.loc.scr) clShareOff(C); clNotice(C, auT('{u} stopped your screen share.').replace('{u}', by(my.stop_by))); }
  [...C.peers.values()].forEach(P => { const x = C.people[P.uid]; if (x && x.state === 'removed') clDrop(C, P, false); });
  clxPanel(C);
}
const CLX_TAB = CL_SVG('<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M8.5 4v5M12 12.5v4.5M9.8 14.7 12 12.5l2.2 2.2"/>');
function clxTabBtn(C) { return clShareOk() ? `<button class="cl-b" type="button" data-cl="xtab" aria-pressed="false" aria-label="${esc(auT('Share this tab'))}" title="${esc(auT('Share this tab'))}">${CLX_TAB}</button>` : ''; }
function clxGameEl() { const v = $('#vGame'), g = $('#gamebox'); return v && !v.hidden && g && g.getBoundingClientRect().width > 0 ? g : null; }
async function clxTab(C) {
  if (C.loc.scr) { clShareOff(C); return; }
  if (!clShareOk()) { clNotice(C, auT('Screen sharing does not work in this browser.')); return; }
  const md = navigator.mediaDevices, hd = 'gameplay-' + C.sid, one = C.peers.size <= 1;
  try { if (md.setCaptureHandleConfig) md.setCaptureHandleConfig({ handle: hd, exposeOrigin: false, permittedOrigins: ['*'] }); } catch (e) {}
  let s;
  try { s = await md.getDisplayMedia({ video: { frameRate: { ideal: one ? 24 : 15, max: 30 }, width: { max: 1280 }, height: { max: 720 } }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', monitorTypeSurfaces: 'exclude' }); }
  catch (e) { clNotice(C, e && e.name === 'NotAllowedError' ? auT('Screen sharing was cancelled.') : auT('Your screen could not be shared.')); return; }
  const v = s.getVideoTracks()[0];
  if (C.dead || C.loc.scr || !v) { s.getTracks().forEach(t => t.stop()); return; }
  let self = false;
  try { const h = v.getCaptureHandle && v.getCaptureHandle(); self = !!h && h.handle === hd; } catch (e) {}
  C.crop = 0;
  const g = self && clxGameEl();
  if (g && window.RestrictionTarget && v.restrictTo) { try { g.classList.add('cl-cap'); await v.restrictTo(await RestrictionTarget.fromElement(g)); C.crop = 2; } catch (e) { g.classList.remove('cl-cap'); } }
  if (g && !C.crop && window.CropTarget && v.cropTo) { try { await v.cropTo(await CropTarget.fromElement(g)); C.crop = 1; } catch (e) {} }
  try { v.contentHint = self ? 'motion' : 'detail'; } catch (e) {}
  C.loc.scr = v; C.loc.sa = null; C.on.s = true; C.tab = self ? 1 : 2;
  v.onended = () => { if (C.loc.scr === v) clShareOff(C); };
  clSend(C, 2, v); clSend(C, 3, null); clTune(C); clxTuneTab(C); clState(C); clDraw(C);
  if (self && !C.mini) clMini(true);
  if (self) toast(auT(C.crop ? 'You are sharing this game. Your call is in the bar.' : 'You are sharing this tab. Your call is in the bar.'));
}
function clxTuneTab(C) {
  if (!C.tab) return;
  C.peers.forEach(P => { const x = P.tx && P.tx[2]; if (!x) return; try { const p = x.sender.getParameters(); p.degradationPreference = C.tab === 1 ? 'maintain-framerate' : 'maintain-resolution'; x.sender.setParameters(p).catch(() => {}); } catch (e) {} });
}
function clxCtl(C) {
  if (!clxGroup(C)) return clxTabBtn(C);
  return clxTabBtn(C) + `<button class="cl-b" type="button" data-cl="xhand" aria-pressed="false" aria-label="${esc(auT('Raise your hand'))}" title="${esc(auT('Raise your hand'))}">${CLX_ICO.hand}</button><button class="cl-b cl-ppb" type="button" data-cl="xpp" aria-expanded="false" aria-label="${esc(auT('People in the call'))}" title="${esc(auT('People in the call'))}">${CLX_ICO.people}<span class="cl-nb" hidden></span></button>`;
}
function clxCtlDraw(C) {
  const me = clxMe(), up = !!(C.hands && C.hands[me]), n = Object.keys(C.hands || {}).length, ended = C.state === 'ended';
  const h = $('#clw [data-cl="xhand"]');
  if (h) { h.classList.toggle('on', up); h.setAttribute('aria-pressed', String(up)); const l = auT(up ? 'Lower your hand' : 'Raise your hand'); if (h.title !== l) { h.title = l; h.setAttribute('aria-label', l); } h.disabled = ended; }
  const tb = $('#clw [data-cl="xtab"]');
  if (tb) { tb.classList.toggle('on', !!C.tab); tb.setAttribute('aria-pressed', String(!!C.tab)); const l = auT(C.tab ? 'Stop sharing' : 'Share this tab'); if (tb.title !== l) { tb.title = l; tb.setAttribute('aria-label', l); } tb.disabled = ended || (!!C.loc.scr && !C.tab); }
  const b = $('#clw [data-cl="xpp"]');
  if (b) { const nb = b.querySelector('.cl-nb'); nb.hidden = !n; nb.textContent = n; const l = auT('People in the call') + (n ? ' · ' + auT(n === 1 ? '1 raised hand' : '{n} raised hands').replace('{n}', n) : ''); if (b.getAttribute('aria-label') !== l) { b.setAttribute('aria-label', l); b.title = l; } b.disabled = ended; }
}
function clxPeople(C) {
  const me = clxMe(), L = [{ uid: me, self: true, st: C.on, name: clMyName() }];
  C.peers.forEach(P => { if (P.pc && !P.gone && P.uid && !L.some(x => x.uid === P.uid)) L.push({ uid: P.uid, st: P.st, P, name: clName(C, P.uid) }); });
  return L.sort((a, b) => (clxHandNo(C, a.uid) || 99) - (clxHandNo(C, b.uid) || 99) || (a.self ? -1 : b.self ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
}
function clxPanel(C, open) {
  const w = $('#clw');
  if (!w || !C || CLS.call !== C) return;
  clxCtlDraw(C);
  let p = w.querySelector('.cl-pp');
  if (open === undefined && (!p || p.hidden)) return;
  if (!p) { p = document.createElement('div'); p.className = 'cl-pp'; p.setAttribute('role', 'region'); p.hidden = true; w.append(p); }
  const pb = w.querySelector('[data-cl="xpp"]');
  if (open === false) { p.hidden = true; if (pb) pb.setAttribute('aria-expanded', 'false'); return; }
  if (open) { p.hidden = false; if (pb) pb.setAttribute('aria-expanded', 'true'); clDevShow(false); }
  const lead = clxLead(C), staff = typeof adIsAdmin === 'function' && adIsAdmin(), L = clxPeople(C), hands = Object.keys(C.hands || {}).length;
  p.setAttribute('aria-label', auT('People in the call'));
  const row = x => {
    const no = clxHandNo(C, x.uid), isL = !!C.lead && C.lead.has(x.uid), info = [x.self ? auT('You') : '', isL ? auT('Call leader') : '', no ? auT('Hand raised ({n})').replace('{n}', no) : '', x.P && x.P.bad ? auT('Reconnecting…') : x.P && x.P.nq === 'weak' ? auT('Weak connection') : ''].filter(Boolean).join(' · ');
    const can = lead && !x.self && (staff || !(isL || (C.people[x.uid] && C.people[x.uid].staff)));
    const kick = C.kick === x.uid, nm = x.name;
    const acts = kick ? `<span class="cl-prq">${esc(auT('Remove {u} from the call?').replace('{u}', nm))}</span><button class="btn2" type="button" data-cl="xkickn">${esc(auT('Cancel'))}</button><button class="btn2 danger" type="button" data-cl="xkicky" data-u="${esc(x.uid)}">${esc(auT('Remove'))}</button>`
      : (no && (x.self || lead) ? `<button class="cl-ib on" type="button" data-cl="xlow" data-u="${esc(x.uid)}" aria-label="${esc(auT(x.self ? 'Lower your hand' : 'Lower hand'))}" title="${esc(auT(x.self ? 'Lower your hand' : 'Lower hand'))}">${CLX_ICO.hand}</button>` : '') +
        (can && x.st.m ? `<button class="cl-ib" type="button" data-cl="xmute" data-u="${esc(x.uid)}" aria-label="${esc(auT('Mute {u}').replace('{u}', nm))}" title="${esc(auT('Mute {u}').replace('{u}', nm))}">${CL_ICO.micOff}</button>` : '') +
        (can && x.st.s ? `<button class="cl-ib" type="button" data-cl="xstop" data-u="${esc(x.uid)}" aria-label="${esc(auT('Stop the screen share of {u}').replace('{u}', nm))}" title="${esc(auT('Stop the screen share of {u}').replace('{u}', nm))}">${CL_ICO.screenOff}</button>` : '') +
        (can ? `<button class="cl-ib danger" type="button" data-cl="xkick" data-u="${esc(x.uid)}" aria-label="${esc(auT('Remove {u} from the call').replace('{u}', nm))}" title="${esc(auT('Remove {u} from the call').replace('{u}', nm))}">${CLX_ICO.x}</button>` : '');
    return `<div class="cl-pr${kick ? ' ask' : ''}" data-u="${esc(x.uid)}"><span class="pic">${clInit(nm)}</span><span class="cl-prn"><b translate="no">${esc(nm)}</b>${info ? `<small>${isL ? CLX_ICO.crown : ''}${esc(info)}</small>` : ''}</span>${x.st.m === false ? `<i class="cl-prm" role="img" aria-label="${esc(auT('Muted'))}">${CL_ICO.micOff}</i>` : ''}<span class="cl-pra">${acts}</span></div>`;
  };
  const top = lead ? `<div class="cl-ppa"><button class="btn2" type="button" data-cl="xmuteall">${esc(auT('Mute everyone'))}</button>${hands ? `<button class="btn2" type="button" data-cl="xlowall">${esc(auT('Lower all hands'))}</button>` : ''}</div>` : '';
  const h = `<div class="cl-pph"><b>${esc(auT('People in the call'))} · ${L.length}</b><button class="cl-ib" type="button" data-cl="xppx" aria-label="${esc(auT('Close'))}" title="${esc(auT('Close'))}">${CLX_ICO.x}</button></div>${top}<div class="cl-ppl">${L.map(row).join('')}</div>`;
  if (p.dataset.h === h) return;
  const f = document.activeElement, fk = f && p.contains(f) ? [f.dataset.cl || '', f.dataset.u || ''] : null;
  p.innerHTML = h; p.dataset.h = h;
  if (fk) { const n = p.querySelector(`[data-cl="${fk[0]}"]` + (fk[1] ? `[data-u="${CSS.escape(fk[1])}"]` : '')) || p.querySelector('[data-cl="xppx"]'); if (n) n.focus({ preventScroll: true }); }
}
function clxEsc(e) {
  if (e.target && e.target.closest && e.target.closest('#clrate')) { e.preventDefault(); clxRateOff(); return true; }
  if (clxPreOpen()) { e.preventDefault(); clxPreOff(); return true; }
  const p = $('#clw .cl-pp');
  if (!p || p.hidden) return false;
  e.preventDefault(); clxPanel(CLS.call, false);
  const b = $('#clw [data-cl="xpp"]'); if (b && !auCoarse()) b.focus({ preventScroll: true });
  return true;
}
async function clxRpc(C, fn, args) {
  try { const r = await adRpc(fn, Object.assign({ p_id: C.id }, args)); if (!C.dead && r) { clView(C, r); clDraw(C); } return true; }
  catch (e) { if (!C.dead) { clNotice(C, /not_leader/.test(String(e && e.message)) ? auT('Only the call leader can do that.') : clErrText(e)); clSync(C); } return false; }
}
async function clxClick(k, b, C) {
  const me = clxMe(), u = b.dataset.u || null;
  if (k === 'xtab') { b.disabled = true; await clxTab(C); clxCtlDraw(C); }
  else if (k === 'xhand') { const up = !(C.hands && C.hands[me]); C.hands = Object.assign({}, C.hands); if (up) C.hands[me] = Date.now(); else delete C.hands[me]; clxPanel(C); clDraw(C); await clxRpc(C, 'call_hand', { p_up: up }); }
  else if (k === 'xpp') { const p = $('#clw .cl-pp'); clxPanel(C, !p || p.hidden); }
  else if (k === 'xppx') { clxPanel(C, false); const x = $('#clw [data-cl="xpp"]'); if (x && !auCoarse()) x.focus({ preventScroll: true }); }
  else if (k === 'xlow') { if (u === me) await clxRpc(C, 'call_hand', { p_up: false }); else await clxRpc(C, 'call_lead', { p_act: 'lower', p_who: u }); }
  else if (k === 'xlowall') await clxRpc(C, 'call_lead', { p_act: 'lowerall' });
  else if (k === 'xmuteall') { if (await clxRpc(C, 'call_lead', { p_act: 'muteall' })) clNotice(C, auT('Everyone was asked to mute.')); }
  else if (k === 'xmute') await clxRpc(C, 'call_lead', { p_act: 'mute', p_who: u });
  else if (k === 'xstop') await clxRpc(C, 'call_lead', { p_act: 'stopscr', p_who: u });
  else if (k === 'xkick') { C.kick = u; clxPanel(C); const y = $('#clw .cl-pp [data-cl="xkicky"]'); if (y) y.focus({ preventScroll: true }); }
  else if (k === 'xkickn') { C.kick = null; clxPanel(C); }
  else if (k === 'xkicky') { C.kick = null; const P = [...C.peers.values()].find(x => x.uid === u); if (await clxRpc(C, 'call_lead', { p_act: 'remove', p_who: u }) && P) clDrop(C, P, false); clxPanel(C); }
}
const CLXP = { conv: null, a: null, v: null, an: null, t: 0, mic: true, cam: true, sink: null, err: '' };
const clxPreOpen = () => { const el = $('#clpre'); return !!el && !el.hidden && !el.classList.contains('out') && !!CLXP.conv; };
const clxAud = () => ({ echoCancellation: true, noiseSuppression: true, autoGainControl: true });
async function clxPre(conv) {
  if (!clConvOk(conv) || conv.kind !== 'group' || !SB.user || !clOk() || (CLS.call && !CLS.call.dead) || !navigator.mediaDevices.enumerateDevices) { clStart(conv, { video: false }); return; }
  clxPreOff();
  const D = clDev(), gi = window.Ameplay && Ameplay.chat && Ameplay.chat.info(conv), title = gi && gi.title || auT('Group');
  CLXP.conv = conv; CLXP.mic = true; CLXP.cam = D.pv !== 0; CLXP.err = '';
  const el = clEl('clpre', 'clin cl-pre');
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'clpreN'); el.setAttribute('aria-describedby', 'clpreS');
  el.innerHTML = `<div class="clin-m"><span class="pic">${clInit(title)}</span><div class="clin-t"><b id="clpreN" translate="no">${esc(title)}</b><span id="clpreS">${esc(auT('Check your microphone and camera before you join.'))}</span></div></div>` +
    `<div class="cl-pv"><span class="cl-pvo">${CL_ICO.videoOff}<span>${esc(auT('Camera off'))}</span></span></div>` +
    `<div class="cl-pe" role="status" hidden></div>` +
    `<div class="cl-lvw"><span>${esc(auT('Microphone level'))}</span>${clxLvlHtml()}</div>` +
    `<div class="cl-pds"></div>` +
    `<div class="cl-pab"><button class="cl-b" type="button" data-cl="xjm"></button><button class="cl-b" type="button" data-cl="xjv"></button><span class="cl-pgap"></span><button class="btn2" type="button" data-cl="xjc">${esc(auT('Cancel'))}</button><button class="btn2 pri" type="button" data-cl="xjj">${esc(auT('Join call'))}</button></div>`;
  clPlace(); vis(el, true);
  clxPreBtns();
  if (!auCoarse()) { const j = el.querySelector('[data-cl="xjj"]'); if (j) j.focus({ preventScroll: true }); }
  await clxPreMic();
  if (CLXP.cam) await clxPreCam();
  clxPreDevs();
  clxMeterRun();
}
function clxPreBtns() {
  const el = $('#clpre');
  if (!el || !clxPreOpen()) return;
  const m = el.querySelector('[data-cl="xjm"]'), v = el.querySelector('[data-cl="xjv"]');
  if (!m || !v) return;
  const lm = auTc('call', CLXP.mic ? 'Mute' : 'Unmute'), lv = auT(CLXP.cam ? 'Turn camera off' : 'Turn camera on');
  m.innerHTML = CLXP.mic ? CL_ICO.mic : CL_ICO.micOff; m.classList.toggle('off', !CLXP.mic); m.setAttribute('aria-pressed', String(!CLXP.mic)); m.setAttribute('aria-label', lm); m.title = lm;
  v.innerHTML = CLXP.cam ? CL_ICO.video : CL_ICO.videoOff; v.classList.toggle('off', !CLXP.cam); v.setAttribute('aria-pressed', String(!CLXP.cam)); v.setAttribute('aria-label', lv); v.title = lv;
  el.querySelector('.cl-pv').classList.toggle('on', !!CLXP.v);
  const e = el.querySelector('.cl-pe'); e.hidden = !CLXP.err; e.textContent = CLXP.err;
}
async function clxMicGet(id) {
  const md = navigator.mediaDevices;
  if (id) { try { return (await md.getUserMedia({ audio: Object.assign(clxAud(), { deviceId: { exact: id } }) })).getAudioTracks()[0]; } catch (e) { if (!e || !/Overconstrained|NotFound|NotReadable/.test(e.name)) throw e; } }
  return (await md.getUserMedia({ audio: clxAud() })).getAudioTracks()[0];
}
async function clxPreMic() {
  const D = clDev();
  let t = null;
  try { t = await clxMicGet(D.mic); } catch (e) { CLXP.err = clMediaErr(e, false); clxPreBtns(); return; }
  if (!clxPreOpen()) { t.stop(); return; }
  clxPreStop('a');
  CLXP.a = t; CLXP.err = '';
  const ac = clAC();
  if (ac) { try { const src = ac.createMediaStreamSource(new MediaStream([t])), an = ac.createAnalyser(); an.fftSize = 512; src.connect(an); CLXP.an = { src, an, buf: new Uint8Array(an.fftSize) }; } catch (e) {} }
  clxPreBtns();
}
async function clxPreCam() {
  const D = clDev(), c = { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 24, max: 30 } };
  if (auCoarse()) c.facingMode = 'user'; else if (D.cam) c.deviceId = { ideal: D.cam };
  let t = null;
  try { t = (await navigator.mediaDevices.getUserMedia({ video: c })).getVideoTracks()[0]; } catch (e) { CLXP.err = clMediaErr(e, true); CLXP.cam = false; clxPreBtns(); return; }
  if (!clxPreOpen() || !CLXP.cam) { t.stop(); return; }
  clxPreStop('v');
  CLXP.v = t;
  const box = $('#clpre .cl-pv'), v = box.querySelector('video') || clVid(true);
  v.classList.add('cl-mir');
  if (v.parentNode !== box) box.prepend(v);
  v.srcObject = new MediaStream([t]); v.play().catch(() => {});
  clxPreBtns();
}
function clxPreStop(k) {
  if (k === 'a') { if (CLXP.an) { try { CLXP.an.src.disconnect(); } catch (e) {} CLXP.an = null; } if (CLXP.a) { CLXP.a.stop(); CLXP.a = null; } }
  else { if (CLXP.v) { CLXP.v.stop(); CLXP.v = null; } const v = $('#clpre .cl-pv video'); if (v) { v.srcObject = null; v.remove(); } }
}
function clxPreDevs(L) {
  const box = $('#clpre .cl-pds');
  if (!box) return;
  const go = L => {
    if (!clxPreOpen()) return;
    const D = clDev(), cur = { audioinput: CLXP.a && CLXP.a.getSettings().deviceId, videoinput: CLXP.v && CLXP.v.getSettings().deviceId || D.cam, audiooutput: D.spk || 'default' };
    const sel = (kind, k, lab) => { const o = L.filter(d => d.kind === kind && d.deviceId); if (!o.length) return ''; return `<label class="cl-dl"><span>${esc(auT(lab))}</span><select data-clpd="${k}">${o.map((d, i) => `<option value="${esc(d.deviceId)}"${d.deviceId === cur[kind] ? ' selected' : ''}>${esc(d.label || auT(lab) + ' ' + (i + 1))}</option>`).join('')}</select></label>`; };
    const spk = typeof HTMLMediaElement !== 'undefined' && typeof HTMLMediaElement.prototype.setSinkId === 'function';
    const h = sel('audioinput', 'mic', 'Microphone') + (auCoarse() ? '' : sel('videoinput', 'cam', 'Camera')) + (spk ? `<div class="cl-spr">${sel('audiooutput', 'spk', 'Speaker')}${clxTestBtn()}</div>` : `<div class="cl-spr">${clxTestBtn()}</div>`);
    if (box.dataset.h !== h) { box.innerHTML = h; box.dataset.h = h; }
  };
  if (L) go(L); else navigator.mediaDevices.enumerateDevices().then(go).catch(() => {});
}
function clxPreChange(e) {
  const s = e.target.closest && e.target.closest('[data-clpd]');
  if (!s) return false;
  const D = clDev(), k = s.dataset.clpd;
  D[k] = s.value; clDevSave();
  if (k === 'mic') clxPreMic();
  else if (k === 'cam' && CLXP.cam) clxPreCam();
  return true;
}
function clxPreOff() {
  clxPreStop('a'); clxPreStop('v');
  const el = $('#clpre');
  if (el) { vis(el, false); el.innerHTML = ''; }
  CLXP.conv = null;
}
async function clxPreClick(k, b) {
  if (k === 'xjt') { clxTest(); return; }
  if (!clxPreOpen()) return;
  if (k === 'xjc') { clxPreOff(); return; }
  if (k === 'xjm') { CLXP.mic = !CLXP.mic; clxPreBtns(); return; }
  if (k === 'xjv') { CLXP.cam = !CLXP.cam; const D = clDev(); D.pv = CLXP.cam ? 1 : 0; clDevSave(); if (CLXP.cam) { b.disabled = true; await clxPreCam(); b.disabled = false; } else { clxPreStop('v'); clxPreBtns(); } return; }
  if (k === 'xjj') {
    const conv = CLXP.conv, video = !!CLXP.cam, mic = CLXP.mic;
    clxPreOff();
    if (!conv) return;
    const ok = await clStart(conv, { video });
    const C = CLS.call;
    if (ok && !mic && C && !C.dead) clMic(C, false);
  }
}
function clxLvlHtml() { return `<div class="cl-lvl" role="meter" aria-label="${esc(auT('Microphone level'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>`; }
function clxTestBtn() { return `<button class="btn2 cl-tst" type="button" data-cl="xjt">${CLX_ICO.spk}<span>${esc(auT('Test speaker'))}</span></button>`; }
function clxRms(A) {
  try { A.an.getByteTimeDomainData(A.buf); let s = 0; for (let i = 0; i < A.buf.length; i += 2) { const x = (A.buf[i] - 128) / 128; s += x * x; } return Math.sqrt(s / (A.buf.length / 2)); } catch (e) { return 0; }
}
function clxLvl(el, A) {
  const v = Math.min(100, Math.round(clxRms(A) * 420)), i = el.firstChild;
  if (i) i.style.width = v + '%';
  const r = String(Math.round(v / 10) * 10);
  if (el.getAttribute('aria-valuenow') !== r) el.setAttribute('aria-valuenow', r);
  el.dataset.max = Math.max(+el.dataset.max || 0, v);
}
function clxMeterRun() {
  if (CLXP.t) return;
  CLXP.t = setInterval(() => {
    let any = false;
    const pre = clxPreOpen() && $('#clpre .cl-lvl');
    if (pre && CLXP.an) { clxLvl(pre, CLXP.an); any = true; }
    const C = CLS.call, dv = $('#clw .cl-dev .cl-lvl');
    if (dv && !$('#clw .cl-dev').hidden && C && !C.dead && C.an) { clxLvl(dv, C.an); any = true; }
    if (!any && !clxPreOpen() && !(dv && !$('#clw .cl-dev').hidden)) { clearInterval(CLXP.t); CLXP.t = 0; }
  }, 90);
}
function clxTest() {
  const D = clDev();
  let ac = null;
  try { ac = new AudioContext(D.spk && D.spk !== 'default' ? { sinkId: D.spk } : undefined); } catch (e) { try { ac = new AudioContext(); } catch (x) { return; } }
  CLS.tn = (CLS.tn || []).concat('test').slice(-12);
  const t = ac.currentTime + 0.05;
  [523.3, 659.3, 784].forEach((f, i) => clNote(ac, t + i * 0.16, f, 0.3, 0.07));
  setTimeout(() => { try { ac.close(); } catch (e) {} }, 1600);
}
function clxMuted(C) {
  if (C.on.m || !C.an || C.state !== 'live') { C.mh = 0; return; }
  if (clxRms(C.an) > 0.06) C.mh = (C.mh || 0) + 1; else C.mh = Math.max(0, (C.mh || 0) - 0.5);
  if (C.mh >= 2.5 && Date.now() - (C.mhAt || 0) > 30000) { C.mhAt = Date.now(); C.mh = 0; C.mhn = (C.mhn || 0) + 1; clNotice(C, auT('You are muted. Unmute to talk.')); }
}
async function clxDevChange() {
  let L;
  try { L = await navigator.mediaDevices.enumerateDevices(); } catch (e) { return; }
  if (clxPreOpen()) clxPreDevs(L);
  const C = CLS.call;
  if (!C || C.dead || C.state === 'ended') return;
  const D = clDev(), has = (k, id) => L.some(d => d.kind === k && d.deviceId === id);
  const mic = C.loc.mic, mid = mic && mic.getSettings().deviceId;
  if (mic && (mic.readyState === 'ended' || (mid && !has('audioinput', mid)))) {
    const ins = L.filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== mid);
    const to = (D.mic && ins.find(d => d.deviceId === D.mic)) || ins.find(d => d.deviceId === 'default') || ins[0];
    if (to) await clxMicTo(C, to.deviceId, 'lost'); else if (mic.readyState === 'ended') clNotice(C, auT('Your microphone was disconnected.'));
  } else if (mic && D.mic && mid && mid !== D.mic && has('audioinput', D.mic)) await clxMicTo(C, D.mic, 'back');
  const cam = C.loc.cam, cid = cam && cam.getSettings().deviceId;
  if (cam && cid && !auCoarse() && !has('videoinput', cid)) clxCamLost(C, cam);
  if (D.spk && D.spk !== 'default') {
    const ok = has('audiooutput', D.spk), want = ok ? D.spk : '';
    if ((CLXP.sink === null ? D.spk : CLXP.sink) !== want) { document.querySelectorAll('#clau audio').forEach(a => { if (typeof a.setSinkId === 'function') a.setSinkId(want).catch(() => {}); }); clNotice(C, auT(ok ? 'Sound plays on {d} again.' : 'Your speaker was disconnected. Sound now plays on the default speaker.').replace('{d}', (L.find(d => d.deviceId === D.spk) || {}).label || auT('Speaker'))); }
    CLXP.sink = want;
  }
  const p = $('#clw .cl-dev');
  if (p && !p.hidden) clDevShow(true);
}
async function clxMicTo(C, id, why) {
  if (C.micRe) return;
  C.micRe = 1;
  try {
    const au = clxAud();
    au.deviceId = { exact: id };
    const t = (await navigator.mediaDevices.getUserMedia({ audio: au })).getAudioTracks()[0];
    if (C.dead) { t.stop(); return; }
    const old = C.loc.mic;
    C.loc.mic = t; t.enabled = C.on.m; clSend(C, 0, t);
    if (old) old.stop();
    clLevelLocal(C);
    C.micSw = (C.micSw || 0) + 1;
    clNotice(C, auT(why === 'back' ? 'Using {d} again.' : 'Your microphone was disconnected. Now using {d}.').replace('{d}', t.label || auT('Microphone')));
  } catch (e) { if (!C.dead) clNotice(C, clMediaErr(e, false)); }
  finally { C.micRe = 0; }
}
const CLX_RS = [['hear', 'Could not hear'], ['echo', 'Echo'], ['froze', 'Video froze'], ['dropped', 'Call dropped'], ['delay', 'Delay']];
let CLXR = null;
function clxEnd(C, why) {
  if (!C.id || !C.t0 || !C.had || /^(removed|moved|error|busy)$/.test(why)) return;
  const secs = Math.round((Date.now() - C.t0) / 1000);
  if (secs <= 10) return;
  if (CLXR && !CLXR.sent && CLXR.stars) clxRateSend(CLXR);
  const R = CLXR = { id: C.id, why, conv: { kind: C.conv.kind, id: C.conv.id }, video: !!C.video, secs, route: C.rt === 3 ? 'mixed' : C.rt === 2 ? 'relay' : C.rt === 1 ? 'direct' : 'none', rc: C.rc || 0, dev: auCoarse() ? 'phone' : 'desktop', stars: 0, rs: new Set(), sent: false };
  setTimeout(() => clxRateShow(R), 700);
}
function clxRateShow(R) {
  if (CLXR !== R || (CLS.call && !CLS.call.dead)) return;
  const el = clEl('clrate', 'clin cl-rate');
  el.setAttribute('role', 'region'); el.setAttribute('aria-labelledby', 'clrateN');
  el.innerHTML = `<div class="clin-m"><div class="clin-t"><b id="clrateN" aria-live="polite">${esc(auT('How was the call?'))}</b><span>${esc(auT('Your answer helps us make calls better.'))}</span></div><button class="cl-ib" type="button" data-cl="xrx" aria-label="${esc(auT('Skip'))}" title="${esc(auT('Skip'))}">${CLX_ICO.x}</button></div>` +
    `<div class="cl-stars" role="radiogroup" aria-labelledby="clrateN">${[1, 2, 3, 4, 5].map(n => `<button class="cl-star" type="button" role="radio" aria-checked="false" data-cl="xrs" data-n="${n}" aria-label="${esc(auT(n === 1 ? '1 star' : '{n} stars').replace('{n}', n))}" title="${esc(auT(n === 1 ? '1 star' : '{n} stars').replace('{n}', n))}">${CLX_ICO.star}</button>`).join('')}</div>` +
    `<div class="cl-rr" hidden><span>${esc(auT('What went wrong? (optional)'))}</span><div class="cl-chips">${CLX_RS.map(([k, t]) => `<button class="chip" type="button" aria-pressed="false" data-cl="xrr" data-r="${k}">${esc(auT(t))}</button>`).join('')}</div></div>` +
    `<div class="cl-ra">${R.why === 'lost' && R.conv.kind === 'dm' ? `<button class="btn2" type="button" data-cl="xra">${esc(auT('Call again'))}</button>` : ''}<button class="btn2" type="button" data-cl="xrx">${esc(auT('Skip'))}</button><button class="btn2 pri" type="button" data-cl="xrg" hidden>${esc(auT('Send'))}</button></div>`;
  clPlace(); vis(el, true);
  clearTimeout(R.t); R.t = setTimeout(() => { if (CLXR === R) { if (R.stars && !R.sent) clxRateSend(R); clxRateOff(); } }, 30000);
}
function clxRateOff() {
  const el = $('#clrate');
  if (el) { vis(el, false); el.innerHTML = ''; }
  if (CLXR) clearTimeout(CLXR.t);
  CLXR = null;
}
function clxRateSend(R) {
  if (R.sent || !R.stars) return;
  R.sent = true;
  adRpc('call_rate', { p_id: R.id, p_stars: R.stars, p_reasons: R.stars < 5 ? [...R.rs] : [], p_route: R.route, p_reconnects: R.rc, p_device: R.dev }).catch(() => {});
}
function clxRateClick(k, b) {
  const R = CLXR, el = $('#clrate');
  if (!R || !el) { clxRateOff(); return; }
  if (k === 'xrx') { clxRateOff(); return; }
  if (k === 'xra') { const conv = R.conv, video = R.video; if (R.stars) clxRateSend(R); clxRateOff(); clStart(conv, { video }); return; }
  if (k === 'xrs') {
    R.stars = +b.dataset.n || 0;
    el.querySelectorAll('.cl-star').forEach(s => { const n = +s.dataset.n; s.classList.toggle('on', n <= R.stars); s.setAttribute('aria-checked', String(n === R.stars)); });
    if (R.stars === 5) { clxRateDone(R); return; }
    el.querySelector('.cl-rr').hidden = false; el.querySelector('[data-cl="xrg"]').hidden = false;
    clearTimeout(R.t); R.t = setTimeout(() => { if (CLXR === R) { clxRateSend(R); clxRateOff(); } }, 30000);
    return;
  }
  if (k === 'xrr') { const r = b.dataset.r; if (R.rs.has(r)) R.rs.delete(r); else R.rs.add(r); b.setAttribute('aria-pressed', String(R.rs.has(r))); return; }
  if (k === 'xrg') clxRateDone(R);
}
function clxRateDone(R) {
  clxRateSend(R);
  const el = $('#clrate');
  if (el) el.innerHTML = `<div class="clin-m"><div class="clin-t"><b role="status">${esc(auT('Thanks for telling us.'))}</b></div></div>`;
  clearTimeout(R.t); R.t = setTimeout(() => { if (CLXR === R) clxRateOff(); }, 1800);
}
async function clxQualityTile(el, days) {
  if (!el) return false;
  el.innerHTML = '<i class="sk sk-row"></i>';
  let r;
  try { r = await adRpc('admin_call_quality', { p_days: days || 30 }); } catch (e) { el.textContent = auT('Could not load. Check your connection and try again.'); return false; }
  if (!r) return false;
  const n = +r.n || 0, num = v => v == null ? '–' : String(v), kpi = (t, v) => `<div class="sd-kpi"><span>${esc(auT(t))}</span><b>${esc(num(v))}</b></div>`;
  const rmax = Math.max(1, ...CLX_RS.map(([k]) => +(r.reasons || {})[k] || 0)), smax = Math.max(1, ...[1, 2, 3, 4, 5].map(s => +(r.stars || {})[s] || 0));
  const bar = (l, v, max, i, em) => `<div class="sd-bar" style="--w:${(100 * (+v || 0) / max).toFixed(1)}%;--i:${i}"><span class="sd-bl">${esc(l)}</span><b>${esc(num(+v || 0))}</b><em>${esc(em || '')}</em></div>`;
  const pct = v => n ? Math.round(100 * (+v || 0) / n) + ' %' : '';
  const LB = { direct: 'Direct', relay: 'Through the relay', mixed: 'Mixed', none: 'Not connected', desktop: 'Computer', phone: 'Phone', dm: 'Private calls', group: 'Group calls' };
  const grp = (t, L) => (L || []).length ? `<h4 class="clq-h">${esc(auT(t))}</h4><div class="sd-bars">${L.map((x, i) => bar(auT(LB[x.v] || x.v), x.n, n || 1, i, '★ ' + num(x.avg))).join('')}</div>` : '';
  el.innerHTML = `<div class="clq" data-n="${n}"><h3 class="clq-t">${esc(auT('Call quality'))}</h3><p class="clq-d">${esc(auT('"How was the call?" answers, last {n} days.').replace('{n}', r.days || days || 30))}</p>` +
    `<div class="sd-kpis">${kpi('Average rating', r.avg == null ? null : r.avg + ' / 5')}${kpi('Ratings', n)}${kpi('3 stars or fewer', n ? pct(r.low) : null)}${kpi('Average call length', r.secs == null ? null : clDur(+r.secs))}${kpi('Reconnections per call', r.reconnects)}</div>` +
    `<h4 class="clq-h">${esc(auT('Stars'))}</h4><div class="sd-bars">${[5, 4, 3, 2, 1].map((s, i) => bar('★'.repeat(s), (r.stars || {})[s], smax, i, pct((r.stars || {})[s]))).join('')}</div>` +
    `<h4 class="clq-h">${esc(auT('Reasons given'))}</h4><div class="sd-bars">${CLX_RS.map(([k, t], i) => bar(auT(t), (r.reasons || {})[k], rmax, i, pct((r.reasons || {})[k]))).join('')}</div>` +
    grp('By connection route', r.route) + grp('By device', r.device) + grp('By kind of call', r.kind) + `</div>`;
  return true;
}
Ameplay.calls.qualityTile = (el, days) => clxQualityTile(el, days);
const CLXD = { until: 0, at: 0 }, CLX_DNDM = { 'Turned off': 0, 'For 1 hour': 60, 'For 8 hours': 480, 'Until I turn it off': 525600 };
const clxDndOn = () => !!SB.user && CLXD.u === SB.user.id && CLXD.until > Date.now();
function clxQuiet(R) {
  if (!clxDndOn()) return false;
  if (CLS.ring && CLS.ring !== R) clRingStop(CLS.ring.id);
  CLS.ring = R; R.quiet = true;
  CLS.quiet = (CLS.quiet || 0) + 1;
  R.t = setTimeout(() => clRingTimeout(R), R.left);
  return true;
}
function clxDndShow() {
  const on = clxDndOn(), left = CLXD.until - Date.now(), long = on && left > 200 * 864e5, p = S.prefs.p_dnd;
  const v = !on ? 'Turned off' : long ? 'Until I turn it off' : p === 'For 1 hour' || p === 'For 8 hours' ? p : left > 3600e3 ? 'For 8 hours' : 'For 1 hour';
  if (p !== v) { S.prefs.p_dnd = v; save(); }
  document.querySelectorAll('[data-sel="p_dnd"]').forEach(s => { if (s.value !== v) s.value = v; });
  try { ddSync(); } catch (e) {}
  const t = !on ? '' : long ? auT('On until you turn it off.') : auT('On until {t}.').replace('{t}', new Date(CLXD.until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  document.querySelectorAll('.cl-dndu').forEach(e => { if (e.textContent !== t) e.textContent = t; e.hidden = !on; });
  clearTimeout(CLXD.t);
  if (on && !long) CLXD.t = setTimeout(clxDndShow, Math.min(left + 500, 3600e3));
}
async function clxDndSync(set) {
  if (!SB.user) { CLXD.until = 0; clxDndShow(); return; }
  try {
    const r = await adRpc('call_dnd', set === undefined ? {} : { p_minutes: set });
    const u = r && r.until ? Date.parse(r.until) : 0, n = r && r.now ? Date.parse(r.now) : 0;
    CLXD.until = u && n ? Date.now() + (u - n) : 0; CLXD.at = Date.now(); CLXD.u = SB.user && SB.user.id;
  } catch (e) { if (set !== undefined) toast(auT('Could not save. Check your connection and try again.')); }
  clxDndShow();
}
Ameplay.calls.dnd = () => ({ on: clxDndOn(), until: clxDndOn() ? new Date(CLXD.until).toISOString() : null, quiet: CLS.quiet || 0, tone: CLS.tone || '' });
function clxBoot() {
  document.addEventListener('visibilitychange', () => { const C = CLS.call; if (C && !C.dead) clxLocal(C); });
  window.addEventListener('online', clxNetChange);
  try { if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', () => { clearTimeout(CLXP.dc); CLXP.dc = setTimeout(clxDevChange, 400); }); } catch (e) {}
  try { if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', clxNetChange); } catch (e) {}
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('[data-sel="p_dnd"]'); if (s && SB.user && s.value in CLX_DNDM) clxDndSync(CLX_DNDM[s.value]); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && SB.user && Date.now() - CLXD.at > 60000) clxDndSync(); });
}
clxBoot();
