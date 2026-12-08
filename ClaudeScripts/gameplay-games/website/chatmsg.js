const CM = { sel: null, pins: [], pi: 0, timer: 0, tk: '', ck: '', got: {}, more: new Set(), maps: new Set(), au: null, auId: 0, spd: 1, rec: null, hold: null, emo: null, mp: null, out: [], ol: 0, tray: null, fwd: null, loc: null, vw: null, undo: null, ptr: 0, poll: null };
const CM_ICO = {
  fwd: '<svg viewBox="0 0 24 24"><path d="M14 5l7 7-7 7M21 12H10a6 6 0 0 0-6 6v1"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8.5 5v14M15.5 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7.5 4.8v14.4L19 12z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  loc: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/></svg>',
  poll: '<svg viewBox="0 0 24 24"><path d="M5 20V11M12 20V4M19 20v-7"/></svg>',
  emo: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2a4.5 4.5 0 0 0 7 0M9.2 9.6h.01M14.8 9.6h.01"/></svg>',
  once: '<svg viewBox="0 0 24 24"><path d="M12 3.5a8.5 8.5 0 1 1-8 5.6" stroke-dasharray="2.6 2.4"/><path d="M10.4 9.6 12.4 8v8"/></svg>',
  sel: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.2 12.4 2.7 2.7 5-5.4"/></svg>',
  tick: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  tick2: '<svg viewBox="0 0 24 24"><path d="m2 12.5 4.5 4.5L16 7.5M11.5 16.2l.8.8L21.8 7.5"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.4h.01"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>',
  zin: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4M8 11h6M11 8v6"/></svg>',
  zout: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4M8 11h6"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6zM9 4v14M15 6v14"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M4 12 20 4l-6 16-3-7z"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};
const CM_EMO = [
  ['Smileys', '😀 grin smile happy|😃 smile happy|😄 laugh happy|😁 grin|😆 laugh|😅 sweat nervous laugh|🤣 rofl laugh|😂 joy laugh tears lol|🙂 smile|🙃 upside down|😉 wink|😊 blush smile|😇 angel halo|🥰 love hearts|😍 heart eyes love|🤩 star wow|😘 kiss|😋 yum tasty|😛 tongue|😜 wink tongue crazy|🤪 zany crazy|🤑 money rich|🤗 hug|🤭 oops giggle|🤫 shh quiet secret|🤔 think hmm|🤐 zip mouth|🤨 eyebrow doubt|😐 neutral|😑 meh|😶 silent|😏 smirk|😒 unamused|🙄 eye roll|😬 grimace awkward|😌 relieved calm|😔 pensive sad|😪 sleepy|😴 sleep zzz tired|😷 mask sick|🤒 sick fever|🤕 hurt|🤢 nausea|🤮 vomit|🥵 hot|🥶 cold freezing|🥴 woozy|😵 dizzy|🤯 mind blown|🤠 cowboy|🥳 party celebrate birthday|😎 cool sunglasses|🤓 nerd|🧐 monocle|😕 confused|😟 worried|🙁 frown|😮 wow surprised|😯 hushed|😲 astonished shock|😳 flushed embarrassed|🥺 pleading puppy|😨 fear scared|😰 anxious|😥 sad relieved|😢 cry sad tear|😭 sob cry|😱 scream|😖 confounded|😞 disappointed|😓 sweat|😩 weary|😫 tired|🥱 yawn bored|😤 huff triumph|😡 angry mad|😠 angry|🤬 swear|😈 devil|💀 skull dead|💩 poop|🤡 clown|👻 ghost|👽 alien|🤖 robot|😺 cat smile'],
  ['People and body', '👍 thumbs up yes like ok|👎 thumbs down no|👌 ok perfect|✌️ peace victory|🤞 fingers crossed luck|🤟 love you|🤘 rock|🤙 call|👈 left|👉 right|👆 up|👇 down|☝️ point one|✋ hand stop|🖐️ hand|👋 wave hi hello bye|👏 clap|🙌 hooray|👐 open hands|🤲 palms|🤝 handshake deal|🙏 please thanks pray|💪 strong muscle|🫶 heart hands love|👀 eyes look|🧠 brain smart'],
  ['Hearts and love', '❤️ heart love red|🧡 orange heart|💛 yellow heart|💚 green heart|💙 blue heart|💜 purple heart|🖤 black heart|🤍 white heart|💔 broken heart|💕 hearts love|💖 sparkling heart|💯 hundred perfect|💥 boom|💫 dizzy star|💬 speech talk|💤 zzz sleep'],
  ['Animals', '🐶 dog puppy|🐱 cat kitten|🐭 mouse|🐹 hamster|🐰 rabbit bunny|🦊 fox|🐻 bear|🐼 panda|🐨 koala|🐯 tiger|🦁 lion|🐮 cow|🐷 pig|🐸 frog|🐵 monkey|🐔 chicken|🐧 penguin|🐦 bird|🦄 unicorn|🐝 bee|🦋 butterfly|🐢 turtle|🐍 snake|🐙 octopus|🐬 dolphin|🐳 whale|🦈 shark|🦖 dinosaur'],
  ['Food and drink', '🍎 apple|🍌 banana|🍉 watermelon|🍓 strawberry|🍕 pizza|🍔 burger|🍟 fries|🌭 hot dog|🌮 taco|🍿 popcorn|🍩 donut|🍪 cookie|🎂 cake birthday|🍦 ice cream|🍫 chocolate|🍬 candy sweet|☕ coffee|🥤 drink soda|🧃 juice'],
  ['Activities', '⚽ soccer football|🏀 basketball|🏈 football|⚾ baseball|🎾 tennis|🏐 volleyball|🎮 game controller play|🕹️ joystick arcade|🎲 dice|♟️ chess|🧩 puzzle|🏆 trophy win|🥇 gold medal first|🥈 silver second|🥉 bronze third|🎯 target bullseye|🎉 party tada celebrate|🎊 confetti|🎈 balloon|🎁 gift present|🎵 music note|🎶 music|🎧 headphones|🎨 art paint|🎬 movie film|📸 camera photo'],
  ['Travel and nature', '🚀 rocket|✈️ plane travel|🚗 car|🏎️ race car|🚲 bike|🏠 house home|🏫 school|🌍 world earth globe|🌙 moon night|☀️ sun|⭐ star|🌟 glowing star|✨ sparkles|⚡ lightning|🔥 fire lit|🌈 rainbow|❄️ snow cold|🌊 wave ocean sea|🌸 flower blossom|🌹 rose|🌻 sunflower|🍀 clover luck|🌲 tree'],
  ['Objects', '📱 phone|💻 laptop computer|⌚ watch|📚 books study|✏️ pencil|📝 memo note|📌 pin|📎 paperclip|🔒 lock|🔑 key|💡 idea bulb|⏰ alarm clock|⏳ hourglass wait|📅 calendar date|💰 money bag|🎓 graduation school'],
  ['Symbols', '✅ check yes done|❌ cross no|⭕ circle|❓ question|❗ exclamation|‼️ double exclamation|➕ plus|➖ minus|➡️ right arrow|⬅️ left arrow|🆗 ok|🆒 cool|🆕 new|🔝 top']
].map(([t, s]) => [t, s.split('|').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; })]);
const cmMe = () => SB.user ? SB.user.id : '';
const cmG = () => !!DM.cv && DM.cv.k === 'group';
const cmOnce = m => !!m && !!m.meta && m.meta.once === true;
const cmOwn = m => !!m && !m.deleted_at && (cmOnce(m) || m.kind === 'voice' || m.kind === 'poll' || m.kind === 'loc');
const cmAdm = () => adIsAdmin() || (cmG() && !!DM.grp[DM.cv.id] && DM.grp[DM.cv.id].role === 'admin');
const cmT = (s, R) => { let t = auT(s); Object.keys(R || {}).forEach(k => { t = t.split('{' + k + '}').join(R[k]); }); return t; };
const cmSecs = s => { s = Math.max(0, Math.round(+s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const cmWhen = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const cmRid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const cmIb = (k, i, t, c, x) => `<button class="${c || 'x'}" type="button" data-ch="${k}" aria-label="${esc(auT(t))}" title="${esc(auT(t))}"${x || ''}>${i}</button>`;
const CM_TIMERS = [[0, 'No timer'], [86400, '24 hours'], [604800, '7 days'], [7776000, '90 days']];
const cmTimerName = s => auT((CM_TIMERS.find(x => x[0] === +s) || CM_TIMERS[0])[1]);
const cmNet = e => !navigator.onLine || !e || e.status === 0 || (e.status === undefined && !e.code) || e.status === 502 || e.status === 503 || e.status === 504;
function cmErr(e, fb) {
  const m = String(e && e.message || '');
  if (sbLimit(e)) return sbLimitText(e, 'too many messages');
  const T = [['feature_off', 'This is turned off for now.'], ['cannot_forward', 'This message cannot be forwarded.'], ['once_opened', 'You already opened it.'], ['once_expired', 'This view once message has expired.'], ['once_sender', 'You cannot open your own view once message.'], ['poll_closed', 'This poll is closed.'], ['Bad vote', 'Pick one answer.'], ['not_admin', 'Only group admins can do that.'], ['cannot_pin', 'This message cannot be pinned.'], ['Bad location', 'Could not send the location. Try again.'], ['Write a question', 'Write a question.'], ['bad_words', 'Choose other words.'], ['Bad poll', 'Write 2 to 12 different answers.'], ['Bad voice message', 'Could not send the voice message. Try again.'], ['Attachment too large', 'That voice message is too long.'], ['Bad timer', 'Pick one of the times shown.'], ['Too many stars', 'You have starred too many messages. Unstar some first.']];
  const x = T.find(t => m.indexOf(t[0]) >= 0);
  return x ? auT(x[1]) : soErr2(e, fb);
}
async function cmUrl(p) {
  const k = DM.urls.get(p);
  if (k && k.u && Date.now() - k.at < 3000000) return k.u;
  const c = await sbClient(), { data, error } = await c.storage.from('dm').createSignedUrl(p, 3600);
  if (error || !data) throw error || new Error('no url');
  let u = data.signedUrl;
  try { const x = new URL(u); u = SBN.url(x.pathname + x.search); } catch (e) {}
  DM.urls.set(p, { u, at: Date.now() });
  return u;
}
async function cmTok() {
  const c = await sbClient(), r = await c.auth.getSession(), t = r && r.data && r.data.session ? r.data.session.access_token : null;
  if (!t) throw new Error('Not signed in');
  return t;
}
async function cmBlobOnce(p) {
  const r = await fetch(SBN.url('/storage/v1/object/authenticated/dm/' + p), { headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + await cmTok() }, cache: 'no-store', credentials: 'omit' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return await r.blob();
}
function cmMk(t) {
  const q = DM.fq && DM.fq.q || '';
  if (!q) return esc(t);
  const ql = soFold(q), lo = soFold(t);
  let o = '', i = 0, j;
  while ((j = lo.indexOf(ql, i)) >= 0) { o += esc(t.slice(i, j)) + '<mark>' + esc(t.slice(j, j + q.length)) + '</mark>'; i = j + q.length; }
  return o + esc(t.slice(i));
}
function cmAt(t) {
  const G = cmG() && DM.grp[DM.cv.id];
  if (!G || t.indexOf('@') < 0) return cmMk(t);
  const U = new Map((G.members || []).map(x => [String(x.username || '').toLowerCase(), x])), re = /(^|[^\w@.])@([a-z0-9_.]{3,21})/gi;
  let o = '', i = 0, x;
  while ((x = re.exec(t))) {
    const n = x[2].replace(/\.+$/, ''), u = U.get(n.toLowerCase());
    if (!u) continue;
    const a = x.index + x[1].length;
    o += cmMk(t.slice(i, a)) + `<b class="cm-at${u.id === cmMe() ? ' me' : ''}" translate="no">@${cmMk(n)}</b>`;
    i = a + 1 + n.length; re.lastIndex = i;
  }
  return o + cmMk(t.slice(i));
}
function cmLeaf(s) {
  const re = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
  let o = '', i = 0, x;
  while ((x = re.exec(s))) {
    const u = x[0].replace(/[.,!?;:)\]}'"»]+$/, ''), h = u.length > 4 ? soHref(u) : '';
    if (!h) continue;
    o += cmAt(s.slice(i, x.index)) + `<a class="ch-a" href="${esc(h)}" target="_blank" rel="noopener noreferrer nofollow ugc" data-ch="link">${cmMk(u)}</a>`;
    i = x.index + u.length; re.lastIndex = i;
  }
  return o + cmAt(s.slice(i));
}
function cmIn(s, d) {
  if (d > 3) return cmLeaf(s);
  const ur = /\b(?:https?:\/\/|www\.)[^\s<>"'`]+/gi;
  let mk = s, x;
  while ((x = ur.exec(s))) { const u = x[0].replace(/[.,!?;:)\]}'"»]+$/, ''); if (u.length > 4 && soHref(u)) mk = mk.slice(0, x.index) + '\u0001'.repeat(u.length) + mk.slice(x.index + u.length); ur.lastIndex = x.index + Math.max(1, u.length); }
  const cr = /`([^`\n]+)`/g, er = /(^|[\s([{"'«¿¡])([*_~])(?![\s*_~])([^\n]*?[^\s*_~])\2(?=$|[\s.,!?;:)\]}"'»…-])/g;
  let o = '', p = 0;
  for (;;) {
    cr.lastIndex = er.lastIndex = p;
    const c = cr.exec(mk), e = er.exec(mk), ce = c ? c.index : Infinity, ee = e ? e.index + e[1].length : Infinity;
    if (ce === Infinity && ee === Infinity) break;
    if (ce <= ee) { o += cmLeaf(s.slice(p, ce)) + `<code class="cm-code">${cmMk(s.slice(ce + 1, ce + c[0].length - 1))}</code>`; p = ce + c[0].length; }
    else { const tg = e[2] === '*' ? 'b' : e[2] === '_' ? 'i' : 's', a = ee + 1, z = a + e[3].length; o += cmLeaf(s.slice(p, ee)) + `<${tg}>${cmIn(s.slice(a, z), d + 1)}</${tg}>`; p = z + 1; }
  }
  return o + cmLeaf(s.slice(p));
}
function cmFmt(s) {
  const L = String(s || '').split('\n'), B = [], add = (t, l, n) => { const b = B[B.length - 1]; if (b && b.t === t) b.L.push(l); else B.push({ t, L: [l], n }); };
  for (let i = 0; i < L.length; i++) {
    const l = L[i];
    let x;
    if ((x = /^```(.+)```\s*$/.exec(l))) { B.push({ t: 'pre', L: [x[1]] }); continue; }
    if (/^```/.test(l)) { let j = i + 1; while (j < L.length && !/^```\s*$/.test(L[j])) j++; if (j < L.length) { B.push({ t: 'pre', L: (l.slice(3).trim() ? [l.slice(3)] : []).concat(L.slice(i + 1, j)) }); i = j; continue; } }
    if (l === '>' || l.slice(0, 2) === '> ') { add('q', l.slice(2)); continue; }
    if ((x = /^\s{0,3}[-*•]\s+(.+)$/.exec(l))) { add('ul', x[1]); continue; }
    if ((x = /^\s{0,3}(\d{1,3})[.)]\s+(.+)$/.exec(l))) { add('ol', x[2], +x[1]); continue; }
    add('p', l);
  }
  return B.map(b => b.t === 'pre' ? `<pre class="cm-pre">${cmMk(b.L.join('\n'))}</pre>` : b.t === 'q' ? `<blockquote class="cm-qt">${b.L.map(l => cmIn(l, 0)).join('\n')}</blockquote>` : b.t === 'ul' ? `<ul class="cm-ul">${b.L.map(l => `<li>${cmIn(l, 0)}</li>`).join('')}</ul>` : b.t === 'ol' ? `<ol class="cm-ol"${b.n > 1 ? ` start="${b.n}"` : ''}>${b.L.map(l => `<li>${cmIn(l, 0)}</li>`).join('')}</ol>` : b.L.map(l => cmIn(l, 0)).join('\n')).join('');
}
function cmText(m) {
  const s = m.body || '', long = s.length > 700 || s.split('\n').length > 14, cut = long && !CM.more.has(m.id);
  return `<div class="ch-b${cut ? ' cm-cut' : ''}">${cmFmt(s)}</div>${cut ? `<button class="cm-rm" type="button" data-ch="cmmore">${esc(auT('Read more'))}</button>` : ''}`;
}
const cmCap = m => m.body && !m.deleted_at ? `<div class="ch-b cm-capb">${cmFmt(m.body)}</div>` : '';
const cmFwd = m => m.fwd && !m.deleted_at ? `<span class="cm-fwd">${CM_ICO.fwd}<span>${esc(auT(m.fwd > 4 ? 'Forwarded many times' : 'Forwarded'))}</span></span>` : '';
function cmCls(m) {
  const me = cmMe();
  return (CM.sel && CM.sel.has(+m.id) ? ' cm-on' : '') + (m.meta && Array.isArray(m.meta.mn) && m.meta.mn.indexOf(me) >= 0 && !m.mine ? ' cm-ment' : '') + (m.meta && m.meta.alb && m.kind === 'image' ? ' cm-ab' : '');
}
function cmTime(m, grp, hm, ed) {
  const live = !m.deleted_at, st = live && m.star ? `<i class="cm-si" title="${esc(auT('Starred'))}">${SO_ICO.star}</i>` : '', pn = live && m.pin_at ? `<i class="cm-si" title="${esc(auT('Pinned'))}">${SO_ICO.pin}</i>` : '', ex = live && m.exp_at ? `<i class="cm-si" title="${esc(cmT('Disappears {d}', { d: cmWhen(m.exp_at) }))}">${CM_ICO.clock}</i>` : '', tk = live && m.mine ? '<i class="cm-tk"></i>' : '';
  if (grp && !ed && !st && !pn) return tk ? `<small class="cm-tks">${tk}</small>` : '';
  return `<small>${st}${pn}${ex}${grp ? '' : esc(hm)}${!grp && ed ? ' · ' : ''}${ed}${tk}</small>`;
}
function cmSnip(r) {
  if (!r || r.deleted || r.deleted_at) return '';
  const M = r.meta || {}, o = M.once === true;
  if (r.kind === 'voice') return auT(o ? 'View once voice message' : 'Voice message') + (M.secs && !o ? ' · ' + cmSecs(M.secs) : '');
  if (r.kind === 'image' && o) return auT('View once photo');
  if (r.kind === 'image' && r.body) return auT('Picture') + ' · ' + String(r.body).split('\n')[0].slice(0, 120);
  if (r.kind === 'loc') return auT('Location');
  if (r.kind === 'poll') return cmT('Poll · {q}', { q: M.q || String(r.body || '').split('\n')[0] });
  return '';
}
function cmBody(m) {
  if (cmOnce(m)) return cmOnceHtml(m);
  if (m.kind === 'voice') return cmVoiceHtml(m.id, m.meta || {}, '');
  if (m.kind === 'poll') return cmPollHtml(m);
  if (m.kind === 'loc') return cmLocHtml(m);
  return '';
}
function cmOnceHtml(m) {
  const o = m.once || {}, v = m.kind === 'voice', n = +o.n || 0, exp = (!n && Date.parse(o.exp) < Date.now()) || !!(m.meta && m.meta.gone), lab = auT(v ? 'View once voice message' : 'View once photo');
  let st, btn = false;
  if (m.mine) st = !n ? auT(exp ? 'Expired' : 'Not opened yet') : cmG() ? cmT(n === 1 ? 'Opened by 1 person' : 'Opened by {n} people', { n }) : auT('They opened it');
  else if (o.mine) st = auT('You opened it');
  else if (exp) st = auT('Expired');
  else { st = auT(v ? 'Tap to play it once' : 'Tap to view it once'); btn = true; }
  const h = `${CM_ICO.once}<span class="cm-ot"><b>${esc(lab)}</b><small>${esc(st)}</small></span>`;
  return btn ? `<button class="ch-b cm-once" type="button" data-ch="cmonce">${h}</button>` : `<div class="ch-b cm-once cm-done">${h}</div>`;
}
function cmBars(w, n) {
  w = String(w || ''); n = n || 34;
  let h = '';
  for (let i = 0; i < n; i++) { const c = w.length ? w.charCodeAt(Math.floor(i * w.length / n)) - 97 : 4; h += `<i style="--v:${((Math.max(0, Math.min(15, c)) + 2) / 17).toFixed(2)}"></i>`; }
  return h;
}
function cmVoiceHtml(id, meta, src) {
  const on = CM.auId === id && CM.au && !CM.au.paused, s = +meta.secs || 0;
  return `<div class="cm-vc" data-vid="${id}" data-secs="${s}"${src ? ` data-src="${esc(src)}"` : ` data-vp="${esc(meta.path || '')}"`}><button class="cm-vp" type="button" data-ch="cmplay" aria-label="${esc(auT(on ? 'Pause' : 'Play voice message'))}">${on ? CM_ICO.pause : CM_ICO.play}</button><span class="cm-vw" role="slider" tabindex="0" aria-label="${esc(auT('Voice message position'))}" aria-valuemin="0" aria-valuemax="${Math.round(s)}" aria-valuenow="0" aria-valuetext="${esc(cmSecs(0))}">${cmBars(meta.wave)}</span><span class="cm-vt">${esc(cmSecs(s))}</span><button class="cm-vs" type="button" data-ch="cmspd" aria-label="${esc(auT('Playback speed'))}" title="${esc(auT('Playback speed'))}">${CM.spd}×</button></div>`;
}
function cmPollHtml(m) {
  const P = m.meta || {}, O = Array.isArray(P.opts) ? P.opts : [], V = Array.isArray(m.poll) ? m.poll : [], me = cmMe(), shut = !!P.closed_at, who = new Set();
  V.forEach(v => (v.u || []).forEach(u => who.add(u)));
  const cnt = O.map((_, i) => { const x = V.find(v => +v.o === i); return x && Array.isArray(x.u) ? x.u.length : 0; }), mine = new Set(V.filter(v => (v.u || []).indexOf(me) >= 0).map(v => +v.o)), tot = Math.max(1, who.size);
  return `<div class="cm-poll" role="group" aria-label="${esc(auT('Poll'))}"><span class="cm-pqh">${CM_ICO.poll}<b class="cm-pq" translate="no">${esc(P.q || '')}</b></span><small>${esc(auT(shut ? 'Poll closed' : P.multi ? 'Pick one or more' : 'Pick one'))}</small>${O.map((o, i) => `<button class="cm-po${mine.has(i) ? ' on' : ''}" type="button" data-ch="cmvote" data-o="${i}" aria-pressed="${mine.has(i)}"${shut ? ' disabled' : ''}><span class="so-ck">${SO_ICO.check}</span><span class="cm-pot" translate="no">${esc(o)}</span><b>${cnt[i]}</b><i class="cm-pbar" style="width:${Math.round(cnt[i] / tot * 100)}%"></i></button>`).join('')}<span class="cm-pf"><span>${esc(cmT(who.size === 1 ? '1 person voted' : '{n} people voted', { n: who.size }))}</span>${who.size ? `<button class="au-link" type="button" data-ch="cmvotes">${esc(auT('View votes'))}</button>` : ''}${!shut && (m.mine || cmAdm()) ? `<button class="au-link" type="button" data-ch="cmpclose">${esc(auT('Close poll'))}</button>` : ''}</span></div>`;
}
const cmOsm = (lat, lng, z) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${z}/${lat}/${lng}`;
function cmLocHtml(m) {
  const P = m.meta || {}, lat = +P.lat, lng = +P.lng, ap = P.approx !== false, open = CM.maps.has(+m.id), d = ap ? 0.02 : 0.006;
  if (!isFinite(lat) || !isFinite(lng)) return `<div class="ch-b">${esc(auT('Location'))}</div>`;
  const map = open ? `<iframe class="cm-map" src="https://www.openstreetmap.org/export/embed.html?bbox=${(lng - d).toFixed(5)}%2C${(lat - d).toFixed(5)}%2C${(lng + d).toFixed(5)}%2C${(lat + d).toFixed(5)}&amp;layer=mapnik&amp;marker=${lat}%2C${lng}" title="${esc(auT('Map'))}" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin"></iframe>` : '';
  return `<div class="ch-card cm-loc">${CM_ICO.loc}<div><b>${esc(auT(ap ? 'Approximate location' : 'Exact location'))}</b><span translate="no">${esc(lat.toFixed(ap ? 2 : 5) + ', ' + lng.toFixed(ap ? 2 : 5))}${ap ? ' · ' + esc(auT('about 1 km')) : ''}</span><div class="cm-lb">${open ? '' : `<button class="btn2" type="button" data-ch="cmmap">${CM_ICO.map}<span>${esc(auT('Show map'))}</span></button>`}<a class="btn2" href="${esc(cmOsm(lat, lng, ap ? 14 : 17))}" target="_blank" rel="noopener noreferrer nofollow" data-ch="link">${esc(auT('Open in maps'))}</a></div></div></div>${map}`;
}
Object.assign(DM.sys, {
  pinned: (d, m) => ({ html: `<button class="cm-sysb" type="button" data-ch="jump" data-q="${+d.msg || 0}">${esc(soSysT(m, 'You pinned a message', '{u} pinned a message'))}</button>` }),
  timer: (d, m) => +d.secs ? soSysT(m, 'You turned on disappearing messages: {t}', '{u} turned on disappearing messages: {t}', { t: cmTimerName(d.secs) }) : soSysT(m, 'You turned off disappearing messages', '{u} turned off disappearing messages')
});
function cmTa(ta) {
  const f = ta && ta.closest && ta.closest('#chat .ch-f');
  if (!f) return;
  f.classList.toggle('cm-e', !ta.value.trim() && !DM.ed && cmOn('voice'));
  const c = f.querySelector('.cm-cnt'), n = ta.value.length;
  if (c) { c.hidden = n < 1800; c.textContent = n + ' / 2000'; c.classList.toggle('bad', n >= 2000); }
}
function cmInit(el) {
  const sl = el.querySelector('.so-lh .cg-lslot');
  if (sl) sl.insertAdjacentHTML('beforeend', cmIb('cmstars', SO_ICO.star, 'Starred messages'));
  el.querySelector('.ch-banner').insertAdjacentHTML('afterend', '<div class="cm-pins" hidden></div>');
  const f = el.querySelector('.ch-f'), ta = f.querySelector('textarea'), fi = f.querySelector('input[type=file]:not(.ch-fi)'), ff = f.querySelector('.ch-fi');
  fi.multiple = true; ff.multiple = true;
  ta.insertAdjacentHTML('beforebegin', `<button class="ch-ib cm-eb" type="button" data-ch="cmemo" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(auT('Emoji'))}" title="${esc(auT('Emoji'))}">${CM_ICO.emo}</button>`);
  f.querySelector('.ch-sb').insertAdjacentHTML('afterend', `<button class="ch-sb cm-mic" type="button" data-ch="cmmic" data-gpf="voice" aria-label="${esc(auT('Record a voice message'))}" title="${esc(auT('Hold to record, or tap to start'))}">${CM_ICO.mic}</button><small class="cm-cnt" aria-live="polite" hidden></small>`);
  f.querySelector('.ch-fh').insertAdjacentHTML('afterbegin', `<div class="cm-att" role="group" aria-label="${esc(auT('More ways to send'))}">${cmIb('cmonceimg', CM_ICO.once + `<span>${esc(auT('View once photo'))}</span>`, 'View once photo', 'so-gib')}${cmIb('cmloc', CM_ICO.loc + `<span>${esc(auT('Location'))}</span>`, 'Location', 'so-gib')}${cmIb('cmpoll', CM_ICO.poll + `<span>${esc(auT('Poll'))}</span>`, 'Poll', 'so-gib cm-gonly')}</div><input type="file" class="cm-oi" accept="image/png,image/jpeg,image/webp,image/gif" hidden>`);
  f.classList.toggle('cm-e', cmOn('voice'));
  [['cmonceimg', 'viewonce'], ['cmloc', 'location'], ['cmpoll', 'polls']].forEach(x => { const b = f.querySelector('[data-ch="' + x[0] + '"]'); if (b) b.dataset.gpf = x[1]; });
  const oi = f.querySelector('.cm-oi');
  oi.addEventListener('change', () => { const x = oi.files && oi.files[0]; oi.value = ''; if (x) cmOnceSend(x); });
  const mic = f.querySelector('.cm-mic');
  mic.addEventListener('pointerdown', cmMicDown);
  mic.addEventListener('pointermove', cmMicMove);
  mic.addEventListener('pointerup', cmMicUp);
  mic.addEventListener('pointercancel', cmMicUp);
  mic.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('click', cmClickCap, true);
  el.addEventListener('keydown', cmKeyCap, true);
  el.addEventListener('paste', e => { const L = [...(e.clipboardData && e.clipboardData.files || [])]; if (!L.length || !DM.cv || !e.target.closest('.so-cv')) return; e.preventDefault(); e.stopImmediatePropagation(); cmTray(L); }, true);
  el.addEventListener('drop', e => { const L = [...(e.dataTransfer && e.dataTransfer.files || [])]; if (!DM.cv || !L.length) return; e.preventDefault(); e.stopImmediatePropagation(); el.classList.remove('so-drop'); cmTray(L); }, true);
  el.addEventListener('change', e => { const t = e.target; if (!(t === fi || t === ff) || !t.files || t.files.length < 2) return; e.stopImmediatePropagation(); const L = [...t.files]; t.value = ''; cmTray(L); }, true);
  ta.addEventListener('input', () => { cmTa(ta); cmMpCheck(ta); });
  ta.addEventListener('click', () => cmMpCheck(ta));
  ta.addEventListener('blur', () => setTimeout(() => { if (CM.mp && document.activeElement !== ta && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.cm-mp'))) cmMpX(); }, 150));
  cmOutLoad();
}
function cmClickCap(e) {
  const t = e.target;
  if (CM.emo && !t.closest('.cm-ep') && !t.closest('[data-ch="cmemo"]')) cmEmoX(true);
  if (CM.mp && !t.closest('.cm-mp') && !t.closest('.ch-f textarea')) cmMpX();
  const w = t.closest('.cm-vw');
  if (w) { e.stopImmediatePropagation(); const vc = w.closest('.cm-vc'), r = w.getBoundingClientRect(); cmSeek(vc, Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); return; }
  if (!CM.sel) return;
  const row = t.closest('.ch-m .ch-r[data-mid]');
  if (row && !row.classList.contains('cm-pend')) { e.preventDefault(); e.stopImmediatePropagation(); cmSelTog(+row.dataset.mid); }
}
function cmKeyCap(e) {
  const t = e.target, k = e.key, ta = $('#chat .ch-f textarea');
  if (CM.mp && t === ta && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(k) && !e.isComposing) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (k === 'Escape') { cmMpX(); return; }
    if (k === 'Enter' || k === 'Tab') { cmMpPick(CM.mp.L[CM.mp.i]); return; }
    CM.mp.i = (CM.mp.i + (k === 'ArrowDown' ? 1 : -1) + CM.mp.L.length) % CM.mp.L.length; cmMpDraw(); return;
  }
  if (t.classList && t.classList.contains('cm-vw') && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); e.stopImmediatePropagation(); const vc = t.closest('.cm-vc'), id = +vc.dataset.vid, a = CM.auId === id ? CM.au : null, s = +vc.dataset.secs || 1, d = a && isFinite(a.duration) && a.duration > 0 ? a.duration : s, cur = a ? a.currentTime : 0; cmSeek(vc, Math.min(1, Math.max(0, (cur + (k === 'ArrowLeft' ? -5 : 5)) / d))); return; }
  if (CM.emo && t.closest && t.closest('.cm-ep') && cmEmoKey(e)) return;
  if (k !== 'Escape') return;
  if (CM.emo) { e.preventDefault(); e.stopImmediatePropagation(); cmEmoX(); return; }
  if (CM.rec) { e.preventDefault(); e.stopImmediatePropagation(); cmRecCancel(); return; }
  if (CM.tray && !$('#chat .so-ov') && !$('#chat .so-ask')) { e.preventDefault(); e.stopImmediatePropagation(); cmTrayX(); if (ta) ta.focus({ preventScroll: true }); return; }
  if (CM.sel && !$('#chat .so-ov') && !$('#chat .so-ask')) { e.preventDefault(); e.stopImmediatePropagation(); cmSelX(); return; }
}
function cmOpen() {
  const k = cvKey(DM.cv);
  if (CM.ck === k) return;
  CM.ck = k; CM.pins = []; CM.pi = 0; CM.timer = 0; CM.tk = '';
  if (CM.sel) cmSelX();
  cmEmoX(true); cmMpX();
  if (CM.tray && CM.tray.key !== k) cmTrayX();
  if (CM.rec && cvKey(CM.rec.cv) !== k) cmRecCancel();
  cmPinsDraw();
}
DM.hk.open.push(cmOpen);
function cmThread(r) {
  const k = cvKey(DM.cv), t = +r.timer || 0;
  if (CM.ck !== k) cmOpen();
  CM.pins = Array.isArray(r.pins) ? r.pins : [];
  if (CM.pi >= CM.pins.length) CM.pi = 0;
  if (CM.timer !== t || CM.tk !== k) { CM.timer = t; CM.tk = k; const c = cvRow(DM.cv.k, DM.cv.id); if (c && +c.timer !== t) { c.timer = t; setTimeout(Ameplay.chat.redraw, 0); } }
  cmPinsDraw();
}
function cmHead(el) {
  el.classList.toggle('cm-grp', cmG());
  cmAttSync();
}
const cmOn = n => typeof gpOn !== 'function' || gpOn(n);
const cmOff = e => /feature_off/.test(String(e && e.message || ''));
function cmAttSync() {
  const a = $('#chat .cm-att');
  if (a) a.hidden = !(cmOn('viewonce') || cmOn('location') || (cmG() && cmOn('polls')));
}
function cmFt() {
  if (CM.ft || typeof gpFeat !== 'function') return;
  CM.ft = 1;
  [['voice', 'Voice messages'], ['polls', 'Polls'], ['viewonce', 'View once'], ['timers', 'Disappearing messages'], ['location', 'Location'], ['location_exact', 'Exact location']].forEach(x => { gpFeatAdd(x[0], x[1], 'Chat'); gpFeat(x[0], cmFtSync); });
}
function cmFtSync() {
  const ta = $('#chat .ch-f textarea');
  if (ta) cmTa(ta);
  cmAttSync();
  if (!cmOn('voice') && CM.rec) cmRecCancel();
  if (!cmOn('viewonce')) { if (CM.rec && CM.rec.once) { CM.rec.once = false; cmRecDraw(); } if (CM.tray && CM.tray.once) { CM.tray.once = false; cmTrayDraw(); } }
  if (CM.loc && (!cmOn('location') || (!CM.loc.ap && !cmOn('location_exact')))) { if (cmOn('location')) cmLocDraw(); else { CM.loc = null; if ($('#chat .cm-locb')) soOvX(); } }
}
setTimeout(cmFt, 0);
function cmPinsDraw() {
  const p = $('#chat .cm-pins');
  if (!p) return;
  const L = CM.pins.filter(x => !blHas(x.from));
  if (!L.length || !DM.cv) { p.hidden = true; p.innerHTML = ''; return; }
  const i = CM.pi % L.length, x = L[i];
  p.innerHTML = `<button class="cm-pb" type="button" data-ch="cmpin" data-q="${+x.id}" aria-label="${esc(cmT('Pinned message {i} of {n}. Go to the message', { i: i + 1, n: L.length }))}">${SO_ICO.pin}<span class="cm-pbt"><b>${esc(L.length > 1 ? cmT('Pinned message {i} of {n}', { i: i + 1, n: L.length }) : auT('Pinned message'))}</b><span translate="no">${esc(dmSnip(x))}</span></span>${L.length > 1 ? `<span class="cm-pdots" aria-hidden="true">${L.map((_, j) => `<i${j === i ? ' class="on"' : ''}></i>`).join('')}</span>` : ''}</button>`;
  p.hidden = false;
}
function cmTicks() {
  const box = $('#chat .ch-m'), cv = DM.cv;
  if (!box || !cv) return;
  const me = cmMe(), g = cv.k === 'group', O = (Array.isArray(DM.seen) ? DM.seen : []).filter(x => x && x.u !== me);
  let last = null;
  DM.msgs.forEach(m => { if (m.mine && m.kind !== 'system' && !m.deleted_at) last = m; });
  box.querySelectorAll('.cm-tks.on').forEach(e => e.classList.remove('on'));
  DM.msgs.forEach(m => {
    if (!m.mine || m.deleted_at || m.kind === 'system') return;
    const el = box.querySelector('[data-mid="' + m.id + '"] .cm-tk');
    if (!el) return;
    let s;
    if (g) s = O.length && O.every(x => +x.r >= m.id) ? 'rd' : O.length && O.every(x => +x.g >= m.id) ? 'dl' : 'st';
    else { const x = O[0] || {}; s = m.read_at || +x.r >= m.id ? 'rd' : m.got_at || +x.g >= m.id ? 'dl' : 'st'; }
    if (el.dataset.s !== s) { el.dataset.s = s; el.className = 'cm-tk ' + s; el.innerHTML = s === 'st' ? CM_ICO.tick : CM_ICO.tick2; el.title = auT(s === 'rd' ? 'Read' : s === 'dl' ? 'Delivered' : 'Sent'); el.setAttribute('aria-label', el.title); el.setAttribute('role', 'img'); }
    if (m === last) { const p = el.closest('.cm-tks'); if (p) p.classList.add('on'); }
  });
}
function cmSeen() {
  cmTicks(); cmOutDraw();
  if (CM.sel) cmSelDraw();
}
function cmGot(L) {
  if (DM.miss || !SB.user) return;
  const me = cmMe(), X = [];
  L.forEach(c => { const k = c.k + ':' + c.id, u = +c.last_id || 0; if (+c.unread > 0 && c.last_from && c.last_from !== me && u > (CM.got[k] || 0)) { CM.got[k] = u; X.push({ k: c.k, i: c.id, u }); } });
  if (X.length) adRpc('chat_got', { p_list: X.slice(0, 60) }).catch(() => {});
}
function cmPv(c) {
  const m = c && c.last_meta || {}, n = +m.opened || 0;
  if (m.once !== true || c.last_del || !n) return '';
  return auT(c.last_kind === 'voice' ? 'View once voice message' : 'View once photo') + ' · ' + (!c.last_mine ? auT('You opened it') : c.k === 'group' ? cmT(n === 1 ? 'Opened by 1 person' : 'Opened by {n} people', { n }) : auT('They opened it'));
}
const CMR = {};
function cmRdMark(cv, n) {
  if (!cv) return;
  const k = cv.k + ':' + cv.id;
  if (n === undefined) CMR[k] = Date.now(); else if (!(+n > 0)) delete CMR[k];
}
function cmRdSkip(p) {
  const k = p && SB.user && p.f === SB.user.id ? p.k + ':' + p.i : '', t = k && CMR[k];
  if (!t) return false;
  delete CMR[k];
  return Date.now() - t < 5000;
}
function cmMeta(cv, v) {
  if (!cv || cv.k !== 'group' || v.indexOf('@') < 0) return null;
  const G = DM.grp[cv.id], me = cmMe(), U = new Map(((G && G.members) || []).filter(x => x.id !== me).map(x => [String(x.username || '').toLowerCase(), x.id])), S2 = new Set(), re = /(^|[^\w@.])@([a-z0-9_.]{3,21})/gi;
  let x;
  while ((x = re.exec(v))) { const id = U.get(x[2].replace(/\.+$/, '').toLowerCase()); if (id) S2.add(id); }
  return S2.size ? { mn: [...S2].slice(0, 40) } : null;
}
function cmMenu(I, m, g, adm) {
  const once = cmOnce(m), me = m.mine, at = I.findIndex(x => x && x.t === auT('Reply'));
  if (once) { for (let i = I.length - 1; i >= 0; i--) if (I[i] && (I[i].t === auT('Reply') || I[i].t === auT('Open picture'))) I.splice(i, 1); }
  if (DM.miss) return;
  const A = [];
  if (m.kind === 'poll' && m.meta && m.meta.q) A.push({ t: auT('Copy text'), i: SO_ICO.copy, fn: () => soCopy(m.meta.q + '\n' + (m.meta.opts || []).map(o => '- ' + o).join('\n')) });
  if (cmFwdOk(m)) A.push({ t: auT('Forward'), i: CM_ICO.fwd, fn: () => cmFwdOpen([m]) });
  if (!once) A.push({ t: auT(m.star ? 'Unstar' : 'Star'), i: SO_ICO.star, fn: () => cmStar([m], !m.star) });
  if (!once && (!g || adm || adIsAdmin())) A.push({ t: auT(m.pin_at ? 'Unpin' : 'Pin'), i: SO_ICO.pin, fn: () => cmPin(m, !m.pin_at) });
  A.push({ t: auT('Select messages'), i: CM_ICO.sel, fn: () => cmSelOn(m) });
  if (me) A.push({ t: auT('Message info'), i: SO_ICO.info, fn: () => cmInfo(m) });
  if (Array.isArray(m.reacts) && m.reacts.length) A.push({ t: auT('Reactions'), i: CM_ICO.emo, fn: () => rxWho(m) });
  const j = at >= 0 ? at + 1 : I.findIndex(x => x && !x.rx && x !== '-');
  I.splice(j < 0 ? I.length : j, 0, ...A);
  const d = I.findIndex(x => x && x.t === auT(me ? 'Delete' : 'Delete for everyone'));
  const h = { t: auT('Delete for me'), i: SO_ICO.trash, danger: true, fn: () => cmHideAsk([m]) };
  if (d >= 0) I.splice(d, 0, h); else I.push('-', h);
}
function cmCvMenu(I, k, id, c) {
  if (DM.miss) return;
  const t = cvIs(k, id) && CM.tk === cvKey({ k, id }) ? CM.timer : c && +c.timer || 0;
  I.push({ t: auT('Starred messages'), i: SO_ICO.star, fn: () => cmStarred({ k, id }) });
  if (c && cmOn('timers')) I.push({ t: t ? cmT('Disappearing messages: {t}', { t: cmTimerName(t) }) : auT('Disappearing messages'), i: CM_ICO.clock, fn: () => cmTimer(k, id) });
}
function cmUndo(txt, fn) {
  const so = $('#chat .so-cv');
  if (!so) return;
  let u = so.querySelector('.cm-undo');
  clearTimeout(CM.undoT);
  if (!u) { u = document.createElement('div'); u.className = 'cm-undo'; u.setAttribute('role', 'status'); so.querySelector('.ch-rb').before(u); }
  CM.undo = fn;
  u.innerHTML = `<span>${esc(txt)}</span>${fn ? `<button class="au-link" type="button" data-ch="cmundo">${esc(auT('Undo'))}</button>` : ''}`;
  CM.undoT = setTimeout(() => { CM.undo = null; if (u.isConnected) u.remove(); }, 8000);
}
async function cmAct(k, b, m) {
  const cv = DM.cv;
  if (k === 'cmstars') { cmStarred(null); return; }
  if (k === 'cmplay') { cmPlay(b); return; }
  if (k === 'cmspd') { CM.spd = CM.spd === 1 ? 1.5 : CM.spd === 1.5 ? 2 : 1; if (CM.au) CM.au.playbackRate = CM.spd; document.querySelectorAll('.cm-vs').forEach(x => { x.textContent = CM.spd + '×'; }); return; }
  if (k === 'cmsgo') { soOvX(true); const kk = b.dataset.k, c = b.dataset.c, id = +b.dataset.id; if (!cvIs(kk, c)) await cvOpen({ k: kk, id: c }); dmJump(id); return; }
  if (k === 'cmsun') { const id = +b.dataset.id; try { await adRpc('chat_star', { p_msgs: [id], p_on: false }); const r = b.closest('.cm-sr'); if (r) r.remove(); const x = DM.msgs.find(y => y.id === id); if (x) dmSwap(Object.assign({}, x, { star: false })); toast(auT('Message unstarred')); } catch (e) { toast(cmErr(e)); } return; }
  if (k === 'cmftog') { cmFwdTog(b); return; }
  if (k === 'cmfsend') { cmFwdSend(b); return; }
  if (k === 'cmtset') { cmTimerSet(b); return; }
  if (k === 'cmlocmode') { if (CM.loc) { CM.loc.ap = b.dataset.v === '1'; CM.loc.p = null; cmLocDraw(); } return; }
  if (k === 'cmlocget') { cmLocGet(); return; }
  if (k === 'cmlocsend') { cmLocSend(b); return; }
  if (k === 'cmpadd') { cmPollAdd(); return; }
  if (k === 'cmpdel') { const r = b.closest('.cm-popt'); if (r && b.closest('.cm-ovp').querySelectorAll('.cm-popt').length > 2) { r.remove(); cmPollNote(); } return; }
  if (k === 'cmpmulti') { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on); return; }
  if (k === 'cmpsend') { cmPollSend(b); return; }
  if (k === 'cmundo') { const fn = CM.undo; CM.undo = null; const u = $('#chat .cm-undo'); if (u) u.remove(); if (fn) { try { await fn(); } catch (e) { toast(cmErr(e)); } } return; }
  if (k === 'cmtrayx') { cmTrayX(); return; }
  if (k === 'cmtrayrm') { const T = CM.tray, i = +b.dataset.i; if (T && T.items[i]) { if (T.items[i].u) URL.revokeObjectURL(T.items[i].u); T.items.splice(i, 1); if (!T.items.length) cmTrayX(); else cmTrayDraw(); } return; }
  if (k === 'cmtrayonce') { const T = CM.tray; if (T) { T.once = !T.once; cmTrayDraw(); } return; }
  if (k === 'cmtraysend') { cmTraySend(b); return; }
  if (k === 'cmtrayadd') { $('#chat .ch-fi').click(); return; }
  if (k === 'cmretry') { const o = CM.out.find(x => x.lid === +b.dataset.lid); if (o) cmOutSend(o); return; }
  if (k === 'cmdrop') { CM.out = CM.out.filter(x => x.lid !== +b.dataset.lid); cmOutSave(); cmOutDraw(); return; }
  if (k === 'cmemo') { if (CM.emo) cmEmoX(); else cmEmoOpen({ mode: 'ta' }); return; }
  if (k === 'cmemoi') { cmEmoPick(b.dataset.e); return; }
  if (k === 'cmmp') { cmMpPick(CM.mp && CM.mp.L[+b.dataset.i]); return; }
  if (k === 'cmmic') { if (Date.now() - CM.ptr < 700) return; cmRecStart(false); return; }
  if (k === 'cmrecx') { cmRecCancel(); return; }
  if (k === 'cmrecp') { cmRecPause(); return; }
  if (k === 'cmrecs') { cmRecSend(); return; }
  if (k === 'cmreconce') { if (CM.rec) { CM.rec.once = !CM.rec.once; cmRecDraw(); } return; }
  if (k === 'cmselx') { cmSelX(); return; }
  if (k === 'cmselcopy') { cmSelCopy(); return; }
  if (k === 'cmselstar') { const L = cmSelMsgs().filter(x => !cmOnce(x)); cmStar(L, !L.every(x => x.star)); return; }
  if (k === 'cmselfwd') { cmFwdOpen(cmSelMsgs()); return; }
  if (k === 'cmseldel') { cmHideAsk(cmSelMsgs()); return; }
  if (!cv) return;
  if (k === 'cmonceimg') { dmFileTip(false); $('#chat .cm-oi').click(); return; }
  if (k === 'cmloc') { dmFileTip(false); cmLoc(); return; }
  if (k === 'cmpoll') { dmFileTip(false); cmPollNew(); return; }
  if (k === 'cmpin') { const L = CM.pins.filter(x => !blHas(x.from)); if (!L.length) return; const x = L[CM.pi % L.length]; CM.pi = (CM.pi + 1) % L.length; cmPinsDraw(); dmJump(+x.id); const p = $('#chat .cm-pb'); if (p) p.focus({ preventScroll: true }); return; }
  if (!m) return;
  if (k === 'cmmore') { CM.more.add(m.id); dmSwap(m); return; }
  if (k === 'cmmap') { CM.maps.add(m.id); dmSwap(m); return; }
  if (k === 'cmonce') { cmOnceOpen(m); return; }
  if (k === 'cmvote') { cmVote(m, +b.dataset.o); return; }
  if (k === 'cmvotes') { cmVotes(m); return; }
  if (k === 'cmpclose') { if (!await soAsk({ t: auT('Close this poll?'), b: auT('Nobody can vote or change their vote after that. The results stay.'), ok: auT('Close poll') })) return; try { await adRpc('chat_poll_close', { p_msg: m.id }); dmThread(); } catch (e) { toast(cmErr(e)); } }
}
function cmSelMsgs() { return CM.sel ? DM.msgs.filter(m => CM.sel.has(m.id) && !m.deleted_at) : []; }
function cmSelOn(m) {
  CM.sel = new Set([m.id]);
  const el = $('#chat');
  el.classList.add('cm-selm');
  let b = el.querySelector('.cm-selb');
  if (!b) { b = document.createElement('div'); b.className = 'cm-selb'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', auT('Selected messages')); el.querySelector('.so-cv .ch-f').before(b); }
  cmSelDraw();
  const x = b.querySelector('[data-ch="cmselx"]'); if (x) x.focus({ preventScroll: true });
}
function cmSelTog(id) {
  const m = DM.msgs.find(x => x.id === id);
  if (!CM.sel || !m || m.kind === 'system' || m.deleted_at) return;
  if (CM.sel.has(id)) CM.sel.delete(id); else if (CM.sel.size < 100) CM.sel.add(id); else toast(auT('You can select up to 100 messages.'));
  if (!CM.sel.size) { cmSelX(); return; }
  cmSelDraw();
}
function cmSelDraw() {
  const el = $('#chat'), b = el && el.querySelector('.cm-selb');
  if (!b || !CM.sel) return;
  const L = cmSelMsgs(), n = L.length, cf = n && L.every(cmFwdOk), cs = L.filter(x => !cmOnce(x)), st = cs.length && cs.every(x => x.star);
  el.querySelectorAll('.ch-m .ch-r[data-mid]').forEach(r => { const on = CM.sel.has(+r.dataset.mid); r.classList.toggle('cm-on', on); const mb = r.querySelector('.ch-mb'); if (mb) mb.setAttribute('aria-pressed', String(on)); });
  b.innerHTML = `${cmIb('cmselx', SO_ICO.x, 'Cancel selection')}<span class="cm-seln" aria-live="polite">${esc(cmT(n === 1 ? '1 selected' : '{n} selected', { n }))}</span>${cmIb('cmselcopy', SO_ICO.copy, 'Copy', 'x', L.some(x => x.kind === 'text' || x.kind === 'poll') ? '' : ' disabled')}${cmIb('cmselstar', SO_ICO.star, st ? 'Unstar' : 'Star', 'x' + (st ? ' on' : ''), cs.length ? '' : ' disabled')}${cmIb('cmselfwd', CM_ICO.fwd, 'Forward', 'x', cf ? '' : ' disabled')}${cmIb('cmseldel', CM_ICO.trash, 'Delete for me', 'x', n ? '' : ' disabled')}`;
}
function cmSelX() {
  CM.sel = null;
  const el = $('#chat');
  if (!el) return;
  el.classList.remove('cm-selm');
  const b = el.querySelector('.cm-selb'); if (b) b.remove();
  el.querySelectorAll('.ch-r.cm-on').forEach(r => r.classList.remove('cm-on'));
  el.querySelectorAll('.ch-mb[aria-pressed]').forEach(x => x.removeAttribute('aria-pressed'));
}
function cmSelCopy() {
  const L = cmSelMsgs().filter(x => x.kind === 'text' || x.kind === 'poll');
  if (!L.length) return;
  soCopy(L.length === 1 ? L[0].body || '' : L.map(x => `[${cmWhen(x.at)}] ${x.mine ? auT('You') : soUName(x.from, null, x.name)}: ${x.body || ''}`).join('\n'));
  cmSelX();
}
async function cmHideAsk(L) {
  L = (L || []).filter(Boolean);
  if (!L.length) return;
  if (!await soAsk({ t: L.length > 1 ? cmT('Delete {n} messages for you?', { n: L.length }) : auT('Delete this message for you?'), b: auT('They disappear from this chat for you only. The others still see them. Staff can still review reported messages.'), ok: auT('Delete for me'), danger: true })) return;
  const ids = L.map(m => m.id);
  try { await adRpc('chat_hide', { p_msgs: ids }); } catch (e) { toast(cmErr(e, 'Could not delete. Try again.')); return; }
  const S2 = new Set(ids);
  if (DM.rp && S2.has(DM.rp.id)) { DM.rp = null; dmBar(); }
  if (DM.ed && S2.has(DM.ed.id)) dmBarX();
  DM.msgs = DM.msgs.filter(m => !S2.has(m.id));
  cmSelX(); dmRender(); dmPoll();
  const key = cvKey(DM.cv);
  cmUndo(L.length > 1 ? cmT('{n} messages deleted for you', { n: L.length }) : auT('Message deleted for you'), async () => { await adRpc('chat_hide', { p_msgs: ids, p_on: false }); if (cvKey(DM.cv) === key) dmThread(true); dmPoll(); });
}
async function cmStar(L, on) {
  L = (L || []).filter(m => m && !cmOnce(m) && !m.deleted_at);
  if (!L.length) return;
  try { await adRpc('chat_star', { p_msgs: L.map(m => m.id), p_on: !!on }); } catch (e) { toast(cmErr(e)); return; }
  L.forEach(m => { const x = DM.msgs.find(y => y.id === m.id); if (x) dmSwap(Object.assign({}, x, { star: !!on })); });
  if (CM.sel) { cmSelX(); }
  toast(on ? (L.length > 1 ? cmT('{n} messages starred', { n: L.length }) : auT('Message starred')) : (L.length > 1 ? cmT('{n} messages unstarred', { n: L.length }) : auT('Message unstarred')));
}
async function cmStarred(cv) {
  const ov = soOv(auT('Starred messages'), '<i class="sk sk-row"></i>'.repeat(3), { cls: 'cm-ovs' });
  let r;
  try { r = await adRpc('chat_starred', cv ? { p_kind: cv.k, p_id: cv.id } : {}); }
  catch (e) { if (ov.isConnected) ov.querySelector('.so-ovb').innerHTML = `<div class="so-empty"><span>${esc(cmErr(e, 'Could not load. Check your connection and try again.'))}</span></div>`; return; }
  if (!ov.isConnected) return;
  const M = new Map(((r && r.msgs) || []).map(m => [+m.id, m])), L = ((r && r.stars) || []).map(s => ({ s, m: M.get(+s.id) })).filter(x => x.m && !(x.m.from !== cmMe() && blHas(x.m.from)));
  ov.querySelector('.so-ovb').innerHTML = (cv ? `<p class="so-ovp">${esc(cmT('Starred messages in {c}. Only you see your stars.', { c: cvTitle(cv) }))}</p>` : `<p class="so-ovp">${esc(auT('Your starred messages from all your chats. Only you see your stars.'))}</p>`) + (L.length ? L.map(({ s, m }) => { const nm = m.from === cmMe() ? auT('You') : soUName(m.from, s.k === 'group' ? s.c : null, m.name); return `<div class="cm-sr"><button class="cm-srb" type="button" data-ch="cmsgo" data-k="${esc(s.k)}" data-c="${esc(s.c)}" data-id="${+m.id}"><span class="cm-srh"><b translate="no">${esc(nm)}</b>${cv ? '' : `<span translate="no">${esc(cvTitle({ k: s.k, id: s.c }))}</span>`}<time>${esc(cmWhen(m.at))}</time></span><span class="cm-srt" translate="no">${esc(dmSnip(m))}</span></button>${cmIb('cmsun', SO_ICO.star, 'Unstar', 'x cm-sun', ` data-id="${+m.id}"`)}</div>`; }).join('') : `<div class="so-empty">${SO_ICO.star}<b>${esc(auT('No starred messages'))}</b><span>${esc(auT('Star a message from its menu to find it here later.'))}</span></div>`);
}
async function cmPin(m, on) {
  try { await adRpc('chat_msg_pin', { p_msg: m.id, p_on: !!on }); toast(auT(on ? 'Message pinned' : 'Message unpinned')); CM.pi = 0; dmThread(); }
  catch (e) { toast(cmErr(e)); }
}
async function cmInfo(m) {
  const ov = soOv(auT('Message info'), '<i class="sk sk-row"></i>'.repeat(2), { cls: 'cm-ovi' });
  let r;
  try { r = await adRpc('chat_info', { p_msg: m.id }); }
  catch (e) { if (ov.isConnected) ov.querySelector('.so-ovb').innerHTML = `<div class="so-empty"><span>${esc(cmErr(e, 'Could not load. Check your connection and try again.'))}</span></div>`; return; }
  if (!ov.isConnected || !r) return;
  const tm = t => t === true ? '' : cmWhen(t), row = (l, v, i) => `<div class="cm-ir">${i || ''}<span class="so-ft"><b>${esc(l)}</b><small>${esc(v)}</small></span></div>`, once = cmOnce(m);
  let h = `<div class="cm-ipv"><div class="ch-r me"><div class="ch-bw">${m.kind === 'text' ? `<div class="ch-b">${cmFmt(String(m.body || '').slice(0, 400))}</div>` : `<div class="ch-b">${esc(dmSnip(m))}</div>`}</div></div></div>`;
  if (r.k === 'dm') {
    h += row(auT('Sent'), cmWhen(r.sent), `<span class="cm-tk st">${CM_ICO.tick}</span>`) + row(auT('Delivered'), r.got ? cmWhen(r.got) : auT('Not yet'), `<span class="cm-tk dl">${CM_ICO.tick2}</span>`);
    h += r.rr ? row(auT('Read'), r.read ? cmWhen(r.read) : auT('Not yet'), `<span class="cm-tk rd">${CM_ICO.tick2}</span>`) : `<p class="so-ovp">${esc(auT('Read receipts are off, so read times are not shown.'))}</p>`;
    if (once) h += row(auT('They opened it'), r.opened ? cmWhen(r.opened) : auT('Not yet'), `<span class="cm-tk">${CM_ICO.once}</span>`);
  } else {
    const P = (r.people || []).filter(p => !blHas(p.u)), R = P.filter(p => p.read), D = P.filter(p => !p.read && p.got), N = P.filter(p => !p.read && !p.got), O = P.filter(p => p.opened);
    const ppl = (t, L, f) => L.length ? `<div class="so-sh">${esc(t)} — ${L.length}</div>` + L.map(p => `<div class="cm-ir"><span class="pic" style="--h:${soHue(p.u)}">${soInit(p.name || p.username)}</span><span class="so-ft"><b translate="no">${esc(soUName(p.u, DM.cv && DM.cv.id, p.name))}</b><small>${esc(f(p))}</small></span></div>`).join('') : '';
    h += row(auT('Sent'), cmWhen(r.sent));
    if (once) h += ppl(auT('Opened by'), O, p => tm(p.opened));
    h += ppl(auT('Read by'), R, p => tm(p.read)) + ppl(auT('Delivered to'), D, p => tm(p.got)) + ppl(auT('Not delivered yet'), N, () => '');
    if (!r.rr) h += `<p class="so-ovp">${esc(auT('Your read receipts are off, so you do not see who read your messages.'))}</p>`;
    else h += `<p class="so-ovp">${esc(auT('People who turned off read receipts are shown as delivered.'))}</p>`;
  }
  ov.querySelector('.so-ovb').innerHTML = h;
}
const cmFwdOk = m => !!m && !m.deleted_at && !cmOnce(m) && ['text', 'image', 'file', 'voice'].indexOf(m.kind) >= 0;
function cmFwdOpen(L) {
  L = (L || []).filter(cmFwdOk);
  if (!L.length) { toast(auT('This message cannot be forwarded.')); return; }
  CM.fwd = { L, sel: [], q: '' };
  const ov = soOv(auT('Forward to…'), `<p class="so-ovp">${esc(auT(L.length > 1 ? 'Pick up to 5 chats. The messages are marked as forwarded.' : 'Pick up to 5 chats. The message is marked as forwarded.'))}</p><label class="so-sr">${SO_ICO.find}<input type="search" class="cm-fq" placeholder="${esc(auT('Search chats'))}" aria-label="${esc(auT('Search chats'))}" autocomplete="off" maxlength="40"></label><div class="so-gsel"></div><div class="so-gl" role="group" aria-label="${esc(auT('Chats'))}"></div><div class="so-gf"><span class="note cm-fnote" role="status"></span><button class="btn2 pri" type="button" data-ch="cmfsend" disabled>${esc(auT('Forward'))}</button></div>`, { cls: 'cm-ovf' });
  ov.querySelector('.cm-fq').addEventListener('input', e => { CM.fwd.q = soFold(e.target.value.trim().replace(/^@/, '')); cmFwdDraw(); });
  if (!FR.list) frLoad().then(cmFwdDraw);
  cmFwdDraw();
}
function cmFwdList() {
  const C = DM.inbox.filter(c => c.k === 'group' || (soFriend(c.id) && !blHas(c.id))).map(c => ({ k: c.k, id: c.id, t: cvTitle(c), u: c.k === 'dm' ? (soFriend(c.id) || {}).username || '' : '', at: Date.parse(c.last_at) || 0 }));
  const has = new Set(C.filter(c => c.k === 'dm').map(c => c.id));
  (FR.list || []).forEach(f => { if (!has.has(f.friend_id) && !blHas(f.friend_id)) C.push({ k: 'dm', id: f.friend_id, t: f.display_name || f.username || '?', u: f.username || '', at: 0 }); });
  return C.sort((a, b) => b.at - a.at || a.t.localeCompare(b.t));
}
function cmFwdDraw() {
  const ov = $('#chat .cm-ovf'), F = CM.fwd;
  if (!ov || !F) return;
  const q = F.q, on = c => F.sel.some(x => x.k === c.k && x.id === c.id), L = cmFwdList().filter(c => !q || soFold(c.t).includes(q) || soFold(c.u).includes(q)), full = F.sel.length >= 5;
  ov.querySelector('.so-gl').innerHTML = L.length ? L.map(c => { const s = on(c); return `<button class="so-gr${s ? ' on' : ''}" type="button" role="checkbox" aria-checked="${s}" data-ch="cmftog" data-k="${c.k}" data-id="${esc(c.id)}"${!s && full ? ' aria-disabled="true"' : ''}>${cvAv({ k: c.k, id: c.id })}<span class="so-ft"><b translate="no">${esc(c.t)}</b><small translate="no">${esc(c.k === 'group' ? auT('Group chat') : '@' + c.u)}</small></span><span class="so-ck">${SO_ICO.check}</span></button>`; }).join('') : `<div class="so-empty"><span>${esc(q ? cmT('Nothing matches “{q}”.', { q }) : auT('No chats yet.'))}</span></div>`;
  ov.querySelectorAll('.so-gl img[data-path]:not([src])').forEach(dmImg);
  ov.querySelector('.so-gsel').innerHTML = F.sel.map(c => `<button class="so-chip" type="button" data-ch="cmftog" data-k="${c.k}" data-id="${esc(c.id)}" aria-label="${esc(cmT('Remove {u}', { u: cvTitle(c) }))}"><span translate="no">${esc(cvTitle(c))}</span>${SO_ICO.x}</button>`).join('');
  ov.querySelector('[data-ch="cmfsend"]').disabled = !F.sel.length;
  ov.querySelector('.cm-fnote').textContent = cmT('{n} of {m} chats', { n: F.sel.length, m: 5 });
}
function cmFwdTog(b) {
  const F = CM.fwd;
  if (!F) return;
  if (b.getAttribute('aria-disabled') === 'true') { toast(auT('You can forward to up to 5 chats at once.')); return; }
  const k = b.dataset.k, id = b.dataset.id, i = F.sel.findIndex(x => x.k === k && x.id === id);
  if (i >= 0) F.sel.splice(i, 1); else F.sel.push({ k, id });
  cmFwdDraw();
  const n = $(`#chat .cm-ovf .so-gl [data-id="${CSS.escape(id)}"]`); if (n && b.closest('.so-gl')) n.focus({ preventScroll: true });
}
const CM_MIME = { webm: 'audio/webm', ogg: 'audio/ogg', m4a: 'audio/mp4' };
async function cmCopyFile(m, t) {
  const p = m.meta && m.meta.path;
  if (!p) throw new Error('Bad file');
  const r = await fetch(await cmUrl(p), { credentials: 'omit' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const blob = await r.blob(), ext = String(p.split('.').pop() || '').toLowerCase(), path = SB.user.id + '/' + t.id + '/' + fxId() + '.' + ext;
  await fxPut('dm', path, blob, CM_MIME[ext] || FX_EXT[ext] || blob.type);
  return { path, name: m.meta.name || m.body || '' };
}
async function cmFwdSend(b) {
  const F = CM.fwd, ov = $('#chat .cm-ovf');
  if (!F || !ov || !F.sel.length) return;
  const note = ov.querySelector('.cm-fnote'), L = F.L.slice().sort((a, c) => a.id - c.id);
  if (L.length * F.sel.length > 25) { note.textContent = auT('That is too many at once. Forward up to 25 messages in total.'); return; }
  b.disabled = true; b.classList.add('is-busy');
  let ok = 0, err = null;
  for (const t of F.sel) for (const m of L) {
    try { const meta = m.kind === 'text' ? null : await cmCopyFile(m, t); await adRpc('chat_forward', { p_msg: m.id, p_kind: t.k, p_id: t.id, p_meta: meta }); ok++; }
    catch (e) { err = e; if (sbLimit(e)) break; }
  }
  track('dm', { act: 'forward' });
  const one = F.sel.length === 1 ? F.sel[0] : null;
  if (err && !ok) { b.disabled = false; b.classList.remove('is-busy'); note.textContent = cmErr(err, 'Could not forward. Try again.'); return; }
  CM.fwd = null; soOvX(true); if (CM.sel) cmSelX();
  toast(auT(err ? 'Some messages could not be forwarded.' : 'Forwarded'));
  dmPoll();
  if (one && !cvIs(one.k, one.id)) cvOpen(one); else if (one) dmThread();
}
function cmPlay(b) {
  const vc = b.closest('.cm-vc');
  if (!vc) return;
  const id = +vc.dataset.vid;
  if (CM.au && CM.auId === id) { if (CM.au.paused) CM.au.play().catch(() => {}); else CM.au.pause(); return; }
  cmVcStart(vc, 0);
}
async function cmVcStart(vc, f) {
  const id = +vc.dataset.vid;
  cmStop();
  let src = vc.dataset.src || '';
  CM.auId = id;
  if (!src) { try { src = await cmUrl(vc.dataset.vp); } catch (e) { CM.auId = 0; toast(auT('Could not play the voice message.')); return; } }
  if (CM.auId !== id) return;
  const a = new Audio(), sync = () => cmVcDraw(id);
  a.preload = 'auto'; a.src = src; a.playbackRate = CM.spd;
  CM.au = a;
  ['play', 'pause', 'timeupdate', 'loadedmetadata'].forEach(k => a.addEventListener(k, sync));
  a.addEventListener('ended', () => { try { a.currentTime = 0; } catch (e) {} a.pause(); sync(); });
  a.addEventListener('error', () => { if (CM.au === a) { toast(auT('Could not play the voice message.')); cmStop(); } });
  if (f) a.addEventListener('loadedmetadata', () => { const d = isFinite(a.duration) && a.duration > 0 ? a.duration : +vc.dataset.secs || 0; try { a.currentTime = f * d; } catch (e) {} }, { once: true });
  a.play().catch(() => {});
}
function cmStop() {
  const a = CM.au, id = CM.auId;
  CM.au = null; CM.auId = 0;
  if (a) { try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {} }
  if (id) cmVcDraw(id);
}
function cmSeek(vc, f) {
  if (!vc) return;
  const id = +vc.dataset.vid, a = CM.auId === id ? CM.au : null;
  if (!a) { cmVcStart(vc, f); return; }
  const d = isFinite(a.duration) && a.duration > 0 ? a.duration : +vc.dataset.secs || 0;
  try { a.currentTime = f * d; } catch (e) {}
  cmVcDraw(id);
}
function cmVcDraw(id) {
  document.querySelectorAll('.cm-vc[data-vid="' + id + '"]').forEach(vc => {
    const a = CM.auId === id ? CM.au : null, on = !!a && !a.paused, s = +vc.dataset.secs || 0, d = a && isFinite(a.duration) && a.duration > 0 ? a.duration : s, t = a ? a.currentTime : 0, f = d ? Math.min(1, t / d) : 0, B = vc.querySelectorAll('.cm-vw i'), p = vc.querySelector('.cm-vp'), w = vc.querySelector('.cm-vw');
    B.forEach((x, i) => x.classList.toggle('on', a ? (i + 0.5) / B.length <= f : false));
    p.innerHTML = on ? CM_ICO.pause : CM_ICO.play; p.setAttribute('aria-label', auT(on ? 'Pause' : 'Play voice message'));
    vc.querySelector('.cm-vt').textContent = cmSecs(a && (on || t > 0) ? t : s);
    vc.classList.toggle('on', on);
    w.setAttribute('aria-valuenow', String(Math.round(t))); w.setAttribute('aria-valuetext', cmSecs(t));
  });
}
async function cmMicOk() {
  let st = 'prompt';
  try { st = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) {}
  if (st === 'granted') return true;
  if (st === 'denied') { await soAsk({ t: auT('Your microphone is blocked'), b: auT('To send voice messages, allow the microphone for this site in your browser settings (the lock or settings icon next to the address), then try again.'), ok: auT('OK') }); return false; }
  let seen = false;
  try { seen = localStorage.getItem('gameplay:cm:mic') === '1'; } catch (e) {}
  if (seen && st !== 'prompt') return true;
  return !!await soAsk({ t: auT('Send a voice message?'), b: auT('Your browser will now ask to use your microphone. It only records while you hold the button, or until you press Send. Voice messages can be up to 2 minutes, and staff can listen to one if it is reported.'), ok: auT('Continue') });
}
function cmMicDown(e) {
  if (CM.rec || !DM.cv || e.button > 0) return;
  e.preventDefault();
  const b = e.currentTarget;
  try { b.setPointerCapture(e.pointerId); } catch (x) {}
  CM.hold = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, t: setTimeout(() => { if (CM.hold) { CM.hold.on = true; cmRecStart(true); } }, 260) };
}
function cmMicMove(e) {
  const H = CM.hold, R = CM.rec;
  if (!H || !H.on || e.pointerId !== H.id || !R || R.lock) return;
  const dx = e.clientX - H.x, dy = e.clientY - H.y;
  if (dx < -90) { CM.hold = null; cmRecCancel(); return; }
  if (dy < -70) { R.lock = true; R.hold = false; CM.hold = null; cmRecDraw(); }
  else { const s = $('#chat .cm-rech'); if (s) s.style.transform = `translateX(${Math.min(0, dx) * 0.5}px)`; }
}
function cmMicUp(e) {
  const H = CM.hold;
  CM.ptr = Date.now();
  if (!H || e.pointerId !== H.id) return;
  clearTimeout(H.t); CM.hold = null;
  if (!H.on) { if (e.type === 'pointerup') cmRecStart(false); return; }
  if (CM.rec && !CM.rec.lock) { if (e.type === 'pointercancel') cmRecCancel(); else cmRecSend(); }
}
async function cmRecStart(hold) {
  const cv = DM.cv;
  if (!cv || CM.rec || CM.recBusy || DM.miss) return;
  if (!window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast(auT('Voice messages do not work in this browser.')); return; }
  CM.recBusy = true;
  try {
    let ok = true, st = 'prompt';
    try { st = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) {}
    if (st !== 'granted') { if (hold && CM.hold) CM.hold = null; hold = false; ok = await cmMicOk(); }
    if (!ok || !cvIs(cv.k, cv.id)) return;
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { await soAsk({ t: auT('Your microphone is blocked'), b: auT('To send voice messages, allow the microphone for this site in your browser settings (the lock or settings icon next to the address), then try again.'), ok: auT('OK') }); return; }
    try { localStorage.setItem('gameplay:cm:mic', '1'); } catch (e) {}
    if (hold && !CM.hold) { s.getTracks().forEach(t => t.stop()); return; }
    const T = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    let mr;
    try { mr = new MediaRecorder(s, T ? { mimeType: T, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 }); } catch (e) { mr = new MediaRecorder(s); }
    const R = CM.rec = { cv, s, mr, ch: [], lv: [], t0: performance.now(), acc: 0, paused: false, lock: !hold, hold, once: false, type: mr.mimeType || T };
    try { const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(s).connect(an); R.ac = ac; R.an = an; R.buf = new Uint8Array(an.fftSize); } catch (e) {}
    mr.ondataavailable = e => { if (e.data && e.data.size) R.ch.push(e.data); };
    mr.start(250);
    cmStop();
    R.iv = setInterval(cmRecTick, 100);
    $('#chat').classList.add('cm-recm');
    cmRecDraw();
  } finally { CM.recBusy = false; }
}
const cmRecSecs = R => (R.acc + (R.paused ? 0 : performance.now() - R.t0)) / 1000;
function cmRecTick() {
  const R = CM.rec;
  if (!R) return;
  if (!R.paused && R.an) { R.an.getByteTimeDomainData(R.buf); let s = 0; for (let i = 0; i < R.buf.length; i++) { const v = (R.buf[i] - 128) / 128; s += v * v; } R.lv.push(Math.sqrt(s / R.buf.length)); }
  else if (!R.paused) R.lv.push(0.1);
  const t = cmRecSecs(R);
  if (t >= 120 && !R.paused) { cmRecPause(true); toast(auT('Voice messages can be up to 2 minutes.')); }
  const tm = $('#chat .cm-rect'); if (tm) tm.textContent = cmSecs(t);
  const w = $('#chat .cm-recw');
  if (w) { const L = R.lv.slice(-40), mx = Math.max(0.05, ...R.lv); w.innerHTML = L.map(v => `<i style="--v:${Math.max(0.12, Math.min(1, v / mx)).toFixed(2)}"></i>`).join(''); }
}
function cmWave(L) {
  if (!L.length) return '';
  const n = 64, mx = Math.max(0.05, ...L);
  let o = '';
  for (let i = 0; i < n; i++) { const a = Math.floor(i * L.length / n), b = Math.max(a + 1, Math.floor((i + 1) * L.length / n)); let s = 0; for (let j = a; j < b && j < L.length; j++) s = Math.max(s, L[j]); o += String.fromCharCode(97 + Math.round(Math.min(1, s / mx) * 15)); }
  return o;
}
function cmRecDraw() {
  const R = CM.rec, f = $('#chat .ch-f');
  if (!f) return;
  let b = f.querySelector('.cm-rec');
  if (!R) { if (b) b.remove(); $('#chat').classList.remove('cm-recm'); return; }
  if (!b) { b = document.createElement('div'); b.className = 'cm-rec'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', auT('Recording a voice message')); f.append(b); }
  if (!R.lock) { b.innerHTML = `<span class="cm-recd" aria-hidden="true"></span><span class="cm-rect">${esc(cmSecs(cmRecSecs(R)))}</span><span class="cm-rech">${CM_ICO.prev}<span>${esc(auT('Slide left to cancel'))}</span></span><span class="cm-recl" title="${esc(auT('Slide up to lock'))}">${CM_ICO.lock}</span>`; b.classList.remove('lk'); return; }
  b.classList.add('lk');
  b.innerHTML = `${cmIb('cmrecx', CM_ICO.trash, 'Delete the recording', 'ch-ib')}<span class="cm-recd${R.paused ? ' p' : ''}" aria-hidden="true"></span><span class="cm-rect">${esc(cmSecs(cmRecSecs(R)))}</span><span class="cm-recw" aria-hidden="true"></span>${cmIb('cmrecp', R.paused ? CM_ICO.mic : CM_ICO.pause, R.paused ? 'Continue recording' : 'Pause recording', 'ch-ib', cmRecSecs(R) >= 120 && R.paused ? ' disabled' : '')}<button class="ch-ib cm-reco${R.once ? ' on' : ''}" type="button" data-ch="cmreconce" data-gpf="viewonce" aria-pressed="${R.once}" aria-label="${esc(auT('View once'))}" title="${esc(auT('View once'))}">${CM_ICO.once}</button>${cmIb('cmrecs', CM_ICO.send, 'Send the voice message', 'ch-sb')}`;
  cmRecTick();
  const s = b.querySelector('[data-ch="cmrecs"]'); if (s && !b.contains(document.activeElement)) s.focus({ preventScroll: true });
}
function cmRecPause(cap) {
  const R = CM.rec;
  if (!R) return;
  if (!R.paused) { R.acc += performance.now() - R.t0; R.paused = true; try { R.mr.pause(); } catch (e) {} }
  else if (!cap && cmRecSecs(R) < 120) { R.t0 = performance.now(); R.paused = false; try { R.mr.resume(); } catch (e) {} }
  if (R.lock) cmRecDraw();
}
function cmRecStop(R) {
  return new Promise(res => {
    clearInterval(R.iv);
    const fin = () => { try { R.s.getTracks().forEach(t => t.stop()); } catch (e) {} try { if (R.ac) R.ac.close(); } catch (e) {} res(new Blob(R.ch, { type: (R.type || 'audio/webm').split(';')[0] })); };
    if (R.mr.state === 'inactive') { fin(); return; }
    R.mr.addEventListener('stop', fin, { once: true });
    try { R.mr.stop(); } catch (e) { fin(); }
  });
}
async function cmRecCancel() {
  const R = CM.rec;
  if (!R) return;
  CM.rec = null; CM.hold = null;
  await cmRecStop(R);
  cmRecDraw();
  const ta = $('#chat .ch-f textarea'); if (ta && !auCoarse()) ta.focus({ preventScroll: true });
}
async function cmRecSend() {
  const R = CM.rec;
  if (!R || R.busy) return;
  R.busy = true;
  const secs = cmRecSecs(R), wave = cmWave(R.lv), once = R.once, cv = R.cv;
  const blob = await cmRecStop(R);
  CM.rec = null; cmRecDraw();
  if (secs < 0.8 || !blob.size) { toast(auT('Hold the button to record, then let go to send.')); return; }
  if (blob.size > 3e6) { auMsg2('That voice message is too long.', 'bad'); return; }
  if (once && !await cmOnceAsk(true)) return;
  const base = blob.type || 'audio/webm', ext = /mp4|m4a|aac/.test(base) ? 'm4a' : /ogg/.test(base) ? 'ogg' : 'webm', mime = CM_MIME[ext], path = SB.user.id + '/' + cv.id + '/' + fxId() + '.' + ext, pid = cvPid();
  auMsg2('Sending the voice message…');
  try {
    await fxPut('dm', path, new Blob([blob], { type: mime }), mime);
    await cvSend(cv, 'voice', null, Object.assign({ path, secs: Math.min(125, Math.round(secs * 10) / 10), wave }, once ? { once: true } : {}));
    if (cvPid() === pid) auMsg2('');
  } catch (e) { soSaid(pid, e && e.status !== undefined && !e.code ? fxErr(e) : cmErr(e, 'Could not send the voice message. Try again.'), 'bad'); }
}
function cmOnceAsk(v) {
  return soAsk({ t: auT(v ? 'Send as a view once voice message?' : 'Send as a view once photo?'), b: auT(v ? 'They can play it one time, then it is gone from the chat. Staff keep it for 30 days in case it is reported.' : 'They can open it one time, then it is gone from the chat. Staff keep it for 30 days in case it is reported.'), w: auT('They can still take a screenshot or a photo of the screen. Only send what you are happy for them to keep.'), ok: auT('Send') });
}
async function cmPic(f) {
  if (f.size > 25e6) throw Object.assign(new Error('too big'), { local: auT('That picture is too big. Pick one under 25 MB.') });
  let blob = f, ext = 'gif', w = 0, h = 0;
  const bm = await createImageBitmap(f);
  w = bm.width; h = bm.height;
  if (f.type !== 'image/gif' || f.size > FX.IMG) {
    const k = Math.min(1, 1600 / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k)), c2 = document.createElement('canvas');
    c2.width = cw; c2.height = ch;
    c2.getContext('2d').drawImage(bm, 0, 0, cw, ch);
    blob = await new Promise(r => c2.toBlob(r, 'image/webp', .85));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c2.toBlob(r, 'image/jpeg', .85));
    ext = blob.type === 'image/webp' ? 'webp' : 'jpg'; w = cw; h = ch;
  }
  if (bm.close) bm.close();
  return { blob, ext, w, h };
}
async function cmOnceSend(f) {
  const cv = DM.cv, pid = cvPid();
  if (!cv || !SB.user) return;
  if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) { auMsg2('Pick a picture (PNG, JPEG, WebP or GIF).', 'bad'); return; }
  if (!cmOn('viewonce')) { toast(auT('This is turned off for now.')); return; }
  if (!await cmOnceAsk(false)) return;
  auMsg2('Sending the picture…');
  try {
    const p = await cmPic(f), path = SB.user.id + '/' + cv.id + '/' + fxId() + '.' + p.ext;
    await fxPut('dm', path, p.blob, p.blob.type || 'image/' + p.ext);
    await cvSend(cv, 'image', null, { path, w: p.w, h: p.h, once: true });
    if (cvPid() === pid) auMsg2('');
  } catch (e) { soSaid(pid, e && e.local ? e.local : sbLimit(e) || cmOff(e) ? cmErr(e) : 'Could not send the picture. Try another one.', 'bad'); }
}
async function cmOnceOpen(m) {
  if (CM.onceBusy) return;
  CM.onceBusy = true;
  try {
    let r;
    try { r = await adRpc('chat_once_open', { p_msg: m.id }); } catch (e) { toast(cmErr(e, 'Could not open it. Try again.')); dmThread(); return; }
    let blob;
    try { blob = await cmBlobOnce(r.path); } catch (e) { toast(auT('Could not open it. Try again within a minute.')); return; }
    cmOnceView(m, URL.createObjectURL(blob), r);
  } finally { CM.onceBusy = false; }
}
function cmLvMake(cls, label) {
  const host = soHostEl(), w = document.createElement('div');
  w.className = 'cm-lv ' + cls; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', label);
  w._from = document.activeElement;
  w.addEventListener('keyup', e => e.stopPropagation());
  w.addEventListener('contextmenu', e => { if (e.target.closest('img')) e.preventDefault(); });
  host.append(w);
  return w;
}
function cmLvX(w) {
  if (!w || !w.isConnected) return;
  w.remove();
  const f = w._from;
  if (f && f.isConnected) try { f.focus({ preventScroll: true }); } catch (e) {}
}
function cmTrap(w, e) {
  if (e.key !== 'Tab') return false;
  const F = [...w.querySelectorAll('button:not([disabled]),[tabindex="0"]')].filter(x => x.offsetParent !== null), i = F.indexOf(document.activeElement);
  if (!F.length) return false;
  e.preventDefault(); F[(i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus();
  return true;
}
function cmOnceView(m, url, r) {
  const v = r.kind === 'voice', nm = soUName(m.from, null, m.name), w = cmLvMake('cm-lv1', auT(v ? 'View once voice message' : 'View once photo'));
  w.innerHTML = `<div class="cm-lvh"><span class="cm-lvn"><b translate="no">${esc(nm)}</b><small>${esc(auT(v ? 'View once voice message' : 'View once photo'))} · ${esc(cmWhen(m.at))}</small></span><button class="x" type="button" data-lv="rep" aria-haspopup="menu" aria-label="${esc(auT('Report'))}" title="${esc(auT('Report'))}">${SO_ICO.flag}</button><button class="x" type="button" data-lv="x" aria-label="${esc(auT('Close'))}" title="${esc(auT('Close'))}">${SO_ICO.x}</button></div><div class="cm-lvs">${v ? `<div class="cm-lvv">${cmVoiceHtml(-m.id, { secs: r.secs, wave: r.wave }, url)}</div>` : `<img src="${esc(url)}" alt="${esc(auT('View once photo'))}" draggable="false">`}</div><p class="cm-lvp">${esc(auT(v ? 'You can play this voice message as long as this window is open. When you close it, it is gone from the chat.' : 'When you close this photo, it is gone from the chat.'))}</p>`;
  const done = () => { if (CM.auId === -m.id) cmStop(); URL.revokeObjectURL(url); cmLvX(w); document.removeEventListener('keydown', key, true); dmThread(); };
  const key = e => { if (!w.isConnected) return; if (MN.el) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); return; } if (cmTrap(w, e)) e.stopPropagation(); };
  document.addEventListener('keydown', key, true);
  w.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('[data-lv],[data-ch]');
    if (!b) { if (e.target === w) done(); return; }
    if (b.dataset.lv === 'x') { done(); return; }
    if (b.dataset.lv === 'rep') { soMenu(SO_REP.map(([x, t]) => ({ t: auT(t), fn: () => dmReport(m, x) })), { el: b, kb: true }); return; }
    if (b.dataset.ch) cmAct(b.dataset.ch, b, m);
  });
  const vw = w.querySelector('.cm-vw');
  if (vw) vw.addEventListener('click', e => { e.stopPropagation(); const r2 = vw.getBoundingClientRect(); cmSeek(vw.closest('.cm-vc'), Math.min(1, Math.max(0, (e.clientX - r2.left) / r2.width))); });
  w.querySelector('[data-lv="x"]').focus({ preventScroll: true });
  if (v) { const b = w.querySelector('.cm-vp'); if (b) cmPlay(b); }
}
function cmView(src) {
  const box = $('#chat .ch-m');
  if (!box || !src) return false;
  const im = [...box.querySelectorAll('.ch-pic img')].find(i => i.src === src), row = im && im.closest('[data-mid]');
  if (!row) return false;
  const L = DM.msgs.filter(m => m.kind === 'image' && !m.deleted_at && !cmOnce(m) && m.meta && m.meta.path && !(!m.mine && blHas(m.from) && !DM.shown.has(m.id))), i = L.findIndex(m => m.id === +row.dataset.mid);
  if (i < 0) return false;
  const w = cmLvMake('cm-lvp2', auT('Picture'));
  CM.vw = { L, i, z: 1, x: 0, y: 0, w, P: new Map() };
  w.innerHTML = `<div class="cm-lvh"><span class="cm-lvn"></span>${cmIb('cmvzo', CM_ICO.zout, 'Zoom out')}${cmIb('cmvzi', CM_ICO.zin, 'Zoom in')}${cmIb('cmvdl', CM_ICO.dl, 'Download')}${cmIb('cmvx', SO_ICO.x, 'Close')}</div><div class="cm-lvs"><img alt="" draggable="false"></div>${cmIb('cmvp', CM_ICO.prev, 'Previous picture', 'x cm-lvb cm-lvpv')}${cmIb('cmvn', CM_ICO.next, 'Next picture', 'x cm-lvb cm-lvnx')}<p class="cm-lvp cm-lvc" hidden></p>`;
  const key = e => {
    if (!w.isConnected) { document.removeEventListener('keydown', key, true); return; }
    if (MN.el || $('.so-ask')) return;
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); cmViewX(); document.removeEventListener('keydown', key, true); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); cmViewGo(k === 'ArrowLeft' ? -1 : 1); return; }
    if (k === '+' || k === '=') { e.preventDefault(); e.stopPropagation(); cmViewZ(1.4); return; }
    if (k === '-') { e.preventDefault(); e.stopPropagation(); cmViewZ(1 / 1.4); return; }
    if (k === '0') { e.preventDefault(); e.stopPropagation(); cmViewZ(0); return; }
    if (cmTrap(w, e)) { e.stopPropagation(); return; }
    e.stopPropagation();
  };
  document.addEventListener('keydown', key, true);
  w.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('[data-ch]');
    if (!b) { if (e.target === w || e.target.classList.contains('cm-lvs')) { cmViewX(); document.removeEventListener('keydown', key, true); } return; }
    const k = b.dataset.ch;
    if (k === 'cmvx') { cmViewX(); document.removeEventListener('keydown', key, true); }
    else if (k === 'cmvp' || k === 'cmvn') cmViewGo(k === 'cmvp' ? -1 : 1);
    else if (k === 'cmvzi' || k === 'cmvzo') cmViewZ(k === 'cmvzi' ? 1.4 : 1 / 1.4);
    else if (k === 'cmvdl') cmViewDl(b);
  });
  const st = w.querySelector('.cm-lvs');
  st.addEventListener('wheel', e => { e.preventDefault(); cmViewZ(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  st.addEventListener('dblclick', e => { e.preventDefault(); cmViewZ(CM.vw.z > 1 ? 0 : 2.5); });
  st.addEventListener('pointerdown', e => { const V = CM.vw; if (!V) return; V.P.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); try { st.setPointerCapture(e.pointerId); } catch (x) {} if (V.P.size === 2) { const [a, b] = [...V.P.values()]; V.d0 = Math.hypot(a.x - b.x, a.y - b.y); V.z0 = V.z; } });
  st.addEventListener('pointermove', e => {
    const V = CM.vw; if (!V || !V.P.has(e.pointerId)) return;
    const p = V.P.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (V.P.size === 2 && V.d0) { const [a, b] = [...V.P.values()]; V.z = Math.min(5, Math.max(1, V.z0 * Math.hypot(a.x - b.x, a.y - b.y) / V.d0)); if (V.z === 1) V.x = V.y = 0; cmViewApply(); }
    else if (V.z > 1) { V.x += dx; V.y += dy; cmViewApply(); }
  });
  const up = e => { const V = CM.vw; if (!V || !V.P.has(e.pointerId)) return; const p = V.P.get(e.pointerId); V.P.delete(e.pointerId); if (V.P.size < 2) V.d0 = 0; if (V.z === 1 && e.type === 'pointerup' && Math.abs(p.x - p.x0) > 60 && Math.abs(p.x - p.x0) > Math.abs(p.y - p.y0) * 1.5) cmViewGo(p.x < p.x0 ? 1 : -1); };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  cmViewDraw();
  w.querySelector('[data-ch="cmvx"]').focus({ preventScroll: true });
  return true;
}
async function cmViewDraw() {
  const V = CM.vw;
  if (!V) return;
  const m = V.L[V.i], w = V.w, img = w.querySelector('.cm-lvs img'), nm = m.mine ? auT('You') : soUName(m.from, null, m.name), cap = w.querySelector('.cm-lvc');
  V.z = 1; V.x = V.y = 0; cmViewApply();
  w.querySelector('.cm-lvn').innerHTML = `<b translate="no">${esc(nm)}</b><small>${esc(cmWhen(m.at))}${V.L.length > 1 ? ' · ' + esc(cmT('{i} of {n}', { i: V.i + 1, n: V.L.length })) : ''}</small>`;
  cap.hidden = !m.body; cap.textContent = m.body || '';
  w.querySelector('[data-ch="cmvp"]').hidden = V.i <= 0;
  w.querySelector('[data-ch="cmvn"]').hidden = V.i >= V.L.length - 1;
  img.alt = auT('Picture from {u}').replace('{u}', nm);
  const want = m.id;
  try { const u = await cmUrl(m.meta.path); if (CM.vw === V && V.L[V.i].id === want) img.src = u; } catch (e) { img.removeAttribute('src'); img.alt = auT('Picture not available'); }
}
function cmViewApply() { const V = CM.vw; if (!V) return; const img = V.w.querySelector('.cm-lvs img'); img.style.transform = `translate(${V.x}px,${V.y}px) scale(${V.z})`; img.style.cursor = V.z > 1 ? 'grab' : 'zoom-in'; }
function cmViewZ(f) { const V = CM.vw; if (!V) return; V.z = f === 0 ? 1 : Math.min(5, Math.max(1, V.z * f)); if (V.z === 1) V.x = V.y = 0; cmViewApply(); }
function cmViewGo(d) { const V = CM.vw; if (!V) return; const j = V.i + d; if (j < 0 || j >= V.L.length) return; V.i = j; cmViewDraw(); }
function cmViewX() { const V = CM.vw; CM.vw = null; if (V) cmLvX(V.w); }
async function cmViewDl(b) {
  const V = CM.vw;
  if (!V) return;
  const m = V.L[V.i], ext = String(m.meta.path.split('.').pop() || 'jpg').toLowerCase();
  b.disabled = true;
  try {
    const r = await fetch(await cmUrl(m.meta.path), { credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const u = URL.createObjectURL(await r.blob()), a = document.createElement('a');
    a.href = u; a.download = 'gameplay-picture-' + m.id + '.' + ext; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  } catch (e) { toast(auT('Could not download the picture. Try again.')); }
  finally { b.disabled = false; }
}
function cmTray(L) {
  const cv = DM.cv;
  if (!cv || !SB.user || DM.miss) return false;
  L = [...(L || [])].filter(Boolean);
  if (!L.length) return true;
  dmFileTip(false);
  const k = cvKey(cv), T = CM.tray && CM.tray.key === k ? CM.tray : (CM.tray = { key: k, cv, items: [], once: false, cap: '' });
  for (const f of L) {
    if (T.items.length >= 10) { toast(auT('You can send up to 10 files at once.')); break; }
    const img = /^image\/(png|jpeg|webp|gif)$/.test(f.type);
    T.items.push({ f, img, u: img ? URL.createObjectURL(f) : '' });
  }
  cmTrayDraw();
  return true;
}
function cmTrayDraw() {
  const T = CM.tray, so = $('#chat .so-cv');
  if (!so) return;
  let w = so.querySelector('.cm-tray');
  if (!T) { if (w) w.remove(); return; }
  const cap = w && w.querySelector('.cm-tcap');
  if (cap) T.cap = cap.value;
  if (!w) { w = document.createElement('div'); w.className = 'cm-tray'; w.setAttribute('role', 'group'); w.setAttribute('aria-label', auT('Ready to send')); so.querySelector('.ch-rb').before(w); }
  const P = T.items.filter(x => x.img), one = P.length === 1 && T.items.length === 1;
  if (!one) T.once = false;
  const sz = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  w.innerHTML = `<div class="cm-trh"><b>${esc(T.items.length === 1 ? auT('Send 1 file') : cmT('Send {n} files', { n: T.items.length }))}</b>${cmIb('cmtrayadd', CM_ICO.plus, 'Add more')}${cmIb('cmtrayx', SO_ICO.x, 'Cancel')}</div><div class="cm-trl">${T.items.map((x, i) => `<div class="cm-tri${x.img ? '' : ' doc'}">${x.img ? `<img src="${esc(x.u)}" alt="">` : `${FX_ICO.file}<span translate="no">${esc(x.f.name || 'file')}</span><small>${esc(sz(x.f.size || 0))}</small>`}${cmIb('cmtrayrm', SO_ICO.x, 'Remove', 'x cm-trx', ` data-i="${i}"`)}</div>`).join('')}</div><div class="cm-trf"><input type="text" class="cm-tcap" maxlength="1000" placeholder="${esc(auT(P.length ? 'Add a caption…' : 'Add a message…'))}" aria-label="${esc(auT('Caption'))}" value="${esc(T.cap || '')}">${one ? `<button class="ch-ib cm-reco${T.once ? ' on' : ''}" type="button" data-ch="cmtrayonce" data-gpf="viewonce" aria-pressed="${T.once}" aria-label="${esc(auT('View once'))}" title="${esc(auT('View once'))}">${CM_ICO.once}</button>` : ''}${cmIb('cmtraysend', SO_ICO.send, 'Send', 'ch-sb')}</div>`;
  const c = w.querySelector('.cm-tcap');
  c.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); cmTraySend(w.querySelector('[data-ch="cmtraysend"]')); } });
  if (!auCoarse()) c.focus({ preventScroll: true });
}
function cmTrayX() {
  const T = CM.tray;
  CM.tray = null;
  if (T) T.items.forEach(x => { if (x.u) URL.revokeObjectURL(x.u); });
  cmTrayDraw();
}
async function cmTraySend(b) {
  const T = CM.tray, w = $('#chat .cm-tray');
  if (!T || !w || T.busy) return;
  const cv = T.cv, pid = cvPid(), cap = w.querySelector('.cm-tcap').value.trim(), P = T.items.filter(x => x.img), D = T.items.filter(x => !x.img), alb = P.length > 1 ? cmRid(10) : '';
  if (T.once && !await cmOnceAsk(false)) return;
  T.busy = true; if (b) { b.disabled = true; b.classList.add('is-busy'); }
  let n = 0, sent = 0;
  const tot = T.items.length;
  try {
    for (const x of P) {
      auMsg2(cmT('Sending {i} of {n}…', { i: ++n, n: tot }));
      const p = await cmPic(x.f), path = SB.user.id + '/' + cv.id + '/' + fxId() + '.' + p.ext;
      await fxPut('dm', path, p.blob, p.blob.type || 'image/' + p.ext);
      await cvSend(cv, 'image', sent === 0 && cap ? cap : null, Object.assign({ path, w: p.w, h: p.h }, alb ? { alb } : {}, T.once ? { once: true } : {}));
      sent++;
    }
    if (cap && !P.length) { await cvSend(cv, 'text', cap, cmMeta(cv, cap), null); }
    for (const x of D) {
      auMsg2(cmT('Sending {i} of {n}…', { i: ++n, n: tot }));
      const r = await fxPrep(x.f);
      if (r.err) throw Object.assign(new Error('bad'), { local: r.err });
      const it = r.it, path = SB.user.id + '/' + cv.id + '/' + fxId() + '.' + it.ext;
      await fxPut('dm', path, it.blob, it.mime);
      await cvSend(cv, it.img ? 'image' : 'file', null, it.img ? { path, w: it.w, h: it.h } : { path, name: it.name });
      if (it.url) URL.revokeObjectURL(it.url);
      sent++;
    }
    cmTrayX();
    if (cvPid() === pid) auMsg2('');
  } catch (e) {
    if (CM.tray === T) { T.items = T.items.slice(sent); T.busy = false; cmTrayDraw(); }
    soSaid(pid, e && e.local ? e.local : cmOff(e) ? cmErr(e) : sbLimit(e) || /not friends|not_member|locked/i.test(e && e.message || '') ? soErr(e) : e && e.status !== undefined && !e.code ? fxErr(e) : 'Could not send. Try again.', 'bad');
  }
}
function cmOutLoad() {
  if (!SB.user) return;
  try { const L = JSON.parse(localStorage.getItem('gameplay:cm:out:' + SB.user.id) || '[]'); if (Array.isArray(L)) CM.out = L.filter(o => o && o.cv && typeof o.body === 'string').map(o => Object.assign(o, { lid: ++CM.ol, st: 'fail', q: true })); } catch (e) {}
}
function cmOutSave() {
  if (!SB.user) return;
  try { const L = CM.out.filter(o => !o.id).map(o => ({ cv: o.cv, key: o.key, body: o.body, at: o.at })); if (L.length) localStorage.setItem('gameplay:cm:out:' + SB.user.id, JSON.stringify(L.slice(-30))); else localStorage.removeItem('gameplay:cm:out:' + SB.user.id); } catch (e) {}
}
function cmPend(cv, v, rp) {
  const o = { lid: ++CM.ol, cv: { k: cv.k, id: cv.id }, key: cvKey(cv), body: v, rp: rp || null, st: 'wait', q: !navigator.onLine, at: Date.now(), id: 0 };
  CM.out.push(o);
  cmOutDraw();
  const box = $('#chat .ch-m'); if (box) box.scrollTop = box.scrollHeight;
  return o;
}
function cmSent(o, id) {
  if (!o) return;
  o.id = +id || -1; o.sentAt = Date.now(); o.st = 'sent';
  cmOutSave(); cmOutDraw();
}
function cmFail(o, e) {
  if (!o) return false;
  if (cmNet(e)) { o.st = 'fail'; o.n = (o.n || 0) + 1; o.q = !navigator.onLine || o.n < 4; if (navigator.onLine && o.q) setTimeout(() => { if (CM.out.indexOf(o) >= 0 && o.st === 'fail') cmOutSend(o); }, 2500 * o.n); cmOutSave(); cmOutDraw(); return true; }
  CM.out = CM.out.filter(x => x !== o); cmOutSave(); cmOutDraw();
  return false;
}
async function cmOutSend(o) {
  if (o.st === 'wait') return;
  o.st = 'wait'; cmOutDraw();
  try { cmSent(o, await cvSend(o.cv, 'text', o.body, cmMeta(o.cv, o.body), o.rp ? o.rp.id : null)); }
  catch (e) { if (!cmFail(o, e)) toast(soErr(e)); }
}
function cmOutDraw() {
  const box = $('#chat .ch-m'), k = cvKey(DM.cv);
  CM.out = CM.out.filter(o => !(o.id && (o.id < 0 || o.key !== k || Date.now() - (o.sentAt || 0) > 15000 || DM.msgs.some(m => m.id === o.id))));
  if (!box) return;
  let w = box.querySelector('.cm-out');
  const L = CM.out.filter(o => o.key === k);
  if (!L.length) { if (w) w.remove(); return; }
  if (!w) { w = document.createElement('div'); w.className = 'cm-out'; }
  if (w !== box.lastElementChild) box.append(w);
  w.innerHTML = L.map(o => `<div class="ch-r me cm-pend" data-lid="${o.lid}"><div class="ch-ln"><div class="ch-bw">${o.rp ? dmQuote(o.rp) : ''}<div class="ch-b">${cmFmt(o.body)}</div></div></div><small>${o.st === 'fail' ? `<span class="cm-fl">${CM_ICO.warn}<span>${esc(auT(o.q ? 'Waiting for the connection' : 'Not sent'))}</span></span> · <button class="au-link" type="button" data-ch="cmretry" data-lid="${o.lid}">${esc(auT('Retry'))}</button> · <button class="au-link" type="button" data-ch="cmdrop" data-lid="${o.lid}">${esc(auT('Delete'))}</button>` : `<i class="cm-tk wt">${CM_ICO.clock}</i>${esc(auT('Sending…'))}`}</small></div>`).join('');
}
addEventListener('online', () => { CM.out.filter(o => o.st === 'fail' && o.q).forEach((o, i) => setTimeout(() => cmOutSend(o), 400 + i * 700)); });
addEventListener('offline', () => cmOutDraw());
setInterval(() => {
  if (!DM.cv || !DM.msgs.length) return;
  const now = Date.now();
  if (DM.msgs.some(m => m.exp_at && Date.parse(m.exp_at) <= now)) { DM.msgs = DM.msgs.filter(m => !(m.exp_at && Date.parse(m.exp_at) <= now)); dmRender(); }
}, 20000);
function cmMpCheck(ta) {
  const cv = DM.cv;
  if (!cv || cv.k !== 'group' || DM.miss) { cmMpX(); return; }
  const pre = ta.value.slice(0, ta.selectionStart || 0), x = /(^|\s)@([a-z0-9_.]{0,20})$/i.exec(pre);
  if (!x) { cmMpX(); return; }
  const q = soFold(x[2]), me = cmMe(), G = DM.grp[cv.id];
  if (!G) grpLoad(cv.id);
  const L = ((G && G.members) || []).filter(m => m.id !== me && !blHas(m.id) && m.username && (!q || soFold(m.username).startsWith(q) || soFold(m.name || '').split(/\s+/).some(w => w.startsWith(q)))).slice(0, 6);
  if (!L.length) { cmMpX(); return; }
  CM.mp = { L, i: 0, at: pre.length - x[2].length - 1, end: pre.length, ta };
  cmMpDraw();
}
function cmMpDraw() {
  const so = $('#chat .so-cv'), P = CM.mp;
  if (!so || !P) return;
  let w = so.querySelector('.cm-mp');
  if (!w) { w = document.createElement('div'); w.className = 'cm-mp'; w.setAttribute('role', 'listbox'); w.setAttribute('aria-label', auT('Mention someone')); w.id = 'cmMp'; so.querySelector('.ch-f').before(w); }
  w.innerHTML = P.L.map((m, i) => `<button class="so-gr${i === P.i ? ' on' : ''}" type="button" role="option" id="cmMp${i}" aria-selected="${i === P.i}" data-ch="cmmp" data-i="${i}" tabindex="-1"><span class="pic" style="--h:${soHue(m.id)}">${soInit(m.name || m.username)}</span><span class="so-ft"><b translate="no">${esc(soUName(m.id, DM.cv.id, m.name))}</b><small translate="no">@${esc(m.username)}</small></span></button>`).join('');
  P.ta.setAttribute('aria-controls', 'cmMp'); P.ta.setAttribute('aria-activedescendant', 'cmMp' + P.i); P.ta.setAttribute('aria-expanded', 'true');
}
function cmMpPick(m) {
  const P = CM.mp;
  if (!P || !m) { cmMpX(); return; }
  const ta = P.ta, v = ta.value, ins = '@' + m.username + ' ';
  ta.value = v.slice(0, P.at) + ins + v.slice(P.end);
  const c = P.at + ins.length;
  cmMpX();
  ta.focus({ preventScroll: true }); ta.setSelectionRange(c, c);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
}
function cmMpX() {
  const P = CM.mp;
  CM.mp = null;
  const w = $('#chat .cm-mp'); if (w) w.remove();
  if (P && P.ta) { P.ta.removeAttribute('aria-activedescendant'); P.ta.removeAttribute('aria-controls'); P.ta.removeAttribute('aria-expanded'); }
}
function cmEmoRecent() { try { const L = JSON.parse(localStorage.getItem('gameplay:cm:emo') || '[]'); return Array.isArray(L) ? L.filter(x => typeof x === 'string' && x.length <= 12).slice(0, 24) : []; } catch (e) { return []; } }
function cmEmoOpen(o) {
  const so = $('#chat .so-cv');
  if (!so) return;
  cmEmoX(true); cmMpX();
  CM.emo = Object.assign({ q: '' }, o);
  const w = document.createElement('div');
  w.className = 'cm-ep' + (o.mode === 'rx' ? ' rx' : ''); w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', auT(o.mode === 'rx' ? 'Pick a reaction' : 'Emoji'));
  w.innerHTML = `<div class="cm-eph"><label class="so-sr">${SO_ICO.find}<input type="search" class="cm-eq" placeholder="${esc(auT('Search emoji'))}" aria-label="${esc(auT('Search emoji'))}" autocomplete="off" maxlength="30"></label>${cmIb('cmemo', SO_ICO.x, 'Close')}</div><div class="cm-epl"></div>`;
  so.querySelector('.ch-f').before(w);
  w.querySelector('.cm-eq').addEventListener('input', e => { CM.emo.q = e.target.value.trim().toLowerCase(); cmEmoDraw(); });
  const eb = so.querySelector('[data-ch="cmemo"].cm-eb'); if (eb) eb.setAttribute('aria-expanded', 'true');
  cmEmoDraw();
  (auCoarse() ? w.querySelector('.cm-epl button') || w.querySelector('.cm-eq') : w.querySelector('.cm-eq')).focus({ preventScroll: true });
}
function cmEmoDraw() {
  const w = $('#chat .cm-ep'), E = CM.emo;
  if (!w || !E) return;
  const btn = e => `<button class="cm-ee" type="button" data-ch="cmemoi" data-e="${esc(e)}" aria-label="${esc(e)}">${esc(e)}</button>`, q = E.q;
  let h = '';
  if (q) { const L = []; CM_EMO.forEach(([, A]) => A.forEach(([e, k]) => { if (k.split(' ').some(x => x.startsWith(q)) || auT(k.split(' ')[0]).toLowerCase().startsWith(q)) L.push(e); })); h = L.length ? `<div class="cm-eg">${L.map(btn).join('')}</div>` : `<div class="so-empty"><span>${esc(cmT('Nothing matches “{q}”.', { q }))}</span></div>`; }
  else { const R = cmEmoRecent(); if (R.length) h += `<div class="so-sh">${esc(auT('Recent'))}</div><div class="cm-eg">${R.map(btn).join('')}</div>`; CM_EMO.forEach(([t, A]) => { h += `<div class="so-sh">${esc(auT(t))}</div><div class="cm-eg">${A.map(x => btn(x[0])).join('')}</div>`; }); }
  w.querySelector('.cm-epl').innerHTML = h;
}
function cmEmoKey(e) {
  const k = e.key, t = e.target;
  if (!t.classList.contains('cm-ee')) { if (k === 'ArrowDown' && t.classList.contains('cm-eq')) { e.preventDefault(); e.stopImmediatePropagation(); const f = $('#chat .cm-ep .cm-ee'); if (f) f.focus(); return true; } return false; }
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k)) return false;
  e.preventDefault(); e.stopImmediatePropagation();
  const L = [...document.querySelectorAll('#chat .cm-ep .cm-ee')], i = L.indexOf(t), r = t.getBoundingClientRect();
  let n = i;
  if (k === 'ArrowLeft') n = i - 1; else if (k === 'ArrowRight') n = i + 1; else if (k === 'Home') n = 0; else if (k === 'End') n = L.length - 1;
  else { const dir = k === 'ArrowDown' ? 1 : -1; let best = -1, bd = 1e9; for (let j = i + dir; j >= 0 && j < L.length; j += dir) { const b = L[j].getBoundingClientRect(); if ((dir > 0 ? b.top > r.top + 4 : b.top < r.top - 4)) { const d = Math.abs(b.top - r.top) * 4 + Math.abs(b.left - r.left); if (d < bd) { bd = d; best = j; } if (Math.abs(b.top - r.top) > r.height * 2.5) break; } } if (best < 0) { if (k === 'ArrowUp') { const q = $('#chat .cm-ep .cm-eq'); if (q) q.focus(); } return true; } n = best; }
  if (L[n]) { L[n].focus(); L[n].scrollIntoView({ block: 'nearest' }); }
  return true;
}
function cmEmoPick(e) {
  const E = CM.emo;
  if (!E || !e) return;
  try { const R = cmEmoRecent().filter(x => x !== e); R.unshift(e); localStorage.setItem('gameplay:cm:emo', JSON.stringify(R.slice(0, 24))); } catch (x) {}
  if (E.mode === 'rx') { cmEmoX(); const m = DM.msgs.find(x => x.id === E.m.id) || E.m; dmReact(m, e); return; }
  const ta = $('#chat .ch-f textarea');
  if (!ta) return;
  const a = ta.selectionStart == null ? ta.value.length : ta.selectionStart, b = ta.selectionEnd == null ? a : ta.selectionEnd;
  if (ta.value.length - (b - a) + e.length > 2000) return;
  ta.value = ta.value.slice(0, a) + e + ta.value.slice(b);
  ta.setSelectionRange(a + e.length, a + e.length);
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  if (auCoarse()) return;
  ta.focus({ preventScroll: true });
}
function cmEmoX(quiet) {
  if (!CM.emo) return;
  const E = CM.emo;
  CM.emo = null;
  const w = $('#chat .cm-ep'); if (w) w.remove();
  const eb = $('#chat .cm-eb'); if (eb) eb.setAttribute('aria-expanded', 'false');
  if (!quiet) { const f = E.mode === 'rx' ? $('#chat .ch-m [data-mid="' + E.m.id + '"] .ch-mb') : $('#chat .ch-f textarea'); if (f) f.focus({ preventScroll: true }); }
}
function cmTimer(k, id) {
  const c = cvRow(k, id), g = k === 'group', cur = cvIs(k, id) && CM.tk === cvKey({ k, id }) ? CM.timer : c && +c.timer || 0, can = !g || adIsAdmin() || (DM.grp[id] && DM.grp[id].role === 'admin');
  const ov = soOv(auT('Disappearing messages'), `<div class="cm-thd">${CM_ICO.clock}</div><p class="so-ovp">${esc(auT('New messages in this chat disappear for everyone after the time you pick. Messages sent before the change stay.'))}</p><p class="so-ovp">${esc(auT('Staff keep disappeared messages for 30 days to keep the site safe, and a reported message stays until the report is closed. Anyone can still take a screenshot.'))}</p><div class="so-gl" role="radiogroup" aria-label="${esc(auT('Disappearing messages'))}">${CM_TIMERS.map(([s, t]) => `<button class="so-gr${s === cur ? ' on' : ''}" type="button" role="radio" aria-checked="${s === cur}" data-ch="cmtset" data-s="${s}" data-k="${k}" data-id="${esc(id)}"${can ? '' : ' aria-disabled="true"'}><span class="so-ft"><b>${esc(auT(t))}</b></span><span class="so-ck">${SO_ICO.check}</span></button>`).join('')}</div>${can ? '' : `<p class="so-ovp">${esc(auT('Only group admins can change this.'))}</p>`}<span class="note cm-tnote" role="status"></span>`, { cls: 'cm-ovt' });
  const f = ov.querySelector('.so-gr.on'); if (f) f.focus({ preventScroll: true });
}
async function cmTimerSet(b) {
  const s = +b.dataset.s, k = b.dataset.k, id = b.dataset.id, ov = b.closest('.so-ov');
  if (b.getAttribute('aria-disabled') === 'true') { toast(auT('Only group admins can change this.')); return; }
  if (b.getAttribute('aria-checked') === 'true') { soOvX(); return; }
  ov.querySelectorAll('[data-ch="cmtset"]').forEach(x => { x.disabled = true; });
  try {
    await adRpc('chat_timer_set', { p_kind: k, p_id: id, p_secs: s });
    if (cvIs(k, id)) { CM.timer = s; CM.tk = cvKey({ k, id }); }
    const c = cvRow(k, id); if (c) c.timer = s;
    soOvX(); toast(s ? cmT('Disappearing messages: {t}', { t: cmTimerName(s) }) : auT('Disappearing messages are off.'));
    Ameplay.chat.redraw(); if (cvIs(k, id)) dmThread(); dmPoll();
  } catch (e) { ov.querySelectorAll('[data-ch="cmtset"]').forEach(x => { x.disabled = false; }); const n = ov.querySelector('.cm-tnote'); if (n) n.textContent = cmErr(e); }
}
function cmLoc() {
  const cv = DM.cv;
  if (!cv) return;
  if (!cmOn('location')) { toast(auT('This is turned off for now.')); return; }
  if (!navigator.geolocation) { toast(auT('Location does not work in this browser.')); return; }
  CM.loc = { cv, ap: true, p: null, busy: false, err: '' };
  soOv(auT('Send your location'), '<div class="cm-locb"></div>', { cls: 'cm-ovl' });
  cmLocDraw();
}
function cmLocDraw() {
  const ov = $('#chat .cm-ovl'), L = CM.loc;
  if (!ov || !L) return;
  const ex = cmOn('location_exact');
  if (!ex && !L.ap) { L.ap = true; if (L.p) L.p = { lat: Math.round(L.p.lat * 100) / 100, lng: Math.round(L.p.lng * 100) / 100 }; }
  const who = L.cv.k === 'group' ? cmT('everyone in {g}', { g: cvTitle(L.cv) }) : cvTitle(L.cv), ae = document.activeElement, fk = ae && ov.contains(ae) ? ae.dataset.ch + (ae.dataset.v || '') : '';
  const opt = (v, t, s) => `<button class="so-gr${L.ap === (v === '1') ? ' on' : ''}" type="button" role="radio" aria-checked="${L.ap === (v === '1')}" data-ch="cmlocmode" data-v="${v}"><span class="so-ft"><b>${esc(auT(t))}</b><small>${esc(auT(s))}</small></span><span class="so-ck">${SO_ICO.check}</span></button>`;
  ov.querySelector('.cm-locb').innerHTML = `<div class="cm-thd">${CM_ICO.loc}</div><p class="so-ovp">${esc(cmT('Share where you are, one time, with {u}. It is not live: it does not follow you when you move.', { u: who }))}</p><div class="so-gl" role="radiogroup" aria-label="${esc(auT('How precise'))}">${opt('1', 'Approximate', 'About 1 km. Your device rounds it before anything is sent.')}${ex ? opt('0', 'Exact', 'Where you are, to a few metres.') : ''}</div>${L.p ? `<div class="ch-card cm-loc">${CM_ICO.loc}<div><b>${esc(auT(L.ap ? 'Approximate location' : 'Exact location'))}</b><span translate="no">${esc(L.p.lat.toFixed(L.ap ? 2 : 5) + ', ' + L.p.lng.toFixed(L.ap ? 2 : 5))}</span></div></div>` : `<p class="so-ovp">${esc(auT('Your browser asks for permission when you press the button below. Nothing is shared until you press Send.'))}</p>`}<span class="note cm-lnote" role="status">${esc(L.err)}</span><div class="cm-loca">${L.p ? `<button class="btn2" type="button" data-ch="cmlocget">${esc(auT('Try again'))}</button><button class="btn2 pri" type="button" data-ch="cmlocsend">${CM_ICO.send}<span>${esc(auT('Send'))}</span></button>` : `<button class="btn2 pri${L.busy ? ' is-busy' : ''}" type="button" data-ch="cmlocget"${L.busy ? ' disabled' : ''}>${CM_ICO.loc}<span>${esc(auT('Use my location'))}</span></button>`}</div>`;
  const f = fk && ov.querySelector(`[data-ch="${CSS.escape(fk.replace(/[01]$/, ''))}"]${/[01]$/.test(fk) ? `[data-v="${fk.slice(-1)}"]` : ''}`);
  (f || ov.querySelector('[data-ch="cmlocsend"]') || ov.querySelector('[data-ch="cmlocget"]')).focus({ preventScroll: true });
}
function cmLocGet() {
  const L = CM.loc;
  if (!L || L.busy) return;
  L.busy = true; L.err = ''; L.p = null; cmLocDraw();
  navigator.geolocation.getCurrentPosition(p => {
    if (CM.loc !== L) return;
    const r = L.ap ? 100 : 1e5, c = p.coords;
    L.p = { lat: Math.round(c.latitude * r) / r, lng: Math.round(c.longitude * r) / r };
    L.busy = false; cmLocDraw();
  }, e => {
    if (CM.loc !== L) return;
    L.busy = false; L.err = auT(e && e.code === 1 ? 'Location is blocked for this site. Allow it in your browser settings, then try again.' : 'Could not find your location. Try again.'); cmLocDraw();
  }, { enableHighAccuracy: !L.ap, timeout: 20000, maximumAge: 60000 });
}
async function cmLocSend(b) {
  const L = CM.loc;
  if (!L || !L.p) return;
  if (!L.ap && !cmOn('location_exact')) { cmLocDraw(); return; }
  b.disabled = true; b.classList.add('is-busy');
  try { await cvSend(L.cv, 'loc', null, { lat: L.p.lat, lng: L.p.lng, approx: L.ap }); CM.loc = null; soOvX(); }
  catch (e) { b.disabled = false; b.classList.remove('is-busy'); L.err = cmErr(e, 'Could not send the location. Try again.'); const n = $('#chat .cm-lnote'); if (n) n.textContent = L.err; }
}
function cmPollRow(v) { return `<div class="cm-popt"><input type="text" maxlength="80" value="${esc(v || '')}" placeholder="${esc(auT('Answer'))}" aria-label="${esc(auT('Answer'))}" autocomplete="off">${cmIb('cmpdel', SO_ICO.x, 'Remove this answer')}</div>`; }
function cmPollNew() {
  const cv = DM.cv;
  if (!cv || cv.k !== 'group') return;
  if (!cmOn('polls')) { toast(auT('This is turned off for now.')); return; }
  const ov = soOv(auT('New poll'), `<div class="cm-ovp"><label class="so-gni"><small>${esc(auT('Question'))}</small><input type="text" class="cm-pqi" maxlength="200" autocomplete="off" placeholder="${esc(auT('Ask something'))}"></label><div class="so-gni"><small>${esc(auT('Answers'))}</small><div class="cm-pol">${cmPollRow('')}${cmPollRow('')}</div><button class="au-link cm-padd" type="button" data-ch="cmpadd">${CM_ICO.plus}<span>${esc(auT('Add an answer'))}</span></button></div><button class="so-gr" type="button" role="checkbox" aria-checked="false" data-ch="cmpmulti"><span class="so-ft"><b>${esc(auT('Allow more than one answer'))}</b></span><span class="so-ck">${SO_ICO.check}</span></button><p class="so-ovp">${esc(auT('Everyone in the group can see who voted for what.'))}</p><div class="so-gf"><span class="note cm-pnote" role="status"></span><button class="btn2 pri" type="button" data-ch="cmpsend">${esc(auT('Send poll'))}</button></div></div>`, { cls: 'cm-ovpoll' });
  cmPollNote();
  ov.querySelector('.cm-pqi').focus({ preventScroll: true });
}
function cmPollNote() { const ov = $('#chat .cm-ovpoll'); if (!ov) return; const n = ov.querySelectorAll('.cm-popt').length; ov.querySelector('.cm-padd').hidden = n >= 12; ov.querySelectorAll('[data-ch="cmpdel"]').forEach(b => { b.hidden = n <= 2; }); }
function cmPollAdd() {
  const ov = $('#chat .cm-ovpoll');
  if (!ov) return;
  const l = ov.querySelector('.cm-pol');
  if (l.children.length >= 12) return;
  l.insertAdjacentHTML('beforeend', cmPollRow(''));
  l.lastElementChild.querySelector('input').focus({ preventScroll: true });
  cmPollNote();
}
async function cmPollSend(b) {
  const ov = $('#chat .cm-ovpoll'), cv = DM.cv;
  if (!ov || !cv) return;
  const note = ov.querySelector('.cm-pnote'), q = ov.querySelector('.cm-pqi').value.trim(), O = [...ov.querySelectorAll('.cm-popt input')].map(i => i.value.trim()).filter(Boolean), multi = ov.querySelector('[data-ch="cmpmulti"]').getAttribute('aria-checked') === 'true';
  if (!q) { note.textContent = auT('Write a question.'); ov.querySelector('.cm-pqi').focus(); return; }
  if (O.length < 2 || new Set(O.map(x => x.toLowerCase())).size !== O.length) { note.textContent = auT('Write 2 to 12 different answers.'); return; }
  b.disabled = true; b.classList.add('is-busy');
  try { await cvSend(cv, 'poll', null, { q, opts: O, multi }); soOvX(); }
  catch (e) { b.disabled = false; b.classList.remove('is-busy'); note.textContent = cmErr(e, 'Could not send the poll. Try again.'); }
}
async function cmVote(m, o) {
  const P = m.meta || {}, me = cmMe(), V = Array.isArray(m.poll) ? m.poll : [];
  if (P.closed_at) return;
  const mine = new Set(V.filter(v => (v.u || []).indexOf(me) >= 0).map(v => +v.o));
  if (P.multi) { if (mine.has(o)) mine.delete(o); else mine.add(o); }
  else if (mine.has(o) && mine.size === 1) mine.clear(); else { mine.clear(); mine.add(o); }
  const N = (P.opts || []).map((_, i) => { const x = V.find(v => +v.o === i), U = (x && x.u || []).filter(u => u !== me); if (mine.has(i)) U.push(me); return { o: i, u: U }; }).filter(x => x.u.length);
  dmSwap(Object.assign({}, m, { poll: N }));
  try { await adRpc('chat_poll_vote', { p_msg: m.id, p_opts: [...mine] }); }
  catch (e) { dmSwap(m); toast(cmErr(e, 'Could not vote. Try again.')); }
}
function cmVotes(m) {
  const P = m.meta || {}, V = Array.isArray(m.poll) ? m.poll : [];
  soOv(auT('Votes'), `<p class="so-ovp" translate="no">${esc(P.q || '')}</p>` + (P.opts || []).map((o, i) => { const x = V.find(v => +v.o === i), U = (x && x.u) || []; return `<div class="so-rxw"><span class="so-ft"><b translate="no">${esc(o)} · ${U.length}</b><small translate="no">${esc(U.length ? U.map(u => soUName(u)).join(', ') : auT('No votes'))}</small></span></div>`; }).join(''), { cls: 'cm-ovv' });
}
const CMA = { x: {} };
async function cmAdmX(L) {
  const ids = (L || []).map(m => +m.id).filter(i => i > 0);
  try { for (let i = 0; i < ids.length; i += 400) Object.assign(CMA.x, await adRpc('admin_chat_extra', { p_ids: ids.slice(i, i + 400) }) || {}); return ids.length > 0; }
  catch (e) { return false; }
}
const cmAdmLab = (i, t) => `<span class="ach-file">${i}<i>${esc(t)}</i></span>`;
function cmAdmKind(m, X) {
  const P = m.meta || {}, o = (X && X.once) || P.once === true;
  if (m.kind === 'voice') { const s = X && X.secs != null ? X.secs : P.secs; return [o ? CM_ICO.once : CM_ICO.mic, auT(o ? 'View once voice message' : 'Voice message') + (s != null ? ' · ' + cmSecs(s) : '')]; }
  if (m.kind === 'image' && o) return [CM_ICO.once, auT('View once photo')];
  if (m.kind === 'loc') { const g = (X && X.loc) || P; return [CM_ICO.loc, auT(g.approx === false ? 'Exact location' : 'Approximate location') + (g.lat != null && isFinite(+g.lat) ? ' · ' + (+g.lat) + ', ' + (+g.lng) : '')]; }
  if (m.kind === 'poll') { const p = (X && X.poll) || P; return [CM_ICO.poll, cmT('Poll · {q}', { q: p.q || String(m.body || '').split('\n')[0] }) + (p.closed_at ? ' · ' + auT('Poll closed') : '')]; }
  return null;
}
function cmAdmWhat(m) {
  if (m.kind === 'party' || m.kind === 'game') return '';
  const X = CMA.x[m.id] && CMA.x[m.id].kind === m.kind ? CMA.x[m.id] : null, k = cmAdmKind(m, X);
  if (!k) return '';
  let h = cmAdmLab(k[0], k[1]) + (m.kind === 'image' && m.body ? ' · ' + esc(m.body) : '');
  if (m.kind === 'poll') {
    const p = (X && X.poll) || m.meta || {}, V = X && X.poll && Array.isArray(X.poll.votes) ? X.poll.votes : [];
    h += (Array.isArray(p.opts) ? p.opts : []).map((t, i) => { const U = V.filter(v => +v.o === i).map(v => '@' + (v.u || '?')); return `<span class="cm-apo" translate="no">${esc(t)} · ${U.length}${U.length ? ' · ' + esc(U.join(', ')) : ''}</span>`; }).join('');
  }
  return h;
}
const cmAdmOpenB = id => `<button class="ach-room cm-aop" type="button" data-adcf="${+id}">${esc(auT('Open'))}</button>`;
function cmAdmMarks(m) {
  const X = CMA.x[m.id];
  if (!X || X.kind !== m.kind || m.kind === 'party' || m.kind === 'game') return '';
  const L = [];
  if (X.fwd) L.push(auT(X.fwd > 4 ? 'Forwarded many times' : 'Forwarded'));
  if (X.pin_at) L.push(cmT('Pinned {d}', { d: adDate(X.pin_at, 1) }));
  if (X.once) L.push(X.opened && X.opened.length ? X.opened.map(o => cmT('Opened by {u} · {d}', { u: '@' + (o.u || '?'), d: adDate(o.at, 1) })).join(' · ') : auT('Not opened yet'));
  if (X.exp_at) L.push(cmT(X.gone ? 'Disappeared for the players {d}' : 'Disappears {d}', { d: adDate(X.exp_at, 1) }));
  if (X.purged) L.push(auT('The file was removed.'));
  if (X.held) L.push(auT('Kept for an open report'));
  const op = X.file && !X.purged ? cmAdmOpenB(m.id) : '';
  return L.length || op ? `<div class="ach-ver cm-am">${L.map(t => `<span>${esc(t)}</span>`).join('')}${op}</div>` : '';
}
function cmAdmRep(m) {
  const k = cmAdmKind(m, null);
  return k ? cmAdmLab(k[0], k[1]) : '';
}
function cmAdmRepX(m, ctx) {
  const P = m.meta || {}, R = ctx && Array.isArray(ctx.reported) ? ctx.reported.map(Number) : ctx && ctx.msg ? [+ctx.msg] : [];
  return (m.id && R.indexOf(+m.id) >= 0 ? ' ' + adPill('Reported message', 'warn') : '') + ((m.kind === 'image' || m.kind === 'voice' || m.kind === 'file') && P.path && P.gone !== true && m.id ? ' · ' + cmAdmOpenB(m.id) : '');
}
function cmAdmCtx(ctx, M) {
  if (!ctx || !ctx.msg || !ctx.kind || (M || []).some(m => +m.id === +ctx.msg)) return '';
  const k = cmAdmKind({ kind: ctx.kind, meta: { once: ctx.once === true } }, null);
  return `<div class="adm-mut cm-arep"><b>${esc(auT('Reported message'))}</b> · ${k ? cmAdmLab(k[0], k[1]) : esc(auT(ctx.kind === 'image' ? 'Sent a picture' : ctx.kind === 'file' ? 'Sent a file' : 'Message'))}${ctx.file ? ' · ' + cmAdmOpenB(ctx.msg) : ''}</div>`;
}
async function cmAdmOpen(b) {
  if (b.disabled) return;
  b.disabled = true;
  try {
    const r = await adRpc('admin_chat_file', { p_msg: +b.dataset.adcf }), c = await sbClient(), f = r.kind === 'file', { data, error } = await c.storage.from('dm').createSignedUrl(r.path, 120, f ? { download: r.name || true } : undefined);
    if (error || !data) throw error || new Error('no url');
    let u = data.signedUrl;
    try { const x = new URL(u); u = SBN.url(x.pathname + x.search); } catch (e) {}
    b.insertAdjacentHTML('afterend', r.kind === 'image' ? `<img class="cm-apic" src="${esc(u)}" alt="${esc(auT('Picture'))}">` : r.kind === 'voice' ? `<audio class="cm-aau" controls preload="auto" src="${esc(u)}"></audio>` : `<a class="ach-room cm-aop" href="${esc(u)}" rel="noopener noreferrer" download>${esc(auT('Download'))}</a>`);
    b.remove();
  } catch (e) {
    if (!/no_file/.test(String(e && e.message || ''))) { b.disabled = false; toast(auT('Could not open the file. Try again.')); return; }
    b.insertAdjacentHTML('afterend', `<span class="adm-mut">${esc(auT('The file was removed.'))}</span>`); b.remove();
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-adcf]');
  if (b && b.closest('#adpanel, #adab') && adIsAdmin()) { e.preventDefault(); cmAdmOpen(b); }
});
Ameplay.chat.starred = conv => cmStarred(conv && conv.id ? { k: conv.kind === 'group' ? 'group' : 'dm', id: conv.id } : null);
Ameplay.chat.addInfoItem(conv => DM.miss || !conv || !conv.id ? null : { i: SO_ICO.star, t: auT('Starred messages'), run: () => cmStarred({ k: conv.kind === 'group' ? 'group' : 'dm', id: conv.id }) });
