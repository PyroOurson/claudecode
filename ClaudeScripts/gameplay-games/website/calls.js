const CL_SVG = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const CL_ICO = {
  phone: CL_SVG('<path d="M5 4h3.2l1.6 4-2 1.3a10.5 10.5 0 0 0 6.9 6.9l1.3-2 4 1.6V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'),
  video: CL_SVG('<rect x="3" y="6" width="12.5" height="12" rx="2.5"/><path d="m15.5 10.5 5.5-3.2v9.4l-5.5-3.2"/>'),
  videoOff: CL_SVG('<path d="M10 6h3.5a2 2 0 0 1 2 2v3.5M15.5 15.5V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h.5M15.5 10.5l5.5-3.2v9.4l-3-1.8M3 3l18 18"/>'),
  mic: CL_SVG('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>'),
  micOff: CL_SVG('<path d="M15 10V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5M5.5 11a6.5 6.5 0 0 0 10.4 5.2M18.5 11a6.4 6.4 0 0 1-.6 2.7M12 17.5V21M8.5 21h7M3 3l18 18"/>'),
  screen: CL_SVG('<rect x="3" y="4" width="18" height="12.5" rx="2.5"/><path d="M8.5 20.5h7M12 16.5v4M12 13V7.5M9.5 10 12 7.5l2.5 2.5"/>'),
  screenOff: CL_SVG('<rect x="3" y="4" width="18" height="12.5" rx="2.5"/><path d="M8.5 20.5h7M12 16.5v4M9.5 8l5 5M14.5 8l-5 5"/>'),
  flip: CL_SVG('<path d="M4 8.5h2.5L8 6h8l1.5 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><path d="M9 13.5a3 3 0 0 1 5.2-2M15 13.5a3 3 0 0 1-5.2 2M14.5 9.6v2h-2M9.5 17.4v-2h2"/>'),
  gear: CL_SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  end: CL_SVG('<path d="M3.2 14.6c-.6-.6-.6-1.6 0-2.2a12.5 12.5 0 0 1 17.6 0c.6.6.6 1.6 0 2.2l-1.7 1.6-3.6-1.4v-2.6a9.5 9.5 0 0 0-7 0v2.6l-3.6 1.4z"/>'),
  min: CL_SVG('<path d="M6 9l6 6 6-6"/>'),
  max: CL_SVG('<path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/>'),
  chat: CL_SVG('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/>'),
  full: CL_SVG('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>')
};
const CLS = { me: null, call: null, ring: null, ac: null, toneT: 0, tone: '', bc: null, seen: {}, ls: [], last: null, hello: 0, flash: 0, title: '', lvlT: 0, drag: null, ban: null, unOpen: null, dev: null };
const CL_CAP = 8, CL_RING = 30000, CL_ALONE = 180000;
const clSid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), x => (x % 36).toString(36)).join('') + Date.now().toString(36).slice(-4);
const clOk = () => !!(window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.isSecureContext !== false);
const clShareOk = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) && !auCoarse();
const clConvOk = c => !!c && (c.kind === 'dm' || c.kind === 'group') && typeof c.id === 'string' && /^[0-9a-f-]{36}$/i.test(c.id);
const clSame = (a, b) => !!a && !!b && a.kind === b.kind && a.id === b.id;
const clMyName = () => SB.prof && (SB.prof.display_name || SB.prof.username) || auT('You');
const clInit = n => esc(([...String(n || '?').trim()][0] || '?').toUpperCase());
const clClock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(s % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + x : m + ':' + x; };
const clDur = s => s < 60 ? auT('{n} s').replace('{n}', Math.max(1, s)) : s < 3600 ? auT('{n} min').replace('{n}', Math.round(s / 60)) : auT('{h} h {m} min').replace('{h}', Math.floor(s / 3600)).replace('{m}', Math.round(s % 3600 / 60));
const clDev = () => { if (!CLS.dev) { try { CLS.dev = JSON.parse(localStorage.getItem('gameplay:calldev') || '{}') || {}; } catch (e) { CLS.dev = {}; } } return CLS.dev; };
const clDevSave = () => { try { localStorage.setItem('gameplay:calldev', JSON.stringify(CLS.dev || {})); } catch (e) {} };
const clEmit = () => { const a = clActive(); CLS.ls.slice().forEach(f => { try { f(a); } catch (e) {} }); };
function clActive() {
  const C = CLS.call;
  if (!C || C.dead) return null;
  return { id: C.id, conv: { kind: C.conv.kind, id: C.conv.id }, video: C.video, state: C.state, people: [...C.peers.values()].filter(P => P.up).map(P => P.uid), minimised: !!C.mini };
}
function clTitleOf(C) {
  if (C.conv.kind === 'group') { const i = window.Ameplay && Ameplay.chat && Ameplay.chat.info(C.conv); return i && i.title || C.gname || auT('Group call'); }
  const p = C.people[C.conv.id], i = window.Ameplay && Ameplay.chat && Ameplay.chat.info(C.conv);
  return p && p.name || i && i.title || soName(C.conv.id);
}
function clName(C, uid) { const p = C && C.people[uid]; if (p && p.name) return p.name; const f = soFriend(uid); return f ? (f.display_name || f.username) : auT('Someone'); }
function clErrText(e, who) {
  const m = String(e && e.message || '');
  if (/not_friends/.test(m)) return auT('You can only call friends.');
  if (/not_member/.test(m)) return auT('You are not in this group any more.');
  if (/calls_off/.test(m)) return auT('{u} does not take calls.').replace('{u}', who || auT('This player'));
  if (/call_full/.test(m)) return auT('This call is full ({n} people).').replace('{n}', CL_CAP);
  if (/call_removed/.test(m)) return auT('You were removed from this call. You can join again in a few minutes.');
  if (/call_blocked/.test(m)) return auT('Someone in this call has blocked you or is blocked by you.');
  if (/call_ended|no_call/.test(m)) return auT('This call has ended.');
  if (/locked/i.test(m)) return auT('Your account is locked.');
  if (sbLimit(e)) return sbLimitText(e, 'too many calls');
  return auT('Could not connect the call. Check your connection and try again.');
}
function clMediaErr(e, cam) {
  const n = e && e.name || '';
  if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') return cam ? auT('Allow the camera for gameplay in your browser (the icon next to the address bar), then try again.') : auT('Allow the microphone for gameplay in your browser (the icon next to the address bar), then try again.');
  if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return cam ? auT('No camera was found.') : auT('No microphone was found. Plug one in and try again.');
  if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return cam ? auT('Your camera is being used by another app. Close it and try again.') : auT('Your microphone is being used by another app. Close it and try again.');
  return cam ? auT('Your camera could not start.') : auT('Your microphone could not start.');
}

function clAC() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return null;
  if (!CLS.ac) { try { CLS.ac = new A(); } catch (e) { return null; } }
  if (CLS.ac.state === 'suspended') CLS.ac.resume().catch(() => {});
  return CLS.ac;
}
function clNote(ac, t, f, d, g, type) {
  const o = ac.createOscillator(), v = ac.createGain();
  o.type = type || 'sine'; o.frequency.value = f;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + d + 0.05);
}
const CL_TONES = {
  ring: [2600, (ac, t) => [659.3, 830.6, 987.8, 1318.5, 987.8, 1318.5].forEach((f, i) => { clNote(ac, t + i * 0.13, f, 0.42, 0.13); clNote(ac, t + i * 0.13, f * 2, 0.2, 0.025, 'triangle'); })],
  back: [3200, (ac, t) => { clNote(ac, t, 440, 0.9, 0.05); clNote(ac, t, 480, 0.9, 0.04); }],
  busy: [0, (ac, t) => [0, 0.42, 0.84].forEach(d => { clNote(ac, t + d, 480, 0.24, 0.07); clNote(ac, t + d, 620, 0.24, 0.05); })],
  end: [0, (ac, t) => { clNote(ac, t, 659.3, 0.18, 0.08); clNote(ac, t + 0.16, 440, 0.3, 0.08); }],
  join: [0, (ac, t) => { clNote(ac, t, 523.3, 0.14, 0.06); clNote(ac, t + 0.11, 784, 0.22, 0.06); }],
  leave: [0, (ac, t) => { clNote(ac, t, 784, 0.14, 0.05); clNote(ac, t + 0.11, 523.3, 0.22, 0.05); }]
};
function clTone(k) {
  if (k === 'ring' || k === 'back' || !k) clToneStop();
  const T = CL_TONES[k], ac = T && clAC();
  if (!ac) return;
  CLS.tn = (CLS.tn || []).concat(k).slice(-12);
  const play = () => { try { T[1](ac, ac.currentTime + 0.03); } catch (e) {} };
  play();
  if (T[0]) { CLS.tone = k; CLS.toneT = setInterval(play, T[0]); }
}
function clToneStop() { clearInterval(CLS.toneT); CLS.toneT = 0; CLS.tone = ''; }

function clTitleFlash(on, t) {
  clearInterval(CLS.flash); CLS.flash = 0;
  if (CLS.title) { document.title = CLS.title; CLS.title = ''; }
  if (!on) return;
  CLS.title = document.title;
  let k = 0;
  CLS.flash = setInterval(() => { if (!document.hidden) { clTitleFlash(false); return; } document.title = ++k % 2 ? t : CLS.title; }, 1000);
}

function clHost() { try { return soHostEl(); } catch (e) { return document.body; } }
function clPlace() { const h = clHost(); ['#clw', '#clbar', '#clin', '#clau'].forEach(s => { const el = $(s); if (el && el.parentNode !== h) h.append(el); }); }
function clEl(id, cls, tag) {
  let el = document.getElementById(id);
  if (el) return el;
  el = document.createElement(tag || 'div'); el.id = id; el.className = cls; el.hidden = true;
  clHost().append(el);
  ['keydown', 'keyup', 'keypress'].forEach(k => el.addEventListener(k, e => { e.stopPropagation(); if (k === 'keydown' && e.key === 'Escape') clEsc(e); }));
  el.addEventListener('click', clClick);
  el.addEventListener('change', clChange);
  return el;
}
function clEsc(e) {
  const C = CLS.call;
  if (clxEsc(e)) return;
  if ($('#clw .cl-dev') && !$('#clw .cl-dev').hidden) { e.preventDefault(); clDevShow(false); return; }
  if (C && !C.mini && !$('#clw').hidden) { e.preventDefault(); clMini(true); }
}

function clIn(p) {
  if (!p || !SB.user || typeof p.c !== 'string' || !/^[0-9a-f-]{36}$/i.test(p.c)) return;
  const C = CLS.call, mine = C && C.id === p.c;
  if (p.e === 'ring') clRingCheck(p.c);
  else if (p.e === 'stop' || p.e === 'here' || p.e === 'end') clCheck(p.c, p.e);
  else if (p.e === 'declined' || p.e === 'noanswer') { if (mine) clSync(C); }
  if ((p.e === 'live' || p.e === 'end' || p.e === 'ring') && typeof p.g === 'string') clBanner();
}

async function clCheck(id, e) {
  const R0 = CLS.ring, C0 = CLS.call;
  if (!(R0 && R0.id === id) && !(C0 && !C0.dead && C0.id === id)) return;
  let r = null;
  try { r = await adRpc('call_get', { p_id: id }); } catch (x) {}
  if (!r) return;
  if (r.ended || r.me !== 'ringing') clRingStop(id, e === 'end');
  const C = CLS.call;
  if (!C || C.dead || C.id !== id) return;
  if (e === 'here' && r.me === 'in' && r.sid && r.sid !== C.sid) clEnd(C, 'moved', { local: true });
  else if (e === 'end') clSync(C);
}

async function clRingCheck(id) {
  if (CLS.seen[id] || (CLS.ring && CLS.ring.id === id) || (CLS.call && CLS.call.id === id)) return;
  CLS.seen[id] = Date.now();
  let r;
  try { r = await adRpc('call_get', { p_id: id }); } catch (e) { return; }
  if (!r || r.me !== 'ringing' || r.ended || !SB.user) return;
  const by = (r.people || []).find(x => x.id === r.by) || {};
  if (blHas(r.by)) { adRpc('call_decline', { p_id: id }).catch(() => {}); return; }
  const left = CL_RING - Math.max(0, Date.parse(r.now) - Date.parse(r.rang));
  if (left < 2000) return;
  await clxDndSync();
  const conv = r.kind === 'group' ? { kind: 'group', id: r.group } : { kind: 'dm', id: r.by };
  clRingShow({ id, video: !!r.video, conv, by: r.by, name: by.name || by.username || soName(r.by), left });
}
function clRingShow(R) {
  if (clxQuiet(R)) return;
  if (CLS.ring) clRingStop(CLS.ring.id);
  CLS.ring = R;
  const el = clEl('clin', 'clin');
  el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-labelledby', 'clinN'); el.setAttribute('aria-describedby', 'clinS');
  const grp = R.conv.kind === 'group', gi = grp && window.Ameplay && Ameplay.chat && Ameplay.chat.info(R.conv);
  const sub = grp ? auT(R.video ? 'Group video call · {g}' : 'Group voice call · {g}').replace('{g}', gi && gi.title || auT('Group')) : auT(R.video ? 'Incoming video call' : 'Incoming voice call');
  el.innerHTML = `<div class="clin-m"><span class="pic cl-pulse">${clInit(R.name)}</span><div class="clin-t"><b id="clinN" translate="no">${esc(R.name)}</b><span id="clinS">${esc(sub)}</span></div></div><div class="clin-a"><button class="cl-b cl-end" type="button" data-cl="dec" aria-label="${esc(auT('Decline'))}" title="${esc(auT('Decline'))}">${CL_ICO.end}</button><button class="cl-b cl-acc" type="button" data-cl="acc" aria-label="${esc(auT(R.video ? 'Accept video call' : 'Accept'))}" title="${esc(auT('Accept'))}">${R.video ? CL_ICO.video : CL_ICO.phone}</button></div>` + (R.video ? `<button class="cl-novid" type="button" data-cl="accv">${CL_ICO.phone}<span>${esc(auT('Answer without video'))}</span></button>` : '');
  clPlace(); vis(el, true);
  const muted = window.Ameplay && Ameplay.chat && typeof Ameplay.chat.muted === 'function' && Ameplay.chat.muted(R.conv);
  const go = () => { if (CLS.ring === R && !muted && !CLS.call) clTone('ring'); };
  if (document.visibilityState === 'visible') go(); else { R.wait = setTimeout(() => { if (!R.other) go(); }, 450); }
  clBcSay({ r: R.id, v: document.visibilityState === 'visible' ? 1 : 0 });
  clTitleFlash(true, auT('Call from {u}').replace('{u}', R.name));
  R.t = setTimeout(() => clRingTimeout(R), R.left);
  if (!auCoarse()) { const b = el.querySelector('[data-cl="acc"]'); if (b) b.focus({ preventScroll: true }); }
}
function clRingStop(id, missed) {
  const R = CLS.ring;
  if (!R || (id && R.id !== id)) return;
  clearTimeout(R.t); clearTimeout(R.wait);
  CLS.ring = null;
  if (CLS.tone === 'ring') clToneStop();
  clTitleFlash(false);
  const el = $('#clin'); if (el) vis(el, false);
  if (missed && !R.done) clMissed(R);
}
function clMissed(R) {
  try { ntPush({ k: 'call', from: R.by, t: auT(R.video ? 'Missed video call' : 'Missed voice call'), b: R.name, a: R.conv.kind === 'dm' ? { type: 'chat', uid: R.by } : { type: 'chat', k: 'group', gid: R.conv.id } }); } catch (e) {}
}
function clRingTimeout(R) {
  if (CLS.ring !== R) return;
  adRpc('call_decline', { p_id: R.id, p_timeout: true }).catch(() => {});
  clRingStop(R.id, true);
}
async function clAccept(video) {
  const R = CLS.ring;
  if (!R) return;
  R.done = true;
  clRingStop(R.id);
  if (CLS.call) await clEnd(CLS.call, 'hangup', { quiet: true });
  const C = clNew(R.conv, R.video, false);
  C.id = R.id; C.by = R.by; C.people[R.by] = { name: R.name };
  clSet(C, 'connecting');
  if (!(await clMedia(C, video && R.video))) { adRpc('call_decline', { p_id: R.id }).catch(() => {}); return; }
  try {
    const r = await adRpc('call_answer', { p_id: C.id, p_sid: C.sid });
    if (C.dead) { adRpc('call_leave', { p_id: C.id }).catch(() => {}); return; }
    clView(C, r);
  } catch (e) { clEnd(C, 'error', { msg: clErrText(e, R.name), local: true }); return; }
  clJoin(C);
}
async function clDecline() {
  const R = CLS.ring;
  if (!R) return;
  R.done = true;
  clRingStop(R.id);
  try { await adRpc('call_decline', { p_id: R.id }); } catch (e) {}
}

function clNew(conv, video, out) {
  const C = { id: null, key: null, conv: { kind: conv.kind, id: conv.id }, video: !!video, out, state: 'starting', sid: clSid(), ch: null, peers: new Map(), people: {}, loc: { mic: null, cam: null, scr: null, sa: null }, on: { m: true, v: false, s: false }, t0: 0, born: Date.now(), mini: false, dead: false, tm: [], had: false, aloneAt: 0, front: true, gname: '' };
  CLS.call = C;
  clWin(C);
  clEmit();
  return C;
}
function clView(C, r) {
  if (!r) return;
  if (r.key && r.key !== C.key) { const was = C.key; C.key = r.key; if (was && C.ch && !C.dead) clChan(C); }
  if (r.by) C.by = r.by;
  if (typeof r.video === 'boolean' && !C.out) C.video = r.video;
  (r.people || []).forEach(p => { if (p && p.id) C.people[p.id] = { name: p.name || p.username, state: p.state, ack: !!p.ack }; });
  if (r.answered && C.out && !C.t0) C.ans = true;
  if (Array.isArray(r.people) && C.peers) C.peers.forEach(P => { const s = P.uid && C.people[P.uid]; if (s && s.state && s.state !== 'in' && Date.now() - P.born > 8000) clDrop(C, P, true); });
  clxView(C, r);
}
async function clMedia(C, video) {
  const D = clDev();
  try { C.loc.mic = await clxMicGet(D.mic); }
  catch (e) { clEnd(C, 'error', { msg: clMediaErr(e, false), local: true }); return false; }
  if (C.dead) { clStopTracks(C); return false; }
  if (video) { const ok = await clCamOn(C, true); if (!ok && !C.dead) clNotice(C, C.camErr || auT('Your camera could not start.')); }
  clLevelLocal(C);
  clDraw(C);
  return !C.dead;
}
function clCamCons(C) {
  const D = clDev(), n = C.peers.size + 1;
  const v = { width: { ideal: n <= 2 ? 1280 : 640 }, height: { ideal: n <= 2 ? 720 : 360 }, frameRate: { ideal: n <= 4 ? 30 : 15, max: 30 } };
  if (auCoarse()) v.facingMode = C.front ? 'user' : 'environment';
  else if (D.cam) v.deviceId = { ideal: D.cam };
  return v;
}
async function clCamOn(C, quiet) {
  if (C.loc.cam) return true;
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: clCamCons(C) });
    const t = s.getVideoTracks()[0];
    if (C.dead) { t.stop(); return false; }
    C.loc.cam = t; C.on.v = true;
    t.onended = () => clxCamLost(C, t);
    navigator.mediaDevices.enumerateDevices().then(L => { CLS.cams = L.filter(d => d.kind === 'videoinput').length; clDraw(C); }).catch(() => {});
  } catch (e) { C.camErr = clMediaErr(e, true); if (!quiet) clNotice(C, C.camErr); return false; }
  clSend(C, 1, C.loc.cam); clTune(C); clState(C); clDraw(C);
  return true;
}
function clCamOff(C) {
  const t = C.loc.cam;
  C.loc.cam = null; C.on.v = false;
  clSend(C, 1, null);
  if (t) t.stop();
  clState(C); clDraw(C);
}
async function clFlip(C) {
  if (!C.loc.cam) return;
  C.front = !C.front;
  const old = C.loc.cam; C.loc.cam = null; old.onended = null; old.stop();
  if (!(await clCamOn(C))) { C.front = !C.front; await clCamOn(C, true); }
}
function clMic(C, on) {
  C.on.m = on;
  if (C.loc.mic) C.loc.mic.enabled = on;
  clState(C); clDraw(C);
}
async function clShare(C) {
  if (C.loc.scr) { clShareOff(C); return; }
  if (!clShareOk()) { clNotice(C, auT('Screen sharing does not work in this browser.')); return; }
  let s;
  const big = C.peers.size <= 1;
  try { s = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: big ? 30 : 15, max: 30 }, width: { max: big ? 1920 : 1280 }, height: { max: big ? 1080 : 720 } }, audio: true, systemAudio: 'include', selfBrowserSurface: 'exclude', surfaceSwitching: 'include' }); }
  catch (e) { clNotice(C, e && e.name === 'NotAllowedError' ? auT('Screen sharing was cancelled.') : auT('Your screen could not be shared.')); return; }
  if (C.dead) { s.getTracks().forEach(t => t.stop()); return; }
  const v = s.getVideoTracks()[0], a = s.getAudioTracks()[0] || null;
  try { v.contentHint = 'detail'; } catch (e) {}
  C.loc.scr = v; C.loc.sa = a; C.on.s = true;
  v.onended = () => { if (C.loc.scr === v) clShareOff(C); };
  clSend(C, 2, v); clSend(C, 3, a); clTune(C); clState(C); clDraw(C);
}
function clShareOff(C) {
  const v = C.loc.scr, a = C.loc.sa;
  C.loc.scr = C.loc.sa = null; C.on.s = false; C.tab = C.crop = 0;
  document.querySelectorAll('.cl-cap').forEach(e => e.classList.remove('cl-cap'));
  clSend(C, 2, null); clSend(C, 3, null);
  if (v) v.stop(); if (a) a.stop();
  clState(C); clDraw(C);
}
function clLocalTrack(C, i) { return i === 0 ? C.loc.mic : i === 1 ? C.loc.cam : i === 2 ? C.loc.scr : C.loc.sa; }
function clSend(C, i, t) { C.peers.forEach(P => { const x = P.tx && P.tx[i]; if (x) x.sender.replaceTrack(t || null).catch(() => {}); }); }
function clStopTracks(C) { ['mic', 'cam', 'scr', 'sa'].forEach(k => { const t = C.loc[k]; if (t) { t.onended = null; try { t.stop(); } catch (e) {} } }); }
function clTune(C) {
  const n = C.peers.size + 1;
  const cam = n <= 2 ? [1500000, 1, 30] : n <= 4 ? [600000, 1, 24] : n <= 8 ? [300000, 1.5, 15] : [160000, 2, 12];
  const scr = n <= 2 ? [2500000, 30] : [1200000, 15];
  C.peers.forEach(P => {
    if (!P.tx) return;
    const set = (x, f) => { try { const p = x.sender.getParameters(); if (!p.encodings || !p.encodings.length) return; f(p.encodings[0]); x.sender.setParameters(p).catch(() => {}); } catch (e) {} };
    const c = clxLad(P, cam), d = clxLadS(P, scr);
    if (P.tx[0]) clxPrio(P.tx[0], true);
    if (P.tx[1]) set(P.tx[1], e => { e.maxBitrate = c[0]; e.scaleResolutionDownBy = c[1]; e.maxFramerate = c[2]; });
    if (P.tx[2]) set(P.tx[2], e => { e.maxBitrate = d[0]; e.maxFramerate = d[1]; });
  });
  clxTuneTab(C);
}
function clLevelLocal(C) {
  const ac = clAC();
  if (C.an) { try { C.an.src.disconnect(); } catch (e) {} if (C.an.cl) C.an.cl.stop(); C.an = null; }
  if (!ac || !C.loc.mic) return;
  try {
    const cl = C.loc.mic.clone(); cl.enabled = true;
    const src = ac.createMediaStreamSource(new MediaStream([cl])), an = ac.createAnalyser();
    an.fftSize = 512; src.connect(an);
    C.an = { src, an, buf: new Uint8Array(an.fftSize), cl };
  } catch (e) {}
}

async function clStart(conv, o) {
  o = o || {};
  if (!clConvOk(conv)) return false;
  if (!SB.user) { toast(auT('Sign in to call your friends.')); return false; }
  if (!clOk()) { toast(auT('This browser cannot make calls. Try the latest Chrome, Edge, Firefox or Safari.')); return false; }
  if (CLS.call && !CLS.call.dead) { if (clSame(CLS.call.conv, conv)) { clMini(false); return true; } toast(auT('You are already in a call. Hang up first.')); return false; }
  if (CLS.ring) await clDecline();
  const C = clNew(conv, !!o.video, true);
  const who = clTitleOf(C);
  if (!(await clMedia(C, !!o.video))) return false;
  let r;
  try { r = await adRpc('call_start', { p_kind: conv.kind, p_id: conv.id, p_video: !!o.video, p_sid: C.sid }); }
  catch (e) { clEnd(C, 'error', { msg: clErrText(e, who), local: true }); return false; }
  if (C.dead) { if (r && r.id && r.key) adRpc('call_leave', { p_id: r.id }).catch(() => {}); return false; }
  C.id = r && r.id;
  if (!r || !r.id) { clEnd(C, 'error', { msg: clErrText(null), local: true }); return false; }
  if (r.state === 'busy') { clEnd(C, 'busy', { local: true }); return false; }
  if (r.state === 'offline') { clEnd(C, 'offline', { local: true }); return false; }
  if (r.state === 'nobody') { clEnd(C, 'nobody', { local: true }); return false; }
  if (r.state === 'join') {
    C.out = false;
    try { clView(C, await adRpc('call_answer', { p_id: r.id, p_sid: C.sid })); }
    catch (e) { clEnd(C, 'error', { msg: clErrText(e, who), local: true }); return false; }
    clJoin(C);
    return true;
  }
  C.key = r.key; C.by = SB.user.id;
  if (conv.kind === 'dm' && r.sent === false) rtSend(conv.id, { t: 'call', e: 'ring', c: r.id });
  clSet(C, 'calling');
  clTone('back');
  [2500, 9000, 15000].forEach(t => C.tm.push(setTimeout(() => { if (!C.dead && !C.had) clSync(C); }, t)));
  C.tm.push(setTimeout(() => { if (!C.dead && !C.had) clEnd(C, conv.kind === 'dm' ? 'noanswer' : 'nobodyjoined'); }, CL_RING + 2000));
  clJoin(C);
  return true;
}
async function clJoinRunning(conv) {
  if (!clConvOk(conv) || conv.kind !== 'group') return false;
  return clStart(conv, { video: false });
}

async function clJoin(C) {
  if (C.dead || !C.id || !C.key) return;
  if (!(await clChan(C))) return;
  C.tm.push(setInterval(() => clBeat(C), 20000));
  C.tm.push(setInterval(() => clTick(C), 1000));
  C.tm.push(setInterval(() => clxPoll(C), 700));
  clLevels();
}
async function clChan(C) {
  const c0 = SB.c || await sbClient().catch(() => null);
  if (!c0 || C.dead) { if (!C.dead && !C.ch) clEnd(C, 'error', { msg: clErrText(null), local: true }); return false; }
  const top = 'call:' + C.id + ':' + C.key;
  for (const x of c0.getChannels()) if (x.topic === 'realtime:' + top || x.topic.indexOf('realtime:call:' + C.id + ':') === 0) { try { await c0.removeChannel(x); } catch (e) {} }
  if (C.dead) return false;
  const ch = C.ch = c0.channel(top, { config: { private: true, broadcast: { self: false, ack: false }, presence: { key: C.sid } } });
  ch.on('broadcast', { event: 'sd' }, m => clSig(C, 'sd', m && m.payload));
  ch.on('broadcast', { event: 'ic' }, m => clSig(C, 'ic', m && m.payload));
  ch.on('broadcast', { event: 'rq' }, m => clSig(C, 'rq', m && m.payload));
  ch.on('broadcast', { event: 'st' }, m => clSig(C, 'st', m && m.payload));
  ch.on('broadcast', { event: 'bye' }, m => clSig(C, 'bye', m && m.payload));
  ch.on('broadcast', { event: 'sv' }, () => clSync(C));
  ch.on('presence', { event: 'sync' }, () => clRoster(C));
  let tries = 0;
  ch.subscribe(st => {
    if (C.dead || C.ch !== ch) return;
    if (st === 'SUBSCRIBED') { const back = C.joined === false; tries = 0; C.joined = true; clTrack(C, true); if (back) { clSync(C); clDraw(C); } if (C.state === 'connecting' && C.out === false) clDraw(C); }
    else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { C.joined = false; clDraw(C); if (++tries > 6 && !clxUp(C)) clEnd(C, 'lost'); }
  });
  return true;
}
function clSay(C, ev, p) { if (!C.ch || C.dead && ev !== 'bye') return; try { const r = C.ch.send({ type: 'broadcast', event: ev, payload: p }); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
function clTrack(C, now) {
  clearTimeout(C.trT);
  const go = () => { if (C.dead || !C.ch || !C.joined) return; try { const r = C.ch.track({ u: SB.user.id, n: clMyName(), m: C.on.m ? 1 : 0, v: C.on.v ? 1 : 0, s: C.on.s ? 1 : 0, p: C.lp || 0 }); if (r && r.catch) r.catch(() => {}); } catch (e) {} };
  if (now) go(); else C.trT = setTimeout(go, 400);
}
function clState(C) { clSay(C, 'st', { f: C.sid, u: SB.user && SB.user.id, m: C.on.m ? 1 : 0, v: C.on.v ? 1 : 0, s: C.on.s ? 1 : 0, p: C.lp || 0 }); clTrack(C); clEmit(); }
function clRoster(C) {
  if (C.dead || !C.ch) return;
  const st = C.ch.presenceState(), here = new Set();
  for (const k in st) {
    const m = st[k] && st[k][0];
    if (!m || k === C.sid || typeof m.u !== 'string' || m.u === SB.user.id || !/^[a-z0-9]{6,40}$/.test(k) || !clxAllow(C, m.u)) continue;
    here.add(k);
    if (typeof m.n === 'string' && !(C.people[m.u] && C.people[m.u].name)) C.people[m.u] = { name: m.n.slice(0, 40) };
    const P = C.peers.get(k) || clPeer(C, k, m.u);
    P.st = { m: m.m !== 0, v: !!m.v, s: !!m.s, p: (+m.p || 0) & 3 }; P.seen = Date.now();
  }
  C.peers.forEach((P, k) => { if (!here.has(k)) { if (!P.gone) P.gone = Date.now(); } else P.gone = 0; });
  clTune(C); clDraw(C);
}
function clPeer(C, sid, uid) {
  const P = { sid, uid, off: C.sid < sid, st: { m: true, v: false, s: false }, cand: [], tr: [], ms: [], q: Promise.resolve(), up: false, born: Date.now(), ice: '', icq: [], icT: 0 };
  C.peers.set(sid, P);
  P.q = P.q.then(async () => {
    const ice = await netIce().catch(() => [{ urls: ['stun:stun.l.google.com:19302'] }]);
    if (C.dead || C.peers.get(sid) !== P) return;
    const pc = P.pc = new RTCPeerConnection({ iceServers: ice, iceCandidatePoolSize: 2 });
    pc.onicecandidate = e => { if (e.candidate) clIceOut(C, P, e.candidate); };
    pc.ontrack = e => clOnTrack(C, P, e);
    pc.oniceconnectionstatechange = () => clIceState(C, P);
    pc.onconnectionstatechange = () => clIceState(C, P);
    if (P.off) {
      P.tx = ['audio', 'video', 'video', 'audio'].map(k => pc.addTransceiver(k, { direction: 'sendrecv' }));
      for (let i = 0; i < 4; i++) { const t = clLocalTrack(C, i); if (t) await P.tx[i].sender.replaceTrack(t).catch(() => {}); }
      await clOffer(C, P, false);
    } else P.hi = setTimeout(() => { if (!C.dead && P.pc && !P.pc.remoteDescription) clSay(C, 'rq', { f: C.sid, t: sid, u: SB.user.id, n: clMyName(), k: 'hi' }); }, 3000);
  }).catch(e => { try { DIAG.ev('call', { a: 'peer-err', m: String(e && e.message || e).slice(0, 120) }); } catch (x) {} });
  if (C.had && C.state === 'live') clTone('join');
  return P;
}
async function clOffer(C, P, restart) {
  const pc = P.pc;
  if (!pc || C.dead || !P.off) return;
  if (pc.signalingState !== 'stable') { if (restart) P.again = true; else if (pc.localDescription) clSay(C, 'sd', { f: C.sid, t: P.sid, u: SB.user.id, n: clMyName(), d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } }); return; }
  if (restart) P.rs = (P.rs || 0) + 1;
  const o = await pc.createOffer(restart ? { iceRestart: true } : undefined);
  await pc.setLocalDescription(o);
  clSay(C, 'sd', { f: C.sid, t: P.sid, u: SB.user.id, n: clMyName(), d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
}
function clIceOut(C, P, c) {
  P.icq.push(c.toJSON ? c.toJSON() : c);
  if (P.icT) return;
  P.icT = setTimeout(() => { P.icT = 0; const L = P.icq.splice(0, 40); if (L.length) clSay(C, 'ic', { f: C.sid, t: P.sid, u: SB.user.id, c: L }); if (P.icq.length) clIceOut(C, P, P.icq.shift()); }, 120);
}
function clSig(C, ev, p) {
  if (C.dead || !p || typeof p.f !== 'string' || !/^[a-z0-9]{6,40}$/.test(p.f) || p.f === C.sid) return;
  if (ev === 'bye') { const P = C.peers.get(p.f); if (P) clDrop(C, P, true); return; }
  if (ev === 'st') { const P = C.peers.get(p.f); if (P) { P.st = { m: p.m !== 0, v: !!p.v, s: !!p.s, p: (+p.p || 0) & 3 }; clDraw(C); } return; }
  if (p.t !== C.sid || typeof p.u !== 'string' || p.u === SB.user.id || !clxAllow(C, p.u)) return;
  let P = C.peers.get(p.f);
  if (!P) { if (typeof p.n === 'string' && !(C.people[p.u] && C.people[p.u].name)) C.people[p.u] = { name: p.n.slice(0, 40) }; P = clPeer(C, p.f, p.u); }
  P.q = P.q.then(() => clSig1(C, P, ev, p)).catch(e => { try { DIAG.ev('call', { a: 'sig-err', ev, m: String(e && e.message || e).slice(0, 120) }); } catch (x) {} });
}
async function clSig1(C, P, ev, p) {
  const pc = P.pc;
  if (!pc || C.dead) return;
  if (ev === 'sd') {
    const d = p.d;
    if (!d || (d.type !== 'offer' && d.type !== 'answer') || typeof d.sdp !== 'string' || d.sdp.length > 60000) return;
    if (d.type === 'offer') {
      if (P.off) return;
      clearTimeout(P.hi);
      await pc.setRemoteDescription(d);
      if (!P.tx) {
        P.tx = pc.getTransceivers().slice(0, 4);
        for (let i = 0; i < P.tx.length; i++) { try { P.tx[i].direction = 'sendrecv'; } catch (e) {} const t = clLocalTrack(C, i); if (t) await P.tx[i].sender.replaceTrack(t).catch(() => {}); }
      }
      const a = await pc.createAnswer();
      await pc.setLocalDescription(a);
      clSay(C, 'sd', { f: C.sid, t: P.sid, u: SB.user.id, n: clMyName(), d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
    } else {
      if (!P.off || pc.signalingState !== 'have-local-offer') return;
      await pc.setRemoteDescription(d);
      if (P.again) { P.again = false; setTimeout(() => { P.q = P.q.then(() => clOffer(C, P, true)).catch(() => {}); }, 50); }
    }
    const L = P.cand; P.cand = [];
    for (const c of L) await pc.addIceCandidate(c).catch(() => {});
    clTune(C);
  } else if (ev === 'ic') {
    const L = Array.isArray(p.c) ? p.c.slice(0, 60) : [];
    for (const c of L) { if (!c || typeof c !== 'object') continue; if (!pc.remoteDescription) { if (P.cand.length < 120) P.cand.push(c); } else await pc.addIceCandidate(c).catch(() => {}); }
  } else if (ev === 'rq') {
    if (!P.off) return;
    if (p.k === 'ice') await clOffer(C, P, true);
    else if (!P.up) await clOffer(C, P, !!pc.remoteDescription);
  }
}
function clOnTrack(C, P, e) {
  const tx = P.tx || (P.pc ? P.pc.getTransceivers() : []), i = tx.indexOf(e.transceiver);
  if (i < 0 || i > 3) return;
  P.tr[i] = e.track;
  clMedia1(C, P, i, e.track);
}
function clMedia1(C, P, i, t) {
  P.ms[i] = new MediaStream([t]);
  if (i === 0 || i === 3) {
    const box = clEl('clau', 'cl-au'), k = 'cla-' + P.sid + '-' + i;
    let a = document.getElementById(k);
    if (!a) { a = document.createElement('audio'); a.id = k; a.autoplay = true; box.append(a); }
    a.srcObject = P.ms[i];
    const D = clDev();
    if (D.spk && typeof a.setSinkId === 'function') a.setSinkId(D.spk).catch(() => {});
    a.play().catch(() => {});
  } else {
    const v = P['v' + i] || (P['v' + i] = clVid(false));
    v.srcObject = P.ms[i];
    v.play().catch(() => {});
    t.onunmute = () => clDraw(C); t.onmute = () => clDraw(C);
  }
  clDraw(C);
}
function clVid(self) { const v = document.createElement('video'); v.autoplay = true; v.playsInline = true; v.muted = true; v.setAttribute('playsinline', ''); if (self) v.className = 'cl-self'; return v; }
function clIceState(C, P) {
  const pc = P.pc;
  if (!pc || C.dead) return;
  const s = pc.iceConnectionState, cs = pc.connectionState;
  if (s === 'connected' || s === 'completed' || cs === 'connected') {
    if (P.sb) { clDraw(C); return; }
    clearTimeout(P.rt); clearTimeout(P.lost); P.rt = P.lost = 0; P.bad = false; P.rsb = 0;
    if (!P.up) { P.up = true; if (C.had && C.state === 'live') clTone('join'); }
    if (!C.had) { C.had = true; C.t0 = Date.now(); if (CLS.tone === 'back') clToneStop(); }
    clSet(C, 'live');
  } else if (s === 'disconnected' || s === 'failed' || cs === 'failed') {
    P.bad = true;
    clearTimeout(P.rt);
    P.rt = setTimeout(() => clRestart(C, P), s === 'disconnected' ? 2500 : 0);
    if (!P.lost) P.lost = setTimeout(() => clLostPeer(C, P), 25000);
  } else if (s === 'closed') P.bad = true;
  clDraw(C);
}
function clRestart(C, P) {
  if (C.dead || !P.pc || !P.bad) return;
  clxFall(C, P);
  if (P.off) { P.q = P.q.then(() => clOffer(C, P, true)).catch(() => {}); }
  else clSay(C, 'rq', { f: C.sid, t: P.sid, u: SB.user.id, k: 'ice' });
  P.rt = setTimeout(() => clRestart(C, P), 8000);
}
function clLostPeer(C, P) {
  if (C.dead || C.peers.get(P.sid) !== P || !P.bad) return;
  clDrop(C, P, false);
  if (C.conv.kind === 'dm') clEnd(C, 'lost'); else clxLost(C, P);
}
function clDrop(C, P, bye) {
  clearTimeout(P.rt); clearTimeout(P.lost); clearTimeout(P.hi); clearTimeout(P.icT);
  try { if (P.pc) P.pc.close(); } catch (e) {}
  [0, 3].forEach(i => { const a = document.getElementById('cla-' + P.sid + '-' + i); if (a) { a.srcObject = null; a.remove(); } });
  [1, 2].forEach(i => { const v = P['v' + i]; if (v) { v.srcObject = null; v.remove(); } });
  const was = C.peers.get(P.sid) === P && P.up;
  C.peers.delete(P.sid);
  if (C.dead) return;
  if (was) clTone('leave');
  if (bye && C.conv.kind === 'dm' && !C.peers.size) { clEnd(C, P.bad ? 'lost' : 'remote', { local: true }); return; }
  clTune(C); clDraw(C); clEmit();
}
async function clBeat(C) {
  if (C.dead || !C.id) return;
  let r;
  try { r = await adRpc('call_beat', { p_id: C.id }); } catch (e) { return; }
  if (C.dead || !r || r.busy) return;
  clView(C, r);
  if (r.ended) { clEnd(C, C.had ? clxGone(C) : clWhy(C, r), { local: true }); return; }
  if (r.me && r.me !== 'in') {
    try { clView(C, await adRpc('call_answer', { p_id: C.id, p_sid: C.sid })); } catch (e) { clEnd(C, 'lost', { local: true }); }
  }
}
function clWhy(C, r) {
  if (C.conv.kind !== 'dm') { if (C.had) return 'remote'; const O = (r.people || []).filter(p => p.id !== SB.user.id); return O.length && O.every(p => p.state === 'offline' || p.state === 'busy') ? 'nobody' : 'nobodyjoined'; }
  const o = (r.people || []).find(p => p.id !== SB.user.id);
  return !o ? 'remote' : o.state === 'declined' ? 'declined' : o.state === 'busy' ? 'busy' : o.state === 'offline' ? 'offline' : C.had ? 'remote' : 'noanswer';
}
async function clSync(C) {
  if (C.dead || !C.id || C.syncing) return;
  C.syncing = true;
  let r = null;
  try { r = await adRpc('call_get', { p_id: C.id }); } catch (e) {}
  C.syncing = false;
  if (C.dead || !r) return;
  clView(C, r);
  if (r.ended) clEnd(C, C.had ? clxGone(C) : clWhy(C, r), { local: true });
  else if (r.me && r.me !== 'in') clBeat(C);
  else clDraw(C);
}
function clTick(C) {
  if (C.dead) return;
  const n = [...C.peers.values()].filter(P => P.pc && !P.gone).length;
  C.peers.forEach(P => { if (P.gone && Date.now() - P.gone > 6000 && (!P.up || P.bad || (C.joined !== false && Date.now() - P.gone > 20000 && !(P.nw && P.nw.st === 0 && P.nw.t > P.gone)))) clDrop(C, P, true); });
  if (C.conv.kind === 'group' && C.had) { if (!n) { if (!C.aloneAt) C.aloneAt = Date.now(); else if (Date.now() - C.aloneAt > CL_ALONE) clEnd(C, 'alone'); } else C.aloneAt = 0; }
  clStatus(C);
}
function clLevels() {
  if (CLS.lvlT) return;
  CLS.lvlT = setInterval(() => {
    const C = CLS.call;
    if (!C || C.dead) { clearInterval(CLS.lvlT); CLS.lvlT = 0; return; }
    const spk = {};
    if (C.an && C.on.m) { C.an.an.getByteTimeDomainData(C.an.buf); let s = 0; for (let i = 0; i < C.an.buf.length; i += 4) { const x = (C.an.buf[i] - 128) / 128; s += x * x; } spk[C.sid] = Math.sqrt(s / (C.an.buf.length / 4)) > 0.035; }
    C.peers.forEach(P => { let l = 0; try { const r = P.tx && P.tx[0] && P.tx[0].receiver.getSynchronizationSources(); if (r && r[0] && Date.now() - r[0].timestamp < 1000) l = r[0].audioLevel || 0; } catch (e) {} spk[P.sid] = P.st.m && l > 0.03; });
    document.querySelectorAll('#clw .cl-t[data-sid]').forEach(t => t.classList.toggle('spk', !!spk[t.dataset.sid]));
    const b = $('#clbar'); if (b) b.classList.toggle('spk', Object.keys(spk).some(k => k !== C.sid && spk[k]));
  }, 220);
}

const CL_END = { busy: '{u} is on another call.', offline: '{u} is offline. They will see a missed call.', nobody: 'No one in this group can answer right now.', noanswer: 'No answer.', nobodyjoined: 'No one joined the call.', declined: '{u} declined the call.', lost: 'The call ended: the connection was lost.', moved: 'The call continued on another device.', alone: 'Everyone else left the call.', remote: 'Call ended', hangup: 'Call ended' };
async function clEnd(C, why, o) {
  o = o || {};
  if (!C || C.dead) return;
  C.dead = true;
  C.tm.forEach(t => { clearTimeout(t); clearInterval(t); });
  clearTimeout(C.trT);
  if (CLS.tone === 'back') clToneStop();
  if (C.ch) { clSay(C, 'bye', { f: C.sid }); const ch = C.ch; setTimeout(() => { try { ch.untrack(); } catch (e) {} try { const N = CLS.call; if (!(N && N !== C && N.ch && N.ch.topic === ch.topic)) (SB.c || { removeChannel() {} }).removeChannel(ch); } catch (e) {} }, 300); }
  if (C.id && why !== 'moved') { if (o.unload) sbRest('rpc/call_leave', { method: 'POST', body: { p_id: C.id }, keep: true }).catch(() => {}); else adRpc('call_leave', { p_id: C.id }).catch(() => {}); }
  [...C.peers.values()].forEach(P => { try { clDrop(C, P, false); } catch (e) {} });
  clStopTracks(C);
  if (C.an) { try { C.an.src.disconnect(); } catch (e) {} if (C.an.cl) C.an.cl.stop(); C.an = null; }
  CLS.last = { tracks: ['mic', 'cam', 'scr', 'sa'].map(k => C.loc[k]).filter(Boolean), why, secs: C.t0 ? Math.round((Date.now() - C.t0) / 1000) : 0 };
  if (o.unload) { CLS.call = null; return; }
  if (why === 'busy') clTone('busy'); else if (!o.quiet) clTone('end');
  const who = C.conv.kind === 'dm' ? clTitleOf(C) : '';
  const msg = o.msg || auT(CL_END[why] || 'Call ended').replace('{u}', who) + (C.t0 && (why === 'hangup' || why === 'remote') ? ' · ' + clClock(Date.now() - C.t0) : '');
  C.state = 'ended'; C.endMsg = msg;
  if (CLS.last) CLS.last.msg = msg;
  if (!o.quiet) clxEnd(C, why);
  clEmit();
  const w = $('#clw');
  if (o.quiet || !w) { clGone(C); return; }
  if (C.mini) { toast(msg); clGone(C); return; }
  clDraw(C);
  setTimeout(() => clGone(C), o.msg || (why !== 'hangup' && why !== 'remote') ? 4200 : 1800);
}
function clGone(C) {
  if (CLS.call !== C) return;
  CLS.call = null;
  ['#clw', '#clbar'].forEach(s => { const el = $(s); if (el) vis(el, false); });
  document.body.classList.remove('cl-open');
  clEmit(); clBanner(); clHead();
}
function clSet(C, s) { if (C.dead || C.state === s) return; C.state = s; clStatus(C); clEmit(); clHead(); }
function clStatus(C) {
  const bad = C.state === 'live' && ([...C.peers.values()].some(P => P.bad) || navigator.onLine === false || C.joined === false);
  const t = C.state === 'ended' ? C.endMsg : C.state === 'starting' ? auT('Starting…') : C.state === 'calling' ? (C.conv.kind === 'group' ? auT('Ringing the group…') : Object.keys(C.people).some(k => k !== SB.user.id && C.people[k].state === 'in') ? auT('Connecting…') : Object.keys(C.people).some(k => k !== SB.user.id && C.people[k].ack) ? auT('Ringing…') : auT('Calling…')) : C.state === 'connecting' ? auT('Connecting…') : bad ? auT('Reconnecting…') : C.t0 ? clClock(Date.now() - C.t0) : auT('Connecting…');
  document.querySelectorAll('#clw .cl-st, #clbar .cl-st').forEach(e => { if (e.textContent !== t) e.textContent = t; });
  const w = $('#clw'); if (w) w.classList.toggle('cl-bad', bad);
}
function clNotice(C, m) {
  if (!m) return;
  const n = $('#clw .cl-note');
  if (!n || C.mini || $('#clw').hidden) { toast(m); return; }
  n.textContent = m; n.hidden = false;
  clearTimeout(C.noteT); C.noteT = setTimeout(() => { n.hidden = true; }, 6000);
}

function clWin(C) {
  const w = clEl('clw', 'clw');
  w.setAttribute('role', 'dialog');
  const share = clShareOk() ? `<button class="cl-b" type="button" data-cl="scr">${CL_ICO.screen}</button>` : '';
  w.innerHTML = `<div class="cl-hd"><span class="pic cl-hp"></span><div class="cl-ht"><b translate="no"></b><span class="cl-st" aria-live="polite"></span></div><button class="cl-ib" type="button" data-cl="chat" aria-label="${esc(auT('Open the chat'))}" title="${esc(auT('Open the chat'))}">${CL_ICO.chat}</button><button class="cl-ib" type="button" data-cl="min" aria-label="${esc(auT('Minimise the call'))}" title="${esc(auT('Minimise the call'))}">${CL_ICO.min}</button></div>` +
    `<div class="cl-stage"><div class="cl-big"></div><div class="cl-grid"></div><div class="cl-end-m" hidden></div><div class="note cl-note" role="status" hidden></div></div>` +
    `<div class="cl-ctl"><button class="cl-b" type="button" data-cl="mic"></button><button class="cl-b" type="button" data-cl="cam"></button>${share}<button class="cl-b" type="button" data-cl="flip" aria-label="${esc(auT('Switch camera'))}" title="${esc(auT('Switch camera'))}" hidden>${CL_ICO.flip}</button>${clxCtl(C)}<button class="cl-b" type="button" data-cl="dev" aria-label="${esc(auT('Microphone, camera and speaker'))}" title="${esc(auT('Microphone, camera and speaker'))}" aria-expanded="false">${CL_ICO.gear}</button><button class="cl-b cl-end" type="button" data-cl="end" aria-label="${esc(auT('Hang up'))}" title="${esc(auT('Hang up'))}">${CL_ICO.end}</button></div>` +
    `<div class="cl-dev" hidden></div>`;
  const b = clEl('clbar', 'clbar');
  b.setAttribute('role', 'region');
  b.innerHTML = `<button class="cl-bx" type="button" data-cl="max" aria-label="${esc(auT('Open the call'))}" title="${esc(auT('Open the call'))}"><span class="pic"></span><span class="cl-bt"><b translate="no"></b><small class="cl-st"></small></span></button><button class="cl-b sm" type="button" data-cl="mic"></button><button class="cl-b sm cl-end" type="button" data-cl="end" aria-label="${esc(auT('Hang up'))}" title="${esc(auT('Hang up'))}">${CL_ICO.end}</button>`;
  clDragInit(b);
  clPlace();
  vis(b, false);
  vis(w, true);
  document.body.classList.add('cl-open');
  clDraw(C);
}
function clMini(on) {
  const C = CLS.call;
  if (!C) return;
  C.mini = on;
  const w = $('#clw'), b = $('#clbar');
  clPlace();
  if (w) vis(w, !on);
  if (b) { vis(b, on); clDragApply(b); }
  document.body.classList.toggle('cl-open', !on);
  if (on) clDevShow(false);
  clDraw(C); clEmit();
  const f = on ? b && b.querySelector('[data-cl="max"]') : w && w.querySelector('[data-cl="min"]');
  if (f && !auCoarse()) f.focus({ preventScroll: true });
}
function clTile(C, sid, name, self) {
  const g = $('#clw .cl-grid');
  let t = g.querySelector(`.cl-t[data-sid="${CSS.escape(sid)}"]`);
  if (!t) {
    t = document.createElement('div'); t.className = 'cl-t' + (self ? ' me' : ''); t.dataset.sid = sid;
    t.innerHTML = `<span class="pic"></span><span class="cl-tn"><i class="cl-mo" hidden>${CL_ICO.micOff}</i><b translate="no"></b></span><span class="cl-tq" hidden></span>`;
    g.append(t);
  }
  const b = t.querySelector('.cl-tn b'), lab = self ? auT('You') : name;
  if (b.textContent !== lab) { b.textContent = lab; t.querySelector('.pic').innerHTML = clInit(name); t.setAttribute('aria-label', lab); }
  return t;
}
function clDraw(C) {
  const w = $('#clw');
  if (!w || CLS.call !== C) return;
  const title = clTitleOf(C), grp = C.conv.kind === 'group';
  w.setAttribute('aria-label', auT(grp ? 'Group call · {g}' : 'Call with {u}').replace('{g}', title).replace('{u}', title));
  const hb = w.querySelector('.cl-ht b'); if (hb.textContent !== title) { hb.textContent = title; w.querySelector('.cl-hp').innerHTML = clInit(title); }
  const bar = $('#clbar');
  if (bar) { const bb = bar.querySelector('.cl-bt b'); if (bb.textContent !== title) { bb.textContent = title; bar.querySelector('.pic').innerHTML = clInit(title); } bar.setAttribute('aria-label', auT('Call with {u}').replace('{u}', title)); }
  const live = [...C.peers.values()].filter(P => P.pc && !P.gone);
  const me = { sid: C.sid, uid: SB.user ? SB.user.id : '', st: C.on, self: true };
  const all = [me].concat(live.map(P => ({ sid: P.sid, uid: P.uid, st: P.st, P })));
  const sharer = live.find(P => P.st.s && P.tr[2]) || (C.on.s ? me : null);
  const keep = new Set(all.map(x => x.sid));
  w.querySelectorAll('.cl-grid .cl-t').forEach(t => { if (!keep.has(t.dataset.sid)) t.remove(); });
  let anyVid = false;
  all.forEach(x => {
    const t = clTile(C, x.sid, x.self ? clMyName() : clName(C, x.uid), x.self);
    let v = null;
    if (x.self) { if (C.loc.cam) { v = C.sv || (C.sv = clVid(true)); if (v.srcObject !== C.camS || !C.camS || C.camS.getVideoTracks()[0] !== C.loc.cam) { C.camS = new MediaStream([C.loc.cam]); v.srcObject = C.camS; v.play().catch(() => {}); } v.classList.toggle('cl-mir', C.front || !auCoarse()); } }
    else if (x.st.v && x.P.v1 && clxCamLive(C, x.P)) v = x.P.v1;
    const cur = t.querySelector('video');
    if (cur && cur !== v) cur.remove();
    if (v && v.parentNode !== t) t.prepend(v);
    t.classList.toggle('vid', !!v); if (v) anyVid = true;
    t.querySelector('.cl-mo').hidden = x.st.m !== false;
    const q = t.querySelector('.cl-tq'), wait = !x.self && x.P && (!x.P.up || x.P.bad);
    q.hidden = !wait; if (wait) { const s = x.P.bad ? auT('Reconnecting…') : auT('Connecting…'); if (q.textContent !== s) q.textContent = s; }
    clxTile(C, t, x);
  });
  const big = w.querySelector('.cl-big');
  if (sharer) {
    const v = sharer.self ? null : sharer.v2 || null;
    if (sharer.self) { if (!big.querySelector('.cl-me-share')) big.innerHTML = `<div class="cl-me-share">${CL_ICO.screen}<b>${esc(auT(C.tab === 1 ? 'You are sharing this tab' : 'You are sharing your screen'))}</b><button class="btn2" type="button" data-cl="scr">${esc(auT('Stop sharing'))}</button></div>`; }
    else { if (v && v.parentNode !== big) { big.innerHTML = ''; big.append(v); big.insertAdjacentHTML('beforeend', `<span class="cl-bn" translate="no">${esc(auT('{u} is sharing').replace('{u}', clName(C, sharer.uid)))}</span><button class="cl-fs" type="button" data-cl="fs" aria-label="${esc(auT('Full screen'))}" title="${esc(auT('Full screen'))}">${CL_ICO.full}</button>`); } }
  } else if (big.childNodes.length) { const v = big.querySelector('video'); if (v) v.remove(); big.innerHTML = ''; }
  clxBig(C, big, sharer);
  const n = all.length, lay = sharer ? 'share' : n === 2 && anyVid ? 'duo' : 'grid';
  const stg = w.querySelector('.cl-stage');
  stg.dataset.lay = lay;
  const wide = stg.clientWidth >= stg.clientHeight * 0.9, cols = lay === 'grid' ? (n <= 1 ? 1 : n === 2 ? (wide ? 2 : 1) : n <= 4 ? 2 : n <= 9 ? 3 : 4) : 1;
  stg.style.setProperty('--cols', cols); stg.style.setProperty('--rows', Math.ceil(n / cols));
  const e = w.querySelector('.cl-end-m'), ended = C.state === 'ended';
  e.hidden = !ended; if (ended && e.textContent !== C.endMsg) e.textContent = C.endMsg;
  w.classList.toggle('cl-ended', ended);
  const set = (sel, on, ico, offIco, lab, offLab) => document.querySelectorAll(sel).forEach(bt => { bt.innerHTML = on ? ico : offIco; bt.setAttribute('aria-pressed', String(!on)); bt.classList.toggle('off', !on); const l = auTc('call', on ? lab : offLab); bt.setAttribute('aria-label', l); bt.title = l; bt.disabled = ended; });
  set('#clw [data-cl="mic"], #clbar [data-cl="mic"]', C.on.m, CL_ICO.mic, CL_ICO.micOff, 'Mute', 'Unmute');
  set('#clw .cl-ctl [data-cl="cam"]', C.on.v, CL_ICO.video, CL_ICO.videoOff, 'Turn camera off', 'Turn camera on');
  const sc = w.querySelector('.cl-ctl [data-cl="scr"]');
  if (sc) { sc.innerHTML = C.on.s ? CL_ICO.screenOff : CL_ICO.screen; sc.classList.toggle('on', C.on.s); sc.setAttribute('aria-pressed', String(C.on.s)); const l = auT(C.on.s ? 'Stop sharing' : 'Share your screen'); sc.setAttribute('aria-label', l); sc.title = l; sc.disabled = ended; }
  const fl = w.querySelector('[data-cl="flip"]'); fl.hidden = !(C.loc.cam && auCoarse() && CLS.cams > 1);
  w.querySelector('[data-cl="end"]').disabled = ended;
  clxPanel(C);
  clStatus(C);
  cwDraw(C);
}
function clDevShow(on) {
  const C = CLS.call, p = $('#clw .cl-dev'), b = $('#clw [data-cl="dev"]');
  if (!p) return;
  if (b) b.setAttribute('aria-expanded', String(!!on));
  if (!on) { p.hidden = true; return; }
  p.hidden = false;
  p.innerHTML = `<b>${esc(auT('Devices'))}</b><i class="sk sk-row"></i>`;
  navigator.mediaDevices.enumerateDevices().then(L => {
    if (!C || C.dead || p.hidden) return;
    const D = clDev(), cur = { audioinput: C.loc.mic && C.loc.mic.getSettings().deviceId, videoinput: C.loc.cam && C.loc.cam.getSettings().deviceId, audiooutput: D.spk || 'default' };
    CLS.cams = L.filter(d => d.kind === 'videoinput').length;
    const sel = (kind, k, lab) => { const o = L.filter(d => d.kind === kind && d.deviceId); if (!o.length) return ''; return `<label class="cl-dl"><span>${esc(auT(lab))}</span><select data-cld="${k}">${o.map((d, i) => `<option value="${esc(d.deviceId)}"${d.deviceId === cur[kind] ? ' selected' : ''}>${esc(d.label || auT(lab) + ' ' + (i + 1))}</option>`).join('')}</select></label>`; };
    const spk = typeof HTMLMediaElement !== 'undefined' && typeof HTMLMediaElement.prototype.setSinkId === 'function';
    p.innerHTML = `<b>${esc(auT('Devices'))}</b>` + sel('audioinput', 'mic', 'Microphone') + clxLvlHtml() + sel('videoinput', 'cam', 'Camera') + (spk ? sel('audiooutput', 'spk', 'Speaker') : '') + clxTestBtn() + `<button class="btn2" type="button" data-cl="devx">${esc(auT('Done'))}</button>`;
    clxMeterRun();
  }).catch(() => { p.hidden = true; });
}
async function clChange(e) {
  if (clxPreChange(e)) return;
  const s = e.target.closest && e.target.closest('[data-cld]'), C = CLS.call;
  if (!s || !C || C.dead) return;
  const D = clDev(), k = s.dataset.cld, id = s.value;
  D[k] = id; clDevSave();
  if (k === 'spk') { document.querySelectorAll('#clau audio').forEach(a => { if (typeof a.setSinkId === 'function') a.setSinkId(id).catch(() => {}); }); return; }
  if (k === 'mic') {
    try { const t = (await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: id }, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })).getAudioTracks()[0]; if (C.dead) { t.stop(); return; } const old = C.loc.mic; C.loc.mic = t; t.enabled = C.on.m; clSend(C, 0, t); if (old) old.stop(); if (C.an) { try { C.an.src.disconnect(); } catch (x) {} } clLevelLocal(C); }
    catch (x) { clNotice(C, clMediaErr(x, false)); }
    return;
  }
  if (k === 'cam' && C.loc.cam) { const old = C.loc.cam; C.loc.cam = null; old.onended = null; old.stop(); if (!(await clCamOn(C))) clCamOff(C); }
}
async function clClick(e) {
  const b = e.target.closest('[data-cl]');
  if (!b) return;
  e.stopPropagation();
  const k = b.dataset.cl, C = CLS.call;
  if (k[0] === 'x' && (k[1] === 'j' || k[1] === 'r')) return k[1] === 'r' ? clxRateClick(k, b) : clxPreClick(k, b);
  if (k === 'acc') return clAccept(true);
  if (k === 'accv') return clAccept(false);
  if (k === 'dec') return clDecline();
  if (!C || C.dead) return;
  if (k === 'end') clEnd(C, 'hangup');
  else if (k === 'mic') clMic(C, !C.on.m);
  else if (k === 'cam') { if (C.loc.cam) clCamOff(C); else { b.disabled = true; await clCamOn(C); b.disabled = false; } }
  else if (k === 'scr') clShare(C);
  else if (k === 'flip') clFlip(C);
  else if (k === 'min') clMini(true);
  else if (k === 'max') { if (CLS.drag && CLS.drag.moved) return; clMini(false); }
  else if (k === 'dev') clDevShow($('#clw .cl-dev').hidden);
  else if (k === 'devx') clDevShow(false);
  else if (k === 'chat') { clMini(true); if (window.Ameplay && Ameplay.chat) Ameplay.chat.open(C.conv); }
  else if (k[0] === 'x') clxClick(k, b, C);
  else if (k === 'fs') { const big = $('#clw .cl-big'), rq = big && (big.requestFullscreen || big.webkitRequestFullscreen); if (document.fullscreenElement === big) document.exitFullscreen().catch(() => {}); else if (rq) Promise.resolve(rq.call(big)).catch(() => {}); }
}
function clDragInit(b) { cwBubInit(b); }
function clDragTo(b, x, y) { cwPut(b, x, y); }
function clDragApply(b) { cwBubPlace(b); }

const CW_ICO = {
  maxi: CL_SVG('<rect x="4.5" y="4.5" width="15" height="15" rx="3"/>'),
  rest: CL_SVG('<rect x="4" y="8.5" width="11.5" height="11.5" rx="2.5"/><path d="M8.5 8.5V6.5a2.5 2.5 0 0 1 2.5-2.5h6.5A2.5 2.5 0 0 1 20 6.5V13a2.5 2.5 0 0 1-2.5 2.5h-2"/>'),
  grid: CL_SVG('<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2"/><rect x="13" y="13" width="7.5" height="7.5" rx="2"/>'),
  spk: CL_SVG('<rect x="3" y="3.5" width="18" height="12" rx="2.5"/><rect x="3" y="18" width="5" height="3" rx="1"/><rect x="9.5" y="18" width="5" height="3" rx="1"/><rect x="16" y="18" width="5" height="3" rx="1"/>'),
  pin: CL_SVG('<path d="M9.5 3.5h5l-.8 5.2 3.3 3.1v2.2H7v-2.2l3.3-3.1zM12 14v6.5"/>'),
  pip: CL_SVG('<rect x="3" y="5" width="18" height="14" rx="2.5"/><rect x="11.5" y="11" width="7" height="5.5" rx="1.2"/>'),
  more: CL_SVG('<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>'),
  self: CL_SVG('<circle cx="12" cy="9" r="3.5"/><path d="M5.5 19.5a6.5 6.5 0 0 1 13 0"/>'),
  fsx: CL_SVG('<path d="M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5"/>'),
  wave: CL_SVG('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>')
};
const CW = { g: null, r: null, B: null, max: false, lay: 'auto', noself: false, pin: '', spk: '', spkAt: 0, d: null, raf: 0, key: '', gk: '', auto: false, self: false, mini: null, n: 0, cols: 0, rows: 0, ov: '', fit: null, S: null, pip: '', pw: null, pv: null, pcv: null, pcs: null, tSpk: 0, who: '' };
const CW_M = 8, CW_SNAP = 16, CW_MINW = 360, CW_MINH = 300;
const cwMq = window.matchMedia ? matchMedia('(max-width:760px), (pointer:coarse) and (max-height:500px)') : null;
const cwLq = window.matchMedia ? matchMedia('(pointer:coarse) and (orientation:landscape) and (max-height:500px)') : null;
const cwCq = window.matchMedia ? matchMedia('(pointer:coarse)') : null;
const cwPhone = () => !!(cwMq && cwMq.matches);
const cwCoarse = () => !!(cwCq && cwCq.matches);
const cwFsOn = () => { const f = document.fullscreenElement; return !!f && f.id === 'cwfs'; };
const cw01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const CW_S0 = { t: 0, r: 0, b: 0, l: 0 };
function cwSafe() {
  if (CW.S) return CW.S;
  let p = $('#cwsa');
  if (!p) { p = document.createElement('div'); p.id = 'cwsa'; p.setAttribute('aria-hidden', 'true'); document.body.append(p); }
  const cs = getComputedStyle(p), f = v => parseFloat(v) || 0;
  CW.S = { t: f(cs.paddingTop), r: f(cs.paddingRight), b: f(cs.paddingBottom), l: f(cs.paddingLeft) };
  return CW.S;
}
function cwLoad() {
  if (CW.g) return CW.g;
  let s = null;
  try { s = JSON.parse(localStorage.getItem('gameplay:callwin') || 'null'); } catch (e) {}
  s = s && typeof s === 'object' ? s : {};
  const n = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
  CW.g = { w: n(s.w, 0), h: n(s.h, 0), px: cw01(n(s.px, 0.5)), py: cw01(n(s.py, 0.5)), bx: n(s.bx, -1), by: n(s.by, -1), gx: n(s.gx, -1), gy: n(s.gy, -1) };
  CW.max = s.max === 1; CW.lay = s.lay === 'grid' || s.lay === 'spk' ? s.lay : 'auto'; CW.noself = s.ns === 1;
  return CW.g;
}
function cwSave() {
  const g = cwLoad(), f = v => Math.round(v * 10000) / 10000;
  try { localStorage.setItem('gameplay:callwin', JSON.stringify({ w: g.w, h: g.h, px: f(g.px), py: f(g.py), bx: g.bx < 0 ? -1 : f(g.bx), by: g.by < 0 ? -1 : f(g.by), gx: g.gx < 0 ? -1 : f(g.gx), gy: g.gy < 0 ? -1 : f(g.gy), max: CW.max ? 1 : 0, lay: CW.lay, ns: CW.noself ? 1 : 0 })); } catch (e) {}
}
function cwBox() {
  const h = clHost(), d = document.documentElement;
  if (h === document.body || h === d) return { w: d.clientWidth || innerWidth, h: d.clientHeight || innerHeight };
  return { w: h.clientWidth || innerWidth, h: h.clientHeight || innerHeight };
}
function cwRect(B) {
  const g = cwLoad(), r = CW.r || (CW.r = { x: 0, y: 0, w: 0, h: 0 });
  if (CW.max) { r.x = 0; r.y = 0; r.w = B.w; r.h = B.h; return r; }
  const aw = B.w - 2 * CW_M, ah = B.h - 2 * CW_M;
  r.w = Math.round(Math.max(Math.min(CW_MINW, aw), Math.min(g.w || Math.min(980, B.w - 32), aw)));
  r.h = Math.round(Math.max(Math.min(CW_MINH, ah), Math.min(g.h || Math.min(680, B.h - 100), ah)));
  r.x = Math.round(CW_M + Math.max(0, aw - r.w) * g.px);
  r.y = Math.round(CW_M + Math.max(0, ah - r.h) * g.py);
  const ch = !g.w && document.body.classList.contains('chat-open') && clHost() === document.body ? $('#chat') : null, L = ch && !ch.hidden ? ch.getBoundingClientRect().left - 12 : 0;
  if (L > 0 && r.x + r.w > L && L - 2 * CW_M >= CW_MINW) { r.w = Math.round(Math.min(r.w, L - 2 * CW_M)); r.x = Math.round(CW_M + Math.max(0, L - 2 * CW_M - r.w) * g.px); }
  return r;
}
function cwPut(el, x, y, w, h) {
  let k = el._cwk;
  if (k === undefined) {
    k = null;
    try { if (el.attributeStyleMap && window.CSSTranslate && window.CSSTransformValue && window.CSS && CSS.px) { k = { x: CSS.px(0), y: CSS.px(0), w: CSS.px(0), h: CSS.px(0) }; k.t = new CSSTransformValue([new CSSTranslate(k.x, k.y)]); } } catch (e) { k = null; }
    el._cwk = k;
  }
  if (k) {
    k.x.value = x; k.y.value = y; el.attributeStyleMap.set('transform', k.t);
    if (w) { k.w.value = w; k.h.value = h; el.attributeStyleMap.set('width', k.w); el.attributeStyleMap.set('height', k.h); }
  } else {
    el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (w) { el.style.width = w + 'px'; el.style.height = h + 'px'; }
  }
}
function cwUnput(el) { ['transform', 'width', 'height', 'transition'].forEach(p => el.style.removeProperty(p)); }
function cwApply() {
  const w = $('#clw'), C = CLS.call;
  if (!w || !C || CW.d && CW.d.moved && CW.d.el === w) return;
  const ph = cwPhone(), fs = cwFsOn();
  w.classList.toggle('cw-sheet', ph && !fs);
  w.classList.toggle('cw-land', ph && !fs && !!(cwLq && cwLq.matches));
  w.classList.toggle('cw-max', !ph && (CW.max || fs));
  w.classList.toggle('cw-fs', fs);
  if (ph || fs) { if (CW.key) { cwUnput(w); CW.key = ''; } }
  else {
    const B = CW.B = cwBox(), r = cwRect(B), key = r.x + ',' + r.y + ',' + r.w + ',' + r.h;
    if (key !== CW.key) { CW.key = key; cwPut(w, r.x, r.y, r.w, r.h); }
  }
  if (!w.hidden) { cwFlow(); cwFit(); }
}
function cwFlow(sw, sh) {
  const w = $('#clw'), stg = w && w.querySelector('.cl-stage');
  if (!stg || stg.dataset.lay !== 'grid') return;
  if (sw === undefined) { sw = stg.clientWidth; sh = stg.clientHeight; }
  const ph = w.classList.contains('cw-sheet'), pad = ph ? 16 : 24, gap = ph ? 8 : 10, W = sw - pad, H = sh - pad, n = Math.max(1, CW.n);
  let best = 1, bw = 0;
  for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), tw = Math.min((W - (c - 1) * gap) / c, (H - (r - 1) * gap) / r * 16 / 9); if (tw > bw + 0.5) { bw = tw; best = c; } }
  const rows = Math.ceil(n / best);
  if (best !== CW.cols || rows !== CW.rows) { CW.cols = best; CW.rows = rows; stg.style.setProperty('--cwc', best); stg.style.setProperty('--cwr', rows); }
}
function cwFit(ww) {
  const w = $('#clw'), ctl = w && w.querySelector('.cl-ctl'), mn = ctl && ctl.querySelector('.cw-mn'), more = ctl && ctl.querySelector('[data-cw="more"]');
  if (!mn || !more || w.hidden) return;
  const land = w.classList.contains('cw-land');
  if (ww === undefined || !CW.fit || CW.fit.land !== land) {
    const mic = ctl.querySelector('[data-cl="mic"]'), end = ctl.querySelector('[data-cl="end"]'), cs = getComputedStyle(ctl);
    CW.fit = { land, bw: (land ? mic && mic.offsetHeight : mic && mic.offsetWidth) || 50, ew: (land ? end && end.offsetHeight : end && end.offsetWidth) || 64, gap: parseFloat(land ? cs.rowGap : cs.columnGap) || 12, pad: land ? parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) : parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), lh: land ? ctl.clientHeight : 0 };
  }
  const F = CW.fit, avail = (F.land ? F.lh : (ww || w.clientWidth)) - F.pad;
  if (ww !== undefined && F.k !== undefined && Math.max(0, Math.floor((avail - F.ew - (F.nf + 1) * (F.bw + F.gap)) / (F.bw + F.gap))) === F.k) return;
  const fresh = ![...ctl.children].some(b => b.dataset && b.dataset.cwo), all = [];
  let last = 0;
  [...ctl.children, ...mn.children].forEach(b => { if (!b.classList || !b.classList.contains('cl-b') || b === more) return; if (!b.dataset.cwo) b.dataset.cwo = String(b.parentNode === ctl ? last + (fresh ? 10 : 1) : 900 + all.length); last = +b.dataset.cwo; all.push(b); });
  all.sort((a, b) => a.dataset.cwo - b.dataset.cwo);
  const fixed = b => b.dataset.cl === 'mic' || b.dataset.cl === 'cam' || b.dataset.cl === 'end';
  const mov = all.filter(b => !fixed(b) && !b.classList.contains('cw-x') && !b.hidden), nf = all.filter(b => fixed(b) && b.dataset.cl !== 'end' && !b.hidden).length;
  const k = Math.max(0, Math.floor((avail - F.ew - (nf + 1) * (F.bw + F.gap)) / (F.bw + F.gap)));
  F.k = k; F.nf = nf;
  const out = new Set(mov.slice(k));
  all.forEach(b => { if (b.classList.contains('cw-x')) out.add(b); });
  const key = all.map(b => (out.has(b) ? 'm' : 'b') + (b.dataset.cl || b.dataset.cw)).join();
  if (key === CW.ov && more.hidden === ![...mn.children].some(b => !b.hidden) && all.every(b => (out.has(b) ? b.parentNode === mn : b.parentNode === ctl))) return;
  CW.ov = key;
  const end = ctl.querySelector(':scope > [data-cl="end"]');
  all.forEach(b => { if (b === end) return; if (out.has(b)) mn.append(b); else ctl.insertBefore(b, more); });
  if (end && more.nextElementSibling !== mn) ctl.insertBefore(mn, end);
  more.hidden = ![...mn.children].some(b => !b.hidden);
}
function cwMenu(on) {
  const m = $('#clw .cw-mn'), b = $('#clw [data-cw="more"]');
  if (!m || !b) return false;
  const was = !m.hidden;
  if (on === undefined) on = !was;
  if (on === was) return false;
  m.hidden = !on; b.setAttribute('aria-expanded', String(on)); b.classList.toggle('on', on);
  if (on) {
    clDevShow(false);
    const st = $('#clw .cl-stage'), w = $('#clw');
    m.style.setProperty('--cw-mh', Math.max(120, (w.classList.contains('cw-land') ? w.clientHeight : st ? st.clientHeight : 300) - 16) + 'px');
    const f = m.querySelector('button:not([disabled]):not([hidden])');
    if (f) f.focus({ preventScroll: true });
  } else if (m.contains(document.activeElement)) b.focus({ preventScroll: true });
  return true;
}
function cwHdr(C, lay, vis, n) {
  const w = $('#clw');
  if (!w) return;
  const set = (b, ico, lab, hid) => { if (!b) return; if (b.hidden !== !!hid) b.hidden = !!hid; const l = auT(lab); if (b.getAttribute('aria-label') !== l) { b.innerHTML = ico; b.setAttribute('aria-label', l); b.title = l; } };
  const grid = lay === 'grid';
  set(w.querySelector('[data-cw="lay"]'), grid ? CW_ICO.spk : CW_ICO.grid, grid ? 'Switch to speaker view' : 'Switch to grid view', vis < 2 || lay === 'share');
  const fs = cwFsOn();
  set(w.querySelector('[data-cw="max"]'), CW.max || fs ? CW_ICO.rest : CW_ICO.maxi, CW.max || fs ? 'Restore the call size' : 'Maximise the call', w.classList.contains('cw-sheet'));
  set(w.querySelector('[data-cw="fs"]'), fs ? CW_ICO.fsx : CL_ICO.full, fs ? 'Exit full screen' : 'Full screen', !document.fullscreenEnabled);
  set(w.querySelector('[data-cw="self"]'), CW_ICO.self, CW.noself ? 'Show self view' : 'Hide self view', (n || 0) < 2);
  set(w.querySelector('[data-cw="pip"]'), CW_ICO.pip, 'Picture in picture', !(window.documentPictureInPicture || document.pictureInPictureEnabled));
  const ended = C.state === 'ended';
  w.querySelectorAll('.cw-mn [data-cw], [data-cw="more"]').forEach(b => { b.disabled = ended; });
}
function cwInit(C, w) {
  w.classList.add('cw');
  const hd = w.querySelector('.cl-hd'), ht = w.querySelector('.cl-ht'), min = hd && hd.querySelector('[data-cl="min"]'), ctl = w.querySelector('.cl-ctl'), end = ctl && ctl.querySelector('[data-cl="end"]');
  if (!hd || !min || !end) return;
  if (ht) { ht.tabIndex = 0; ht.setAttribute('role', 'button'); ht.setAttribute('aria-label', auT('Move the call window with the arrow keys')); ht.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight'); }
  (hd.querySelector('[data-cl="chat"]') || min).insertAdjacentHTML('beforebegin', '<button class="cl-ib" type="button" data-cw="lay"></button>');
  min.insertAdjacentHTML('afterend', '<button class="cl-ib" type="button" data-cw="max"></button>');
  const mo = esc(auT('More options'));
  end.insertAdjacentHTML('beforebegin', `<button class="cl-b" type="button" data-cw="more" aria-haspopup="true" aria-expanded="false" aria-label="${mo}" title="${mo}">${CW_ICO.more}</button><div class="cw-mn" role="group" aria-label="${mo}" hidden><button class="cl-b cw-x" type="button" data-cw="pip"></button><button class="cl-b cw-x" type="button" data-cw="fs"></button><button class="cl-b cw-x" type="button" data-cw="self"></button></div>`);
  const rl = esc(auT('Resize the call window with the arrow keys'));
  w.insertAdjacentHTML('beforeend', ['n', 'e', 's', 'w', 'ne', 'nw', 'sw'].map(k => `<div class="cw-rz" data-rz="${k}" aria-hidden="true"></div>`).join('') + `<div class="cw-rz" data-rz="se" tabindex="0" role="button" aria-label="${rl}" title="${rl}" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"></div>`);
  CW.fit = null; CW.ov = ''; CW.cols = CW.rows = 0; CW.key = ''; CW.mini = null; CW.pin = ''; CW.spk = ''; CW.who = '';
  cwLoad();
  if (!w._cw) {
    w._cw = 1;
    w.addEventListener('pointerdown', cwDown);
    w.addEventListener('pointermove', cwMove);
    w.addEventListener('pointerup', cwUp);
    w.addEventListener('pointercancel', cwUp);
    w.addEventListener('lostpointercapture', cwUp);
    w.addEventListener('click', cwClick, true);
    w.addEventListener('dblclick', cwDbl);
    w.addEventListener('keydown', cwKey, true);
  }
  if (!CW.tSpk) CW.tSpk = setInterval(cwSpeak, 300);
  try { navigator.mediaSession.setActionHandler('enterpictureinpicture', () => cwPip(true)); } catch (e) {}
}
function cwDraw(C) {
  const w = $('#clw');
  if (!w || CLS.call !== C) return;
  if (!w.querySelector('[data-cw="max"]')) cwInit(C, w);
  const stg = w.querySelector('.cl-stage'), g = w.querySelector('.cl-grid');
  if (!stg || !g) return;
  const base = stg.dataset.lay, tiles = g.querySelectorAll(':scope > .cl-t');
  let pinT = null, me = null, spkT = null, first = null;
  tiles.forEach(t => {
    const sid = t.dataset.sid, nm = (t.querySelector('.cl-tn b') || {}).textContent || '';
    if (!t.querySelector('.cw-tact')) t.insertAdjacentHTML('beforeend', `<span class="cw-tact"><button class="cw-pin" type="button" data-cw="pin" aria-pressed="false">${CW_ICO.pin}</button></span>`);
    if (sid === CW.pin) pinT = t;
    if (sid === CW.spk) spkT = t;
    if (t.classList.contains('me')) me = t; else if (!first) first = t;
    const b = t.querySelector('.cw-pin'), on = sid === CW.pin, l = auT(on ? 'Unpin {u}' : 'Pin {u}').replace('{u}', nm);
    if (b.getAttribute('aria-label') !== l) { b.setAttribute('aria-label', l); b.title = l; b.setAttribute('aria-pressed', String(on)); }
  });
  if (CW.pin && !pinT) CW.pin = '';
  const n = tiles.length, hide = CW.noself && n > 1 && me ? 1 : 0, vis = n - hide;
  w.classList.toggle('cw-noself', !!hide);
  let lay = base;
  if (base !== 'share') {
    if (pinT) lay = 'spk';
    else if (CW.lay === 'spk' && vis >= 2) lay = base === 'duo' && !hide ? 'duo' : 'spk';
    else if (CW.lay === 'grid' && base === 'duo') lay = 'grid';
    if (hide && lay === 'duo') lay = 'grid';
  }
  const main = lay === 'spk' ? pinT || spkT || first : null;
  if (lay === 'spk' && !main) lay = 'grid';
  if (stg.dataset.lay !== lay) stg.dataset.lay = lay;
  tiles.forEach(t => { t.classList.toggle('cw-main', t === main); t.classList.toggle('cw-pinned', t === pinT); });
  CW.n = vis;
  if (CW.mini !== !!C.mini) {
    CW.mini = !!C.mini;
    if (C.mini) { cwMenu(false); if (cwFsOn()) document.exitFullscreen().catch(() => {}); }
    else { if (!CW.self) { CW.auto = false; if (CW.pip) cwPipClose(); } CW.key = ''; }
  }
  cwHdr(C, lay, vis, n);
  cwApply();
  cwPipDraw();
}
function cwDown(e) {
  const C = CLS.call, w = $('#clw');
  if (!C || C.dead || !w || CW.d && CW.d.id !== e.pointerId || e.pointerType === 'mouse' && e.button !== 0 || cwFsOn()) return;
  const rz = e.target.closest('.cw-rz'), hd = !rz && e.target.closest('.cl-hd');
  if (!rz && !hd || hd && e.target.closest('button,a,input,select,textarea')) return;
  const ph = cwPhone();
  if (rz && (ph || CW.max)) return;
  const B = CW.B = cwBox(), r = cwRect(B), stg = w.querySelector('.cl-stage');
  CW.d = { k: rz ? rz.dataset.rz : ph ? 'sheet' : 'move', el: w, id: e.pointerId, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, x: r.x, y: r.y, w: r.w, h: r.h, x0: r.x, y0: r.y, w0: r.w, h0: r.h, moved: false, sw: stg ? stg.clientWidth : 0, sh: stg ? stg.clientHeight : 0, vy: 0, lt: e.timeStamp, ly: e.clientY, H: ph ? w.offsetHeight : 0 };
  try { (rz || hd).setPointerCapture(e.pointerId); } catch (x) {}
  if (rz) e.preventDefault();
}
function cwMove(e) {
  const d = CW.d;
  if (!d || d.id !== e.pointerId) return;
  d.px = e.clientX; d.py = e.clientY;
  if (d.k === 'sheet' || d.k === 'bub') { const dt = e.timeStamp - d.lt; if (dt > 0) d.vy = (e.clientY - d.ly) / dt; d.lt = e.timeStamp; d.ly = e.clientY; }
  if (!d.moved) {
    if (Math.abs(d.px - d.sx) + Math.abs(d.py - d.sy) < (d.k === 'bub' ? 6 : 4)) return;
    d.moved = true; d.el.classList.add('cw-drag');
    if (d.k === 'bub') { CLS.drag = d; try { d.el.setPointerCapture(e.pointerId); } catch (x) {} }
    if (d.k === 'move' && CW.max) cwUnmax(d);
  }
  if (!CW.raf) CW.raf = requestAnimationFrame(cwFrame);
}
function cwUnmax(d) {
  const B = CW.B, f = d.sx / Math.max(1, B.w);
  CW.max = false;
  const r = cwRect(B);
  d.w = d.w0 = r.w; d.h = d.h0 = r.h;
  d.x0 = Math.round(d.sx - f * r.w); d.y0 = Math.round(d.sy - Math.min(d.sy, 26));
  d.el.classList.remove('cw-max');
  cwPut(d.el, d.x0, d.y0, d.w0, d.h0);
  const stg = d.el.querySelector('.cl-stage');
  d.sw = stg ? stg.clientWidth : 0; d.sh = stg ? stg.clientHeight : 0;
  cwFlow(d.sw, d.sh); cwFit(d.w0); if (CLS.call) clDraw(CLS.call);
}
function cwFrame() {
  CW.raf = 0;
  const d = CW.d;
  if (!d || !d.moved) return;
  const B = CW.B, M = CW_M, dx = d.px - d.sx, dy = d.py - d.sy, k = d.k;
  if (k === 'sheet') { cwPut(d.el, 0, dy > 0 ? dy : 0); return; }
  if (k === 'move' || k === 'bub') {
    let x = d.x0 + dx, y = d.y0 + dy;
    const S = k === 'bub' && CW.S || CW_S0, L = M + S.l, T = M + S.t, rx = B.w - M - S.r - d.w, by = B.h - M - S.b - d.h;
    if (x < L + CW_SNAP) x = L; else if (x > rx - CW_SNAP) x = rx;
    if (y < T + CW_SNAP) y = T; else if (y > by - CW_SNAP) y = by;
    if (x < L) x = L; if (y < T) y = T;
    d.x = Math.round(x); d.y = Math.round(y);
    cwPut(d.el, d.x, d.y);
    return;
  }
  const mw = Math.min(CW_MINW, B.w - 2 * M), mh = Math.min(CW_MINH, B.h - 2 * M);
  let x = d.x0, y = d.y0, w = d.w0, h = d.h0;
  if (k.indexOf('e') >= 0) { w = Math.max(mw, Math.min(d.w0 + dx, B.w - M - x)); if (B.w - M - x - w < CW_SNAP) w = B.w - M - x; }
  if (k.indexOf('w') >= 0) { const r = d.x0 + d.w0; x = Math.min(r - mw, Math.max(M, d.x0 + dx)); if (x - M < CW_SNAP) x = M; w = r - x; }
  if (k.indexOf('s') >= 0) { h = Math.max(mh, Math.min(d.h0 + dy, B.h - M - y)); if (B.h - M - y - h < CW_SNAP) h = B.h - M - y; }
  if (k.indexOf('n') >= 0) { const b = d.y0 + d.h0; y = Math.min(b - mh, Math.max(M, d.y0 + dy)); if (y - M < CW_SNAP) y = M; h = b - y; }
  d.x = Math.round(x); d.y = Math.round(y); d.w = Math.round(w); d.h = Math.round(h);
  cwPut(d.el, d.x, d.y, d.w, d.h);
  cwFlow(d.sw + d.w - d.w0, d.sh + d.h - d.h0);
  cwFit(d.w);
}
function cwUp(e) {
  const d = CW.d;
  if (!d || d.id !== e.pointerId) return;
  if (CW.raf) { cancelAnimationFrame(CW.raf); cwFrame(); }
  CW.d = null;
  d.el.classList.remove('cw-drag');
  if (!d.moved) return;
  if (d.k === 'bub') { cwBubEnd(d); return; }
  if (d.k === 'sheet') { cwSheetEnd(d); return; }
  const B = CW.B, g = cwLoad(), aw = B.w - 2 * CW_M, ah = B.h - 2 * CW_M;
  if (d.k !== 'move') { g.w = d.w; g.h = d.h; }
  g.px = aw - d.w > 0 ? cw01((d.x - CW_M) / (aw - d.w)) : 0.5;
  g.py = ah - d.h > 0 ? cw01((d.y - CW_M) / (ah - d.h)) : 0.5;
  cwSave(); CW.key = ''; cwApply();
}
function cwSheetEnd(d) {
  const w = d.el, dy = d.py - d.sy, H = d.H || w.offsetHeight || innerHeight, go = dy > H * 0.22 || d.vy > 0.5 && dy > 40;
  w.style.transition = 'transform .2s var(--ease)';
  cwPut(w, 0, go ? H : 0);
  setTimeout(() => {
    if (go && CLS.call && !CLS.call.mini) { w.classList.add('cw-gone'); clMini(true); setTimeout(() => { w.classList.remove('cw-gone'); cwUnput(w); }, 220); }
    else cwUnput(w);
  }, 210);
}
function cwClick(e) {
  const C = CLS.call, w = $('#clw');
  if (!C || C.dead || !w) return;
  const b = e.target.closest('[data-cw]'), inMenu = e.target.closest('.cw-mn');
  if (inMenu && e.target.closest('button')) setTimeout(() => cwMenu(false), 0);
  const ch = e.target.closest('[data-cl="chat"]');
  if (ch && cwChat(C)) { e.stopPropagation(); return; }
  if (!b) {
    const t = e.target.closest('.cl-t');
    if (!t || e.target.closest('button')) return;
    const lay = w.querySelector('.cl-stage').dataset.lay;
    if (cwCoarse() || lay === 'spk' && !t.classList.contains('cw-main')) cwPinTog(t.dataset.sid);
    return;
  }
  e.stopPropagation();
  const k = b.dataset.cw;
  if (k === 'more') cwMenu();
  else if (k === 'max') cwMax(!(CW.max || cwFsOn()));
  else if (k === 'lay') { const lay = w.querySelector('.cl-stage').dataset.lay; if (lay === 'grid') CW.lay = 'spk'; else { CW.lay = 'grid'; CW.pin = ''; } cwSave(); clDraw(C); }
  else if (k === 'pin') { const t = b.closest('.cl-t'); if (t) cwPinTog(t.dataset.sid); }
  else if (k === 'pip') cwPip();
  else if (k === 'fs') cwFs();
  else if (k === 'self') { CW.noself = !CW.noself; cwSave(); clDraw(C); }
}
function cwDbl(e) {
  const C = CLS.call;
  if (!C || C.dead || e.target.closest('button,select,.cw-rz')) return;
  const t = e.target.closest('.cl-t');
  if (t) { if (!cwCoarse()) cwPinTog(t.dataset.sid, true); return; }
  if (e.target.closest('.cl-hd') && !cwPhone()) cwMax(!(CW.max || cwFsOn()));
}
function cwPinTog(sid, dbl) {
  const C = CLS.call;
  if (!C || !sid) return;
  const t = $('#clw .cl-t.cw-main');
  CW.pin = CW.pin === sid || dbl && t && t.dataset.sid === sid && !CW.pin ? '' : sid;
  if (dbl && !CW.pin && t && t.dataset.sid === sid && CW.lay === 'spk') CW.lay = 'grid';
  clDraw(C);
}
function cwMax(on) {
  if (cwPhone()) return;
  if (cwFsOn()) { document.exitFullscreen().catch(() => {}); if (on) return; }
  CW.max = !!on; cwSave(); CW.key = ''; cwApply();
  const C = CLS.call; if (C) clDraw(C);
}
function cwKey(e) {
  const C = CLS.call;
  if (!C) return;
  if (e.key === 'Escape') { if (cwMenu(false)) { e.preventDefault(); e.stopPropagation(); } return; }
  const t = e.target, hd = t.classList && t.classList.contains('cl-ht'), rz = t.classList && t.classList.contains('cw-rz');
  if (!hd && !rz) return;
  const s = e.shiftKey ? 50 : 10, k = e.key, dx = k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, dy = k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0;
  if (hd && (k === 'Enter' || k === ' ')) { e.preventDefault(); e.stopPropagation(); if (!cwPhone()) cwMax(!CW.max); return; }
  if (!dx && !dy) return;
  e.preventDefault(); e.stopPropagation();
  if (cwPhone() || cwFsOn()) return;
  const B = CW.B = cwBox(), g = cwLoad();
  CW.max = false;
  const r = cwRect(B), aw = B.w - 2 * CW_M, ah = B.h - 2 * CW_M;
  let x = r.x, y = r.y, w = r.w, h = r.h;
  if (hd) { x = Math.max(CW_M, Math.min(B.w - CW_M - w, x + dx)); y = Math.max(CW_M, Math.min(B.h - CW_M - h, y + dy)); }
  else { w = Math.max(Math.min(CW_MINW, aw), Math.min(B.w - CW_M - x, w + dx)); h = Math.max(Math.min(CW_MINH, ah), Math.min(B.h - CW_M - y, h + dy)); g.w = w; g.h = h; }
  g.px = aw - w > 0 ? cw01((x - CW_M) / (aw - w)) : 0.5; g.py = ah - h > 0 ? cw01((y - CW_M) / (ah - h)) : 0.5;
  cwSave(); CW.key = ''; cwApply();
}
function cwChat(C) {
  const ch = window.Ameplay && Ameplay.chat, w = $('#clw');
  if (!ch || !w || cwPhone() || cwFsOn() || clHost() !== document.body) return false;
  ch.open(C.conv);
  const c = $('#chat');
  if (!c || c.hidden || !c.offsetWidth) return false;
  const B = CW.B = cwBox(), cl = c.offsetLeft, r = cwRect(B);
  if (CW.max || r.x + r.w > cl - CW_M) {
    const room = cl - 2 * CW_M;
    if (room < CW_MINW) { clMini(true); return true; }
    const g = cwLoad(), aw = B.w - 2 * CW_M, ah = B.h - 2 * CW_M;
    CW.max = false; g.w = Math.min(r.w, room); g.h = r.h;
    g.px = aw - g.w > 0 ? cw01((cl - CW_M - g.w - CW_M) / (aw - g.w)) : 0; g.py = ah - g.h > 0 ? cw01((r.y - CW_M) / (ah - g.h)) : 0.5;
    cwSave(); CW.key = ''; cwApply(); clDraw(C);
  }
  return true;
}
async function cwFs() {
  const w = $('#clw'), C = CLS.call;
  if (!w || !C) return;
  if (cwFsOn()) { document.exitFullscreen().catch(() => {}); return; }
  let box = $('#cwfs');
  if (!box) { box = document.createElement('div'); box.id = 'cwfs'; document.body.append(box); }
  box.append(w);
  try { await box.requestFullscreen(); } catch (e) { clPlace(); if (!box.children.length) box.remove(); }
}
function cwFsChange() {
  setTimeout(() => {
    const on = cwFsOn(), box = $('#cwfs');
    if (!on && box) { const w = $('#clw'); if (w && w.parentNode === box) clPlace(); if (!box.children.length) box.remove(); }
    CW.key = ''; CW.fit = null;
    const C = CLS.call;
    if (C && !C.dead) { clDraw(C); if (on) { const t = $('#clw .cl-ht'); if (t && !auCoarse()) t.focus({ preventScroll: true }); } }
    cwBubPlace();
  }, 40);
}
function cwOnResize() {
  if (CW.rq) return;
  CW.rq = requestAnimationFrame(() => { CW.rq = 0; CW.fit = null; CW.S = null; const C = CLS.call; if (!C || C.dead) return; CW.key = ''; cwApply(); cwBubPlace(); });
}
function cwBubInit(b) {
  if (!b) return;
  b.classList.add('cw');
  const bt = b.querySelector('.cl-bt');
  if (bt && !bt.querySelector('.cw-who')) bt.insertAdjacentHTML('beforeend', `<small class="cw-who" aria-hidden="true">${CW_ICO.wave}<span translate="no"></span></small>`);
  if (b._cw) return;
  b._cw = 1;
  b.addEventListener('pointerdown', e => {
    if (CW.d && CW.d.id !== e.pointerId || e.pointerType === 'mouse' && e.button !== 0 || e.target.closest('[data-cl]:not([data-cl="max"])')) return;
    const B = CW.B = cwBox(), r = b.getBoundingClientRect(), h = clHost(), o = h === document.body ? { left: 0, top: 0 } : h.getBoundingClientRect();
    cwSafe();
    CLS.drag = null;
    CW.d = { k: 'bub', el: b, id: e.pointerId, sx: e.clientX, sy: e.clientY, px: e.clientX, py: e.clientY, x0: Math.round(r.left - o.left), y0: Math.round(r.top - o.top), x: Math.round(r.left - o.left), y: Math.round(r.top - o.top), w: r.width, h: r.height, moved: false, vy: 0, lt: e.timeStamp, ly: e.clientY };
  });
  b.addEventListener('keydown', e => {
    const k = e.key, s = e.shiftKey ? 50 : 10, dx = k === 'ArrowLeft' ? -s : k === 'ArrowRight' ? s : 0, dy = k === 'ArrowUp' ? -s : k === 'ArrowDown' ? s : 0;
    if (!dx && !dy || !e.target.closest('.cl-bx')) return;
    e.preventDefault();
    const B = cwBox(), g = cwLoad(), r = b.getBoundingClientRect(), h = clHost(), o = h === document.body ? { left: 0, top: 0 } : h.getBoundingClientRect(), S = cwSafe(), aw = B.w - 2 * CW_M - S.l - S.r - r.width, ah = B.h - 2 * CW_M - S.t - S.b - r.height;
    g[CW.gk ? 'gx' : 'bx'] = aw > 0 ? cw01((r.left - o.left + dx - CW_M - S.l) / aw) : 0; g[CW.gk ? 'gy' : 'by'] = ah > 0 ? cw01((r.top - o.top + dy - CW_M - S.t) / ah) : 0;
    cwSave(); cwBubPlace(b);
  }, true);
}
function cwBubEnd(d) {
  const B = CW.B, g = cwLoad(), b = d.el, S = cwSafe(), aw = B.w - 2 * CW_M - S.l - S.r - d.w, ah = B.h - 2 * CW_M - S.t - S.b - d.h;
  let x = d.x;
  if (cwCoarse()) x = x + d.w / 2 < B.w / 2 ? CW_M + S.l : B.w - CW_M - S.r - d.w;
  const y = cwDodge(x, d.y, d.w, d.h);
  if (x !== d.x || y !== d.y) { b.classList.add('cw-snap'); cwPut(b, x, y); setTimeout(() => b.classList.remove('cw-snap'), 260); }
  g[CW.gk ? 'gx' : 'bx'] = aw > 0 ? cw01((x - CW_M - S.l) / aw) : 0; g[CW.gk ? 'gy' : 'by'] = ah > 0 ? cw01((y - CW_M - S.t) / ah) : 0;
  cwSave();
  setTimeout(() => { if (CLS.drag === d) CLS.drag = null; }, 0);
}
function cwBubPlace(b) {
  b = b || $('#clbar');
  if (!b || b.hidden) return;
  b.classList.add('cw');
  if (CW.d && CW.d.el === b) return;
  const B = cwBox(), g = cwLoad(), S = cwSafe(), bw = b.offsetWidth, bh = b.offsetHeight, aw = B.w - 2 * CW_M - S.l - S.r - bw, ah = B.h - 2 * CW_M - S.t - S.b - bh;
  let fx = CW.gk ? g.gx : g.bx, fy = CW.gk ? g.gy : g.by;
  if (fx < 0 || fy < 0) {
    if (CW.gk) { fx = 0; fy = 0.3; }
    else if (cwPhone()) { fx = 0.5; fy = ah > 0 ? cw01((62 - CW_M) / ah) : 0; }
    else { fx = aw > 0 ? cw01((18 - CW_M) / aw) : 0; fy = ah > 0 ? cw01((ah + CW_M - 18) / ah) : 1; }
  }
  const x = Math.round(CW_M + S.l + Math.max(0, aw) * fx);
  cwPut(b, x, cwDodge(x, Math.round(CW_M + S.t + Math.max(0, ah) * fy), bw, bh));
}
function cwDodge(x, y, w, h) {
  const s = $('#sodl'), hs = clHost();
  if (!s || s.hidden || s.parentNode !== hs) return y;
  const off = !s.offsetWidth;
  if (off) s.style.display = 'flex';
  const r = s.getBoundingClientRect(), o = hs === document.body ? { left: 0, top: 0 } : hs.getBoundingClientRect(), m = 8;
  if (off) s.style.display = '';
  if (!r.width) return y;
  const L = r.left - o.left - m, T = r.top - o.top - m, R = r.right - o.left + m, D = r.bottom - o.top + m;
  if (x + w <= L || x >= R || y + h <= T || y >= D) return y;
  return Math.round(T - h >= CW_M ? T - h : D);
}
function cwSpeak() {
  const C = CLS.call;
  if (!C || C.dead) { clearInterval(CW.tSpk); CW.tSpk = 0; return; }
  const t = document.querySelector('#clw .cl-t.spk:not(.me)'), sid = t ? t.dataset.sid : '', now = Date.now();
  if (sid && sid === CW.spk) CW.spkAt = now;
  else if (sid && (!CW.spk || now - CW.spkAt > 1500)) { CW.spk = sid; CW.spkAt = now; const s = $('#clw .cl-stage'); if (s && s.dataset.lay === 'spk' && !CW.pin) clDraw(C); }
  const bar = $('#clbar');
  if (bar && !bar.hidden) {
    const nm = t && C.conv.kind === 'group' ? (t.querySelector('.cl-tn b') || {}).textContent || '' : '';
    if (nm !== CW.who) { CW.who = nm; const s = bar.querySelector('.cw-who span'); if (s) s.textContent = nm; bar.classList.toggle('cw-talk', !!nm); }
  }
  if (CW.pw) { const d = CW.pw.document; document.querySelectorAll('#clw .cl-t[data-sid]').forEach(x => { const p = d.querySelector(`.cw-pt[data-sid="${CSS.escape(x.dataset.sid)}"]`); if (p) p.classList.toggle('spk', x.classList.contains('spk')); }); }
}
function cwPeople(C) {
  const L = [], me = { sid: C.sid, name: clMyName(), self: true, m: C.on.m, s: C.loc.cam ? C.camS : null };
  C.peers.forEach(P => {
    if (!P.pc || P.gone) return;
    const nm = clName(C, P.uid);
    if (P.st.s && P.ms[2] && P.tr[2] && !P.tr[2].muted) L.unshift({ sid: P.sid + ':s', name: auT('{u} is sharing').replace('{u}', nm), m: true, s: P.ms[2], share: true });
    L.push({ sid: P.sid, name: nm, m: P.st.m, s: P.st.v && P.ms[1] && P.tr[1] && !P.tr[1].muted ? P.ms[1] : null });
  });
  const sp = L.findIndex(x => x.sid === CW.spk);
  if (sp > 0 && !L[0].share) L.unshift(L.splice(sp, 1)[0]);
  L.push(me);
  return L;
}
async function cwPip(auto) {
  const C = CLS.call;
  if (!C || C.dead) return;
  if (CW.pip) { if (!auto) cwPipClose(true); return; }
  const dp = window.documentPictureInPicture;
  if (dp && typeof dp.requestWindow === 'function') {
    try {
      const pw = await dp.requestWindow({ width: 400, height: 300 });
      if (!CLS.call || CLS.call !== C || C.dead) { pw.close(); return; }
      cwPipDoc(pw); CW.pip = 'doc';
      CW.self = true; clMini(true); CW.self = false;
      cwPipDraw();
      return;
    } catch (e) {}
  }
  if (document.pictureInPictureEnabled) {
    try {
      const v = cwPipVid(C);
      if (v.readyState < 1) await new Promise(r => { v.onloadedmetadata = r; setTimeout(r, 1500); });
      await v.requestPictureInPicture();
      CW.pip = 'video';
      cwMs(C, true);
      CW.self = true; clMini(true); CW.self = false;
      return;
    } catch (e) {}
  }
  clMini(true);
}
function cwPipDoc(pw) {
  const d = pw.document, h = document.documentElement;
  d.documentElement.lang = h.lang || 'en';
  ['data-theme', 'class'].forEach(a => { const v = h.getAttribute(a); if (v) d.documentElement.setAttribute(a, v); });
  d.title = document.title;
  let css = '';
  [...document.styleSheets].forEach(s => { try { css += [...s.cssRules].map(r => r.cssText).join('\n') + '\n'; } catch (e) {} });
  const st = d.createElement('style'); st.textContent = css; d.head.append(st);
  d.body.className = document.body.className;
  const lab = (k, ico, cls) => `<button class="cl-b${cls || ''}" type="button" data-cw="${k}">${ico}</button>`;
  d.body.innerHTML = `<div class="cw-pip" role="region" aria-label="${esc(auT('Picture in picture'))}"><div class="cw-pg"></div><div class="cw-pc">${lab('pmic', '')}${lab('pcam', '')}${lab('pback', CW_ICO.rest)}${lab('pend', CL_ICO.end, ' cl-end')}</div></div>`;
  const back = d.querySelector('[data-cw="pback"]'), bl = auT('Back to the call'), en = d.querySelector('[data-cw="pend"]'), hl = auT('Hang up');
  back.setAttribute('aria-label', bl); back.title = bl; en.setAttribute('aria-label', hl); en.title = hl;
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-cw]'), C = CLS.call;
    if (!b || !C || C.dead) return;
    const k = b.dataset.cw;
    if (k === 'pmic') clMic(C, !C.on.m);
    else if (k === 'pcam') { if (C.loc.cam) clCamOff(C); else clCamOn(C); }
    else if (k === 'pend') clEnd(C, 'hangup');
    else if (k === 'pback') cwPipClose(true);
  });
  d.addEventListener('keydown', e => { if (e.key === 'Escape') e.preventDefault(); });
  pw.addEventListener('pagehide', () => { if (CW.pw === pw) { CW.pw = null; CW.pip = ''; } });
  CW.pw = pw;
}
function cwPipDraw() {
  const C = CLS.call;
  if (CW.pip === 'video' && C && CW.pv) { cwPipSrc(C); cwMs(C, true); return; }
  const pw = CW.pw;
  if (!pw || !C) return;
  const d = pw.document, g = d.querySelector('.cw-pg');
  if (!g) return;
  const L = cwPeople(C).slice(0, 4), keep = new Set(L.map(x => x.sid));
  g.querySelectorAll('.cw-pt').forEach(t => { if (!keep.has(t.dataset.sid)) { const v = t.querySelector('video'); if (v) v.srcObject = null; t.remove(); } });
  L.forEach((x, i) => {
    let t = g.querySelector(`.cw-pt[data-sid="${CSS.escape(x.sid)}"]`);
    if (!t) { t = d.createElement('div'); t.className = 'cw-pt'; t.dataset.sid = x.sid; t.innerHTML = `<span class="pic"></span><span class="cl-tn"><i class="cl-mo" hidden>${CL_ICO.micOff}</i><b translate="no"></b></span>`; }
    if (g.children[i] !== t) g.insertBefore(t, g.children[i] || null);
    const lab = x.self ? auT('You') : x.name, b = t.querySelector('b');
    if (b.textContent !== lab) { b.textContent = lab; t.querySelector('.pic').innerHTML = clInit(x.self ? clMyName() : x.name); }
    t.querySelector('.cl-mo').hidden = x.m !== false;
    t.classList.toggle('share', !!x.share);
    let v = t.querySelector('video');
    if (x.s) { if (!v) { v = d.createElement('video'); v.muted = true; v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', ''); t.prepend(v); } if (v.srcObject !== x.s) { v.srcObject = x.s; v.play().catch(() => {}); } v.classList.toggle('cl-mir', !!x.self); }
    else if (v) { v.srcObject = null; v.remove(); }
    t.classList.toggle('vid', !!x.s);
  });
  g.style.setProperty('--c', L.length < 2 ? 1 : L.length === 2 && pw.innerWidth < pw.innerHeight * 1.2 ? 1 : 2);
  const set = (k, on, ico, off, l1, l2) => { const b = d.querySelector(`[data-cw="${k}"]`); if (!b) return; const l = auTc('call', on ? l1 : l2); if (b.getAttribute('aria-label') !== l) { b.innerHTML = on ? ico : off; b.setAttribute('aria-label', l); b.title = l; b.classList.toggle('off', !on); b.setAttribute('aria-pressed', String(!on)); } };
  set('pmic', C.on.m, CL_ICO.mic, CL_ICO.micOff, 'Mute', 'Unmute');
  set('pcam', C.on.v, CL_ICO.video, CL_ICO.videoOff, 'Turn camera off', 'Turn camera on');
  d.querySelectorAll('.cw-pc button').forEach(b => { b.disabled = C.state === 'ended'; });
}
function cwPipVid(C) {
  let v = CW.pv;
  if (!v) {
    v = CW.pv = document.createElement('video');
    v.muted = true; v.autoplay = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.className = 'cw-pv'; v.setAttribute('aria-hidden', 'true');
    document.body.append(v);
    v.addEventListener('leavepictureinpicture', () => { if (CW.pip === 'video') { CW.pip = ''; cwMs(CLS.call, false); } });
  }
  cwPipSrc(C);
  return v;
}
function cwPipSrc(C) {
  const L = cwPeople(C), x = L.find(p => p.s && !p.self) || null;
  let s = x ? x.s : null;
  if (!s) {
    const c = CW.pcv || (CW.pcv = Object.assign(document.createElement('canvas'), { width: 480, height: 270 })), o = c.getContext('2d');
    const top = L.find(p => !p.self) || L[0], nm = top ? top.name : '', k = nm + '|' + (top && top.sid === CW.spk ? 1 : 0);
    if (CW.pck !== k || !CW.pcs) {
      CW.pck = k;
      o.fillStyle = '#17142b'; o.fillRect(0, 0, 480, 270);
      const gr = o.createLinearGradient(190, 65, 290, 165); gr.addColorStop(0, '#ff8a5c'); gr.addColorStop(1, '#6d4cf5');
      o.fillStyle = gr; o.beginPath(); o.arc(240, 115, 50, 0, 7); o.fill();
      if (top && top.sid === CW.spk) { o.strokeStyle = '#3ddc97'; o.lineWidth = 6; o.beginPath(); o.arc(240, 115, 58, 0, 7); o.stroke(); }
      o.fillStyle = '#fff'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.font = '800 44px system-ui,sans-serif'; o.fillText(([...nm.trim()][0] || '?').toUpperCase(), 240, 117);
      o.font = '700 22px system-ui,sans-serif'; o.fillText(nm.length > 30 ? nm.slice(0, 29) + '…' : nm, 240, 210);
      if (!CW.pcs) CW.pcs = c.captureStream ? c.captureStream(0) : null;
      const tr = CW.pcs && CW.pcs.getVideoTracks()[0]; if (tr && tr.requestFrame) tr.requestFrame();
    }
    s = CW.pcs;
  }
  if (s && CW.pv && CW.pv.srcObject !== s) { CW.pv.srcObject = s; CW.pv.play().catch(() => {}); }
}
function cwMs(C, on) {
  const ms = navigator.mediaSession;
  if (!ms) return;
  const h = (k, f) => { try { ms.setActionHandler(k, on ? f : null); } catch (e) {} };
  h('togglemicrophone', () => { const c = CLS.call; if (c && !c.dead) clMic(c, !c.on.m); });
  h('togglecamera', () => { const c = CLS.call; if (c && !c.dead) { if (c.loc.cam) clCamOff(c); else clCamOn(c); } });
  h('hangup', () => { const c = CLS.call; if (c && !c.dead) clEnd(c, 'hangup'); });
  try { if (on && C) { ms.setMicrophoneActive(!!C.on.m); ms.setCameraActive(!!C.on.v); } } catch (e) {}
}
function cwPipClose(back) {
  const k = CW.pip;
  CW.pip = '';
  if (k === 'doc' && CW.pw) { const pw = CW.pw; CW.pw = null; try { pw.close(); } catch (e) {} }
  if (k === 'video') { cwMs(CLS.call, false); if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {}); }
  if (CW.pv) { CW.pv.srcObject = null; }
  const C = CLS.call;
  if (back && C && !C.dead && C.mini) { CW.self = true; clMini(false); CW.self = false; try { window.focus(); } catch (e) {} }
}
function cwGame() {
  const vg = $('#vGame'), on = !!(vg && !vg.hidden), k = on ? (gamebox.classList.contains('fs') ? 'fs' : 'g') : '';
  if (k === CW.gk) return;
  const was = CW.gk;
  CW.gk = k;
  const C = CLS.call;
  if (!C || C.dead) return;
  if (k && !C.mini) { CW.auto = true; CW.self = true; clMini(true); CW.self = false; }
  else if (!k && was && CW.auto && C.mini && !CW.pip) { CW.auto = false; CW.self = true; clMini(false); CW.self = false; }
  else cwBubPlace();
}
function cwEmit(a) {
  if (a && a.state !== 'ended') return;
  if (cwFsOn()) document.exitFullscreen().catch(() => {});
  if (CW.pip) cwPipClose(false);
  if (!a) { CW.auto = false; CW.d = null; try { navigator.mediaSession.setActionHandler('enterpictureinpicture', null); } catch (e) {} }
}
function cwInfo() {
  const C = CLS.call, w = $('#clw'), stg = w && w.querySelector('.cl-stage');
  if (!C || !w) return null;
  const r = w.getBoundingClientRect(), h = clHost(), o = h === document.body ? { left: 0, top: 0 } : h.getBoundingClientRect();
  return { mode: C.mini ? 'mini' : cwFsOn() ? 'full' : w.classList.contains('cw-sheet') ? 'sheet' : CW.max ? 'max' : 'float', x: Math.round(r.left - o.left), y: Math.round(r.top - o.top), w: Math.round(r.width), h: Math.round(r.height), lay: stg ? stg.dataset.lay : '', pin: CW.pin, pip: CW.pip };
}
function cwBoot() {
  addEventListener('resize', cwOnResize);
  [cwMq, cwLq].forEach(q => { try { q && q.addEventListener('change', cwOnResize); } catch (e) {} });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(t => document.addEventListener(t, cwFsChange));
  ['pointermove', 'pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, e => { if (CW.d && CW.d.k === 'bub') (t === 'pointermove' ? cwMove : cwUp)(e); }, true));
  document.addEventListener('pointerdown', e => { const m = $('#clw .cw-mn'); if (m && !m.hidden && !e.target.closest('.cw-mn,[data-cw="more"]')) cwMenu(false); }, true);
  try { const o = new MutationObserver(cwGame); o.observe($('#vGame'), { attributes: true, attributeFilter: ['hidden'] }); o.observe(gamebox, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
  CLS.ls.push(cwEmit);
  Ameplay.calls.win = cwInfo;
  cwGame();
}

function clBcSay(m) { try { if (!CLS.bc && window.BroadcastChannel) { CLS.bc = new BroadcastChannel('gameplay-calls'); CLS.bc.onmessage = e => { const d = e.data || {}; if (d.r && CLS.ring && CLS.ring.id === d.r && d.v) CLS.ring.other = true; }; } if (CLS.bc) CLS.bc.postMessage(m); } catch (e) {} }

function clHead(conv) {
  const ch = window.Ameplay && Ameplay.chat;
  if (!ch) return;
  conv = conv || ch.current();
  const s = ch.headerSlot();
  if (!s) return;
  if (!conv || !SB.user || !clOk()) { s.innerHTML = ''; return; }
  const C = CLS.call, here = C && !C.dead && clSame(C.conv, conv);
  const h = here ? `<button class="x cl-hb cl-on" type="button" data-clh="open" aria-label="${esc(auT('Back to the call'))}" title="${esc(auT('Back to the call'))}">${C.video || C.on.v ? CL_ICO.video : CL_ICO.phone}</button>`
    : `<button class="x cl-hb" type="button" data-clh="voice" aria-label="${esc(auT('Voice call'))}" title="${esc(auT('Voice call'))}">${CL_ICO.phone}</button><button class="x cl-hb" type="button" data-clh="video" aria-label="${esc(auT('Video call'))}" title="${esc(auT('Video call'))}">${CL_ICO.video}</button>`;
  if (s.innerHTML !== h) s.innerHTML = h;
}
async function clBanner(conv) {
  const ch = window.Ameplay && Ameplay.chat;
  if (!ch || !SB.user) return;
  conv = conv || ch.current();
  const s = ch.bannerSlot();
  if (!s || !conv || conv.kind !== 'group') { if (s && s.querySelector('.cl-ban')) s.innerHTML = ''; return; }
  const k = conv.id;
  let r = null;
  try { r = await adRpc('call_active', { p_kind: 'group', p_id: conv.id }); } catch (e) {}
  const cur = ch.current();
  if (!cur || cur.id !== k) return;
  const s2 = ch.bannerSlot();
  if (!s2) return;
  const C = CLS.call, mine = C && !C.dead && C.id && r && r.id === C.id;
  if (!r || !r.id) { if (s2.querySelector('.cl-ban')) s2.innerHTML = ''; return; }
  const n = Array.isArray(r.in) ? r.in.length : 0;
  const t = auT(r.video ? 'Video call in progress' : 'Voice call in progress') + (n ? ' · ' + auT(n === 1 ? '1 person' : '{n} people').replace('{n}', n) : '');
  const full = !mine && n >= CL_CAP && !(typeof adIsAdmin === 'function' && adIsAdmin());
  s2.innerHTML = `<div class="cl-ban" role="status">${r.video ? CL_ICO.video : CL_ICO.phone}<span>${esc(t)}</span><button class="btn2 pri" type="button" data-clh="${mine ? 'open' : 'join'}"${full ? ' disabled' : ''}>${esc(auT(mine ? 'Back to the call' : full ? 'Call full' : 'Join call'))}</button></div>`;
}
function clChatClick(e) {
  const b = e.target.closest('[data-clh], [data-clb]');
  if (!b) return;
  e.stopPropagation();
  const ch = window.Ameplay && Ameplay.chat, k = b.dataset.clh;
  if (b.dataset.clb) { const conv = { kind: b.dataset.k, id: b.dataset.i }; if (clConvOk(conv)) clStart(conv, { video: b.dataset.clb === 'video' }); return; }
  const conv = ch && ch.current();
  if (k === 'open') { clMini(false); return; }
  if (!conv) return;
  if (k === 'voice' || k === 'video') clStart(conv, { video: k === 'video' });
  else if (k === 'join') clxPre(conv);
}
function clLine(d, m) {
  const ok = d && typeof d === 'object' ? d : {}, vid = ok.media === 'video', grp = m && m.conv && m.conv.kind === 'group', mine = !!(m && m.mine);
  const secs = Math.max(0, Math.round(+ok.secs || 0)), ev = ok.event;
  let t, miss = false;
  if (ev === 'ended') t = auT(grp ? (vid ? 'Group video call' : 'Group voice call') : (vid ? 'Video call' : 'Voice call')) + (secs ? ' · ' + clDur(secs) : '');
  else if (grp) { if (mine) t = auT('Group call · No one joined'); else { t = auT(vid ? 'Missed group video call' : 'Missed group voice call'); miss = true; } }
  else if (mine) t = auT(vid ? 'Video call' : 'Voice call') + ' · ' + auT(ev === 'declined' ? 'Declined' : ev === 'busy' ? 'Busy' : 'No answer');
  else if (ev === 'declined') t = auT(vid ? 'You declined a video call' : 'You declined a voice call');
  else { t = auT(vid ? 'Missed video call' : 'Missed voice call'); miss = true; }
  const conv = m && m.conv, back = conv && clConvOk(conv) && (miss || (!grp && mine && ev !== 'ended')) ? `<button class="cl-lb" type="button" data-clb="${vid ? 'video' : 'voice'}" data-k="${esc(conv.kind)}" data-i="${esc(conv.id)}">${esc(auT(miss ? 'Call back' : 'Call again'))}</button>` : '';
  return { html: `<span class="cl-line${miss ? ' miss' : ''}">${vid ? CL_ICO.video : CL_ICO.phone}<span>${esc(t)}</span>${back}</span>` };
}

async function clHello() {
  if (Date.now() - (CLS.hiAt || 0) < 3000) return;
  CLS.hiAt = Date.now();
  clxDndSync();
  try {
    const r = await adRpc('call_hello');
    if (!r || !SB.user) return;
    const who = r.who === 'nobody' ? 'Nobody' : 'Friends';
    if (S.prefs.p_call !== who) { S.prefs.p_call = who; save(); }
    document.querySelectorAll('[data-sel="p_call"]').forEach(s => { s.value = who; });
    try { ddSync(); } catch (e) {}
    (r.ring || []).forEach(id => clRingCheck(id));
  } catch (e) {}
}
function clWatch() {
  const u = SB.user ? SB.user.id : null;
  if (u === CLS.me) return;
  CLS.me = u;
  if (CLS.ring) clRingStop(CLS.ring.id);
  if (CLS.call) clEnd(CLS.call, 'hangup', { quiet: true });
  CLS.seen = {};
  CLS.hiAt = 0;
  if (u) { clHello(); setTimeout(() => { if (CLS.me === u) clHello(); }, 6000); }
}
function clBoot() {
  setInterval(clWatch, 1500);
  setInterval(() => { const t = Date.now(); for (const k in CLS.seen) if (t - CLS.seen[k] > 600000) delete CLS.seen[k]; }, 120000);
  document.addEventListener('click', clChatClick, true);
  document.addEventListener('change', e => {
    const s = e.target.closest && e.target.closest('[data-sel="p_call"]');
    if (!s || !SB.user) return;
    adRpc('call_pref_set', { p_who: s.value === 'Nobody' ? 'nobody' : 'friends' }).catch(() => toast(auT('Could not save. Check your connection and try again.')));
  });
  addEventListener('pagehide', () => { const C = CLS.call; if (C && !C.dead) clEnd(C, 'hangup', { unload: true }); });
  addEventListener('online', () => { if (CLS.call) clStatus(CLS.call); else if (SB.user) clHello(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && SB.user && !CLS.call && !CLS.ring) clHello(); });
  addEventListener('offline', () => { if (CLS.call) clStatus(CLS.call); });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(t => document.addEventListener(t, () => setTimeout(clPlace, 0)));
  try { new MutationObserver(() => clPlace()).observe(gamebox, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
  document.addEventListener('pointerdown', () => { if (CLS.ac && CLS.ac.state === 'suspended') CLS.ac.resume().catch(() => {}); }, { passive: true, capture: true });
  const hook = () => {
    const ch = window.Ameplay && Ameplay.chat;
    if (!ch) { setTimeout(hook, 1000); return; }
    ch.onOpen(c => { clHead(c); if (c && c.kind === 'group') clBanner(c); });
    ch.registerSystem('call', clLine);
    CLS.ls.push(() => { clHead(); });
  };
  hook();
}
Ameplay.calls = {
  supported: () => clOk(),
  start: (conv, o) => clStart(conv, o),
  join: conv => clJoinRunning(conv),
  active: () => clActive(),
  hangup: () => { if (CLS.call) clEnd(CLS.call, 'hangup'); },
  open: () => { if (CLS.call) clMini(false); },
  onChange: fn => { if (typeof fn !== 'function') return () => {}; CLS.ls.push(fn); return () => { CLS.ls = CLS.ls.filter(f => f !== fn); }; },
  stats: async () => {
    const C = CLS.call;
    if (!C) return null;
    const out = { id: C.id, state: C.state, tones: (CLS.tn || []).slice(), x: { ch: C.joined !== false, rejoins: C.rejoins || 0, wakes: C.wakes || 0, tab: C.tab || 0, crop: C.crop || 0, surface: C.loc.scr ? C.loc.scr.getSettings().displaySurface || '' : '', mini: !!C.mini }, on: Object.assign({}, C.on), local: ['mic', 'cam', 'scr', 'sa'].map(k => C.loc[k] ? C.loc[k].readyState + (C.loc[k].enabled ? '' : '-muted') : null), peers: [] };
    for (const P of C.peers.values()) {
      const rx = [], fw = [];
      for (let i = 0; i < 4; i++) { let b = 0, w = 0; try { const st = P.tx && P.tx[i] ? await P.tx[i].receiver.getStats() : null; if (st) st.forEach(x => { if (x.type === 'inbound-rtp') { b += x.bytesReceived || 0; w = Math.max(w, x.frameWidth || 0); } }); } catch (e) {} rx.push(b); fw.push(w); }
      let path = '';
      try { const st = await P.pc.getStats(); let pr = null; st.forEach(x => { if (x.type === 'transport' && x.selectedCandidatePairId) pr = st.get(x.selectedCandidatePairId); }); const lc = pr && st.get(pr.localCandidateId); path = lc ? lc.candidateType : ''; } catch (e) {}
      out.peers.push({ sid: P.sid, uid: P.uid, up: P.up, bad: !!P.bad, rs: P.rs || 0, nq: P.nq || '', net: P.net || null, fb: !!P.fb, path, conn: P.pc ? P.pc.connectionState : 'none', st: P.st, rx, fw, vw: [P.v1 ? P.v1.videoWidth : 0, P.v2 ? P.v2.videoWidth : 0] });
    }
    return out;
  },
  last: () => CLS.last ? { why: CLS.last.why, secs: CLS.last.secs, msg: CLS.last.msg || '', tracks: CLS.last.tracks.map(t => t.readyState) } : null
};
clBoot();
cwBoot();
