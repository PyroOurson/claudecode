(() => {
  'use strict';
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  function mkAudio(api) {
    let ac = null, nb = null;
    const ctx = () => {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; }
      return ac;
    };
    const tone = (f, d, type = 'sine', v = .07, f2, at = 0) => {
      if (api.muted) return;
      const c = ctx(); if (!c) return;
      try {
        const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .04);
      } catch (e) {}
    };
    const noise = (d, v = .1, f = 1200, at = 0, type = 'lowpass') => {
      if (api.muted) return;
      const c = ctx(); if (!c) return;
      try {
        if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
        const t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
        s.buffer = nb; s.loop = true; fl.type = type; fl.frequency.value = f;
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        s.connect(fl).connect(g).connect(c.destination); s.start(t); s.stop(t + d + .05);
      } catch (e) {}
    };
    return { tone, noise, unlock: ctx };
  }

  function mkNetHooks(api, H) {
    const offs = [];
    const add = (t, f) => offs.push(api.net.on(t, f));
    add('data', H.data);
    add('leave', H.leave);
    add('rejoin', H.rejoin);
    add('lobby', H.lobby);
    add('close', H.close);
    return () => offs.forEach(f => { try { f(); } catch (e) {} });
  }

  const hsKey = id => 'gameplay:ng:' + id;
  function hsSave(id, code, d) { try { sessionStorage.setItem(hsKey(id), JSON.stringify({ code, at: Date.now(), d })); } catch (e) {} }
  function hsClear(id) { try { sessionStorage.removeItem(hsKey(id)); } catch (e) {} }
  function hsLoad(id, code) { try { const x = JSON.parse(sessionStorage.getItem(hsKey(id)) || 'null'); if (x && code && x.code === code && Date.now() - x.at < 432e5 && x.d) return x.d; } catch (e) {} return null; }
  function mkHs(api, id) {
    let code = null;
    const cur = () => { try { if (api.net.code) code = api.net.code; } catch (e) {} return code; };
    return { save: d => { const c = cur(); if (c) hsSave(id, c, d); }, load: () => hsLoad(id, cur()), clear: () => hsClear(id) };
  }
  const hsPane = (kick, line) => `<div class="bx-box"><p class="bx-kick">${kick}</p><h3>Game in progress</h3><p>${line}</p><button class="bx-btn" data-a="resume">Resume game</button><button class="bx-btn alt" data-a="new">New game</button></div>`;

  const BASE_CSS = `
.gm-@ [hidden]{display:none!important}
.gm-@{gap:10px;font-family:var(--sans);color:#1d2230}
.gm-@ button{font-family:var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.gm-@ .bx-pane{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto;background:rgba(14,18,30,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);border-radius:inherit}
.gm-@ .bx-pane.clear{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none;pointer-events:none}
.gm-@ .bx-pane.clear>*{pointer-events:auto}
.gm-@ .bx-box{width:100%;max-width:430px;margin:auto;background:linear-gradient(#fff,#f2f3fa);border:2px solid rgba(255,255,255,.7);border-radius:20px;padding:18px 18px 16px;text-align:center;box-shadow:0 20px 50px rgba(5,8,25,.5);animation:bx-in .32s cubic-bezier(.2,1.4,.4,1)}
.gm-@ .bx-box.wide{max-width:600px}
@keyframes bx-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
.gm-@ .bx-kick{margin:0 0 4px;font:900 11px var(--sans);letter-spacing:1.5px;text-transform:uppercase;color:var(--accent,#6c5ce7)}
.gm-@ .bx-box h3{margin:2px 0 8px;font:900 24px/1.1 var(--sans);letter-spacing:-.02em}
.gm-@ .bx-box p{margin:6px 0;font:600 14px/1.45 var(--sans);color:#4a5068}
.gm-@ .bx-btn{display:block;width:100%;min-height:48px;margin:8px 0;border:0;border-radius:14px;background:var(--bx,#6c5ce7);color:#fff;font:800 16px/1.1 var(--sans);box-shadow:inset 0 -4px 0 rgba(0,0,0,.2),0 6px 14px rgba(20,20,60,.22);padding:6px 12px}
.gm-@ .bx-btn small{display:block;font:700 12px var(--sans);opacity:.85;margin-top:2px}
.gm-@ .bx-btn.alt{background:#fff;color:#2a2f45;border:2px solid #d5d8e8;box-shadow:none}
.gm-@ .bx-btn.sm{display:inline-block;width:auto;min-height:40px;padding:0 16px;font-size:14px;margin:4px}
.gm-@ .bx-btn:disabled{opacity:.4;pointer-events:none}
.gm-@ .bx-btn:active{transform:scale(.97)}
.gm-@ .bx-row{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
.gm-@ .bx-seg{display:flex;gap:5px;margin:6px 0}
.gm-@ .bx-seg button{flex:1;min-height:42px;border-radius:12px;border:2px solid #d5d8e8;background:#fff;color:#2a2f45;font:800 14px var(--sans);padding:0 4px}
.gm-@ .bx-seg button.on{background:var(--bx,#6c5ce7);border-color:var(--bx,#6c5ce7);color:#fff}
.gm-@ .bx-lbl{text-align:left;margin:10px 0 0;font:900 11px var(--sans);letter-spacing:1.2px;text-transform:uppercase;color:#6b7190}
.gm-@ .bx-rules{text-align:left;max-height:56vh;overflow:auto;padding-right:4px}
.gm-@ .bx-rules p{font:600 13px/1.5 var(--sans)}
.gm-@ kbd{display:inline-block;padding:1px 6px;border-radius:5px;border:1px solid #c9cde0;background:#f4f5fb;font:700 11px var(--sans);color:#333}
.gm-@ .bx-net{position:absolute;right:8px;top:8px;z-index:5;display:flex;align-items:center;gap:6px;padding:3px 9px;border-radius:12px;background:rgba(10,14,30,.55);color:#fff;font:800 11px var(--sans)}
.gm-@ .bx-net i{width:8px;height:8px;border-radius:50%;background:#5be27a}
.gm-@ .bx-net.bad i{background:#ff5b4b}
@media (max-width:520px){.gm-@ .bx-pane{padding:6px}.gm-@ .bx-box{padding:12px 12px 10px;border-radius:16px}.gm-@ .bx-box h3{font-size:20px;margin:0 0 4px}.gm-@ .bx-box p{font-size:13px;line-height:1.35;margin:4px 0}.gm-@ .bx-btn{min-height:42px;margin:6px 0;font-size:15px}.gm-@ .bx-btn.sm{min-height:36px}.gm-@ .bx-seg{margin:4px 0}.gm-@ .bx-seg button{min-height:36px;font-size:13px}.gm-@ .bx-lbl{margin-top:6px}}
`;

  const GW_SKIN = ['#fde0c8', '#f4c7a0', '#dfa676', '#b97b50', '#8a5636'];
  const GW_SHADE = ['#eeb99a', '#e0a67c', '#c98a58', '#9c6338', '#6f4226'];
  const GW_HAIR = { black: '#201a1d', brown: '#6a3d1e', blonde: '#e9c25a', red: '#c44f1f', white: '#e6e4ea', none: '#000' };
  const GW_HAIR_D = { black: '#0e0b0d', brown: '#4a2910', blonde: '#c49b36', red: '#97360f', white: '#bdbac4', none: '#000' };
  const GW_EYE = { blue: '#3a8fe0', brown: '#6b3a1c', green: '#3fa05a' };
  const GW_HATS = ['#d8423a', '#2f6fb8', '#3c9a5a', '#e0a31f', '#7a4fb5'];

  const GW_CAST = [
    ['Ada', 'f', 'brown', 'long', 'green', 1, '#e0629a', '#cfe8ff', 'er'],
    ['Ben', 'm', 'black', 'short', 'brown', 3, '#3b6ea8', '#ffe9c7', ''],
    ['Cleo', 'f', 'black', 'curly', 'brown', 4, '#e1a423', '#d8f2dd', 'e'],
    ['Dex', 'm', 'red', 'short', 'blue', 0, '#4c9b59', '#ffd9d9', 'gm'],
    ['Eli', 'm', 'none', 'bald', 'blue', 0, '#8a5a9b', '#e6e6ff', 'nk'],
    ['Fay', 'f', 'blonde', 'short', 'blue', 0, '#e9697a', '#e2f6ff', 'r'],
    ['Gus', 'm', 'brown', 'curly', 'brown', 2, '#d08a2c', '#fff2c6', 'b'],
    ['Hana', 'f', 'black', 'long', 'brown', 2, '#c43d4b', '#dff4ec', 'g'],
    ['Ivan', 'm', 'blonde', 'short', 'green', 0, '#2d4a7a', '#ffe0d0', 'bk'],
    ['Jade', 'f', 'red', 'curly', 'green', 1, '#2f8a7a', '#f9e2ff', 'er'],
    ['Kai', 'm', 'black', 'short', 'brown', 3, '#7a7a8c', '#e0f0ff', 'hn'],
    ['Lena', 'f', 'white', 'long', 'blue', 0, '#6b5bd3', '#ffeedd', 'g'],
    ['Milo', 'm', 'brown', 'short', 'blue', 1, '#c25b3b', '#d9f1ff', 'h'],
    ['Nora', 'f', 'blonde', 'long', 'brown', 1, '#3c9a9a', '#fff0d6', 'h'],
    ['Omar', 'm', 'black', 'curly', 'brown', 4, '#2c6b4a', '#fff6d6', 'bm'],
    ['Pia', 'f', 'brown', 'short', 'green', 2, '#d4577b', '#dff0ff', 'r'],
    ['Quin', 'm', 'red', 'long', 'brown', 0, '#7d6b3a', '#e8f6e8', 'm'],
    ['Rosa', 'f', 'black', 'short', 'brown', 3, '#b8442f', '#fdeedd', 'ge'],
    ['Seth', 'm', 'none', 'bald', 'brown', 2, '#35557c', '#ecf0ff', 'bn'],
    ['Tess', 'f', 'red', 'short', 'blue', 0, '#4f7f3f', '#fde5ef', 'rk'],
    ['Uma', 'f', 'white', 'curly', 'green', 1, '#8a4f9a', '#e3f3ff', 'g'],
    ['Vic', 'm', 'white', 'short', 'blue', 0, '#555d6b', '#fff3dc', 'mn'],
    ['Wren', 'm', 'blonde', 'curly', 'blue', 0, '#2e8b9a', '#ffe8e0', 'h'],
    ['Zed', 'm', 'none', 'bald', 'green', 3, '#5a3a7a', '#e8ffe8', 'gk']
  ].map(a => ({ name: a[0], sex: a[1], hair: a[2], style: a[3], eyes: a[4], skin: a[5], shirt: a[6], bg: a[7], g: a[8].includes('g'), h: a[8].includes('h'), b: a[8].includes('b'), m: a[8].includes('m'), n: a[8].includes('n'), e: a[8].includes('e'), r: a[8].includes('r'), k: a[8].includes('k') }));

  const GW_Q = [];
  (() => {
    const add = (id, cat, label, text, test) => GW_Q.push({ id, cat, label, text, test });
    add('sex:f', 'Gender', 'Woman', 'Is your person a woman?', c => c.sex === 'f');
    add('sex:m', 'Gender', 'Man', 'Is your person a man?', c => c.sex === 'm');
    [['black', 'Black'], ['brown', 'Brown'], ['blonde', 'Blonde'], ['red', 'Red'], ['white', 'White']].forEach(([k, n]) => add('hc:' + k, 'Hair colour', n, `Does your person have ${k} hair?`, c => c.hair === k));
    add('hc:none', 'Hair colour', 'Bald', 'Is your person bald?', c => c.hair === 'none');
    [['long', 'Long'], ['short', 'Short'], ['curly', 'Curly']].forEach(([k, n]) => add('hs:' + k, 'Hair style', n, `Does your person have ${k} hair?`, c => c.style === k));
    [['blue', 'Blue'], ['brown', 'Brown'], ['green', 'Green']].forEach(([k, n]) => add('ey:' + k, 'Eyes', n, `Does your person have ${k} eyes?`, c => c.eyes === k));
    add('f:g', 'Accessories', 'Glasses', 'Does your person wear glasses?', c => c.g);
    add('f:h', 'Accessories', 'Hat', 'Does your person wear a hat?', c => c.h);
    add('f:e', 'Accessories', 'Earrings', 'Does your person wear earrings?', c => c.e);
    add('f:b', 'Face', 'Beard', 'Does your person have a beard?', c => c.b);
    add('f:m', 'Face', 'Moustache', 'Does your person have a moustache?', c => c.m);
    add('f:fh', 'Face', 'Facial hair', 'Does your person have facial hair?', c => c.b || c.m);
    add('f:n', 'Face', 'Big nose', 'Does your person have a big nose?', c => c.n);
    add('f:r', 'Face', 'Rosy cheeks', 'Does your person have rosy cheeks?', c => c.r);
    add('f:k', 'Face', 'Bushy brows', 'Does your person have bushy eyebrows?', c => c.k);
  })();
  const GW_CATS = ['Gender', 'Hair colour', 'Hair style', 'Eyes', 'Accessories', 'Face'];
  const gwQ = id => GW_Q.find(q => q.id === id);

  const GW_PARSE = [
    ['sex:f', /\b(woman|women|female|girl|lady|she|her)\b/],
    ['sex:m', /\b(man|male|boy|guy|gentleman|he|his)\b/],
    ['hc:none', /\b(bald|hairless|no hair)\b/],
    ['hs:long', /\blong\b/],
    ['hs:short', /\bshort\b/],
    ['hs:curly', /\b(curly|curls|curl|wavy)\b/],
    ['f:g', /\b(glasses|spectacles|eyeglasses|specs)\b/],
    ['f:h', /\b(hat|cap|beanie|fedora)\b/],
    ['f:e', /\b(earring|earrings)\b/],
    ['f:fh', /\bfacial hair\b/],
    ['f:b', /\bbeard\b/],
    ['f:m', /\b(moustache|mustache|stache)\b/],
    ['f:n', /\b(nose|big nose)\b/],
    ['f:r', /\b(rosy|cheeks|blush|blushing)\b/],
    ['f:k', /\b(eyebrow|eyebrows|brows|bushy)\b/]
  ];
  const GW_COLORS = [['black', /\b(black|dark)\b/], ['brown', /\b(brown|brunette)\b/], ['blonde', /\b(blonde|blond|yellow)\b/], ['red', /\b(red|ginger|redhead)\b/], ['white', /\b(white|grey|gray|silver)\b/], ['blue', /\bblue\b/], ['green', /\bgreen\b/]];

  function gwParse(text) {
    const s = String(text || '').toLowerCase().replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) return { err: 'Type a question about the person.' };
    const hits = new Set();
    for (const [id, re] of GW_PARSE) if (re.test(s)) hits.add(id);
    if (hits.has('f:fh') || hits.has('f:b') || hits.has('f:m')) { if (hits.has('f:fh')) { hits.delete('f:b'); hits.delete('f:m'); } }
    if (hits.has('sex:f')) hits.delete('sex:m');
    const eyes = /\beyes?\b/.test(s);
    for (const [k, re] of GW_COLORS) {
      if (!re.test(s)) continue;
      if (k === 'blue') hits.add('ey:blue');
      else if (k === 'green') hits.add('ey:green');
      else if (eyes && k === 'brown') hits.add('ey:brown');
      else if (!eyes && !(k === 'black' && /\bdark\b/.test(s) && false)) hits.add('hc:' + k);
    }
    if (hits.has('hc:none') && hits.size > 1) hits.delete('hc:none');
    let ids = [...hits];
    if (ids.length > 1 && ids.some(i => i.startsWith('sex:'))) ids = ids.filter(i => !i.startsWith('sex:'));
    if (!ids.length) return { err: "I only understand questions about the faces: gender, hair, eyes, glasses, hat, beard, moustache, nose, cheeks, eyebrows or earrings." };
    if (ids.length > 1) return { err: 'Ask about one feature at a time.' };
    return { q: ids[0] };
  }

  function gwFace(c, uid) {
    const sk = GW_SKIN[c.skin], sh = GW_SHADE[c.skin], hc = GW_HAIR[c.hair], hd = GW_HAIR_D[c.hair], ec = GW_EYE[c.eyes];
    const female = c.sex === 'f', bald = c.style === 'bald';
    const hatc = GW_HATS[(c.name.charCodeAt(0) + c.name.length) % GW_HATS.length];
    const brow = bald || c.hair === 'none' ? '#3a2f2a' : c.hair === 'white' ? '#9a98a2' : hd;
    let back = '', front = '';
    if (c.style === 'long') back = `<path d="M20 52C14 26 30 10 50 10C70 10 86 26 80 52L84 104L16 104Z" fill="${hc}"/><path d="M20 52C18 70 20 90 16 104" stroke="${hd}" stroke-width="1.5" fill="none" opacity=".5"/>`;
    if (c.style === 'curly') {
      let cs = '';
      [[24, 40, 11], [18, 56, 11], [24, 72, 10], [76, 40, 11], [82, 56, 11], [76, 72, 10], [36, 20, 12], [50, 15, 13], [64, 20, 12]].forEach(([x, y, r]) => { cs += `<circle cx="${x}" cy="${y}" r="${r}" fill="${hc}"/>`; });
      back = cs;
    }
    if (c.style === 'short') front = `<path d="M22 52C17 26 33 12 50 12C67 12 83 26 78 52C75 40 70 34 62 32C58 36 42 36 38 32C30 34 25 40 22 52Z" fill="${hc}"/><path d="M30 24C38 16 62 16 70 24" stroke="${hd}" stroke-width="1.6" fill="none" opacity=".45"/>`;
    if (c.style === 'long') front = `<path d="M22 54C17 26 33 11 50 11C67 11 83 26 78 54C77 42 72 33 62 31C54 38 40 37 31 33C25 38 23 46 22 54Z" fill="${hc}"/><path d="M34 22C42 15 60 15 68 22" stroke="${hd}" stroke-width="1.6" fill="none" opacity=".45"/>`;
    if (c.style === 'curly') {
      let cs = '';
      [[30, 33, 10], [40, 27, 10], [50, 25, 10], [60, 27, 10], [70, 33, 10], [24, 44, 8], [76, 44, 8]].forEach(([x, y, r]) => { cs += `<circle cx="${x}" cy="${y}" r="${r}" fill="${hc}"/>`; });
      front = cs + `<path d="M28 40C36 32 64 32 72 40" stroke="${hd}" stroke-width="1.2" fill="none" opacity=".35"/>`;
    }
    const ears = `<ellipse cx="23.5" cy="56" rx="5" ry="8" fill="${sk}"/><ellipse cx="76.5" cy="56" rx="5" ry="8" fill="${sk}"/><path d="M22 54Q24 56 22 60M78 54Q76 56 78 60" stroke="${sh}" stroke-width="1.2" fill="none"/>`;
    const ear = c.e ? `<circle cx="23" cy="67" r="3.2" fill="#f5c542" stroke="#b7861a" stroke-width=".8"/><circle cx="77" cy="67" r="3.2" fill="#f5c542" stroke="#b7861a" stroke-width=".8"/>` : '';
    const shirt = `<path d="M4 120C8 100 28 94 50 94C72 94 92 100 96 120Z" fill="${c.shirt}"/><path d="M36 95L50 112L64 95" fill="${sk}" stroke="${sh}" stroke-width="1"/><path d="M36 95L50 112L64 95" fill="none" stroke="rgba(255,255,255,.65)" stroke-width="3"/>`;
    const neck = `<rect x="41" y="78" width="18" height="20" fill="${sh}"/><path d="M41 90Q50 98 59 90V98H41Z" fill="${sh}"/>`;
    const head = `<ellipse cx="50" cy="54" rx="27" ry="31" fill="${sk}"/><ellipse cx="50" cy="54" rx="27" ry="31" fill="none" stroke="${sh}" stroke-width="1.2" opacity=".6"/>`;
    const baldShine = bald ? `<path d="M34 30C42 22 58 22 66 30" stroke="rgba(255,255,255,.55)" stroke-width="3" stroke-linecap="round" fill="none"/>` : '';
    const bw = c.k ? 4.4 : 2.4;
    const brows = `<path d="M30 43Q38 ${c.k ? 38 : 40} 45 43" stroke="${brow}" stroke-width="${bw}" stroke-linecap="round" fill="none"/><path d="M55 43Q62 ${c.k ? 38 : 40} 70 43" stroke="${brow}" stroke-width="${bw}" stroke-linecap="round" fill="none"/>`;
    const eye = x => `<ellipse cx="${x}" cy="51" rx="6.2" ry="4.4" fill="#fff" stroke="${sh}" stroke-width=".8"/><circle cx="${x}" cy="51" r="3.4" fill="${ec}"/><circle cx="${x}" cy="51" r="1.5" fill="#111"/><circle cx="${x - 1.2}" cy="49.8" r=".9" fill="#fff"/>${female ? `<path d="M${x - 6.4} 49.6L${x - 8} 47.8M${x + 6.4} 49.6L${x + 8} 47.8M${x} 46.6L${x} 44.6" stroke="#2b2022" stroke-width="1" stroke-linecap="round"/>` : ''}`;
    const eyes = eye(38) + eye(62);
    const glasses = c.g ? `<g fill="rgba(180,220,255,.28)" stroke="#2a2d38" stroke-width="2"><circle cx="38" cy="51" r="9.5"/><circle cx="62" cy="51" r="9.5"/></g><path d="M47.5 50Q50 48 52.5 50M28.5 49L22 47M71.5 49L78 47" stroke="#2a2d38" stroke-width="2" fill="none"/>` : '';
    const nose = c.n ? `<path d="M50 50C45 62 42 68 47 71C49 72 51 72 53 71C58 68 55 62 50 50Z" fill="${sh}" opacity=".9"/><path d="M45 70Q50 74 55 70" stroke="${sh}" stroke-width="1.4" fill="none"/>` : `<path d="M50 54C48 61 47 64 50 66C53 64 52 61 50 54Z" fill="${sh}" opacity=".75"/>`;
    const cheeks = c.r ? `<circle cx="30" cy="64" r="5.6" fill="#f2828a" opacity=".6"/><circle cx="70" cy="64" r="5.6" fill="#f2828a" opacity=".6"/>` : '';
    const beard = c.b ? `<path d="M24 60C24 86 36 98 50 98C64 98 76 86 76 60C73 78 64 84 50 84C36 84 27 78 24 60Z" fill="${hc}"/><path d="M30 80C40 90 60 90 70 80" stroke="${hd}" stroke-width="1.4" fill="none" opacity=".5"/>` : '';
    const stache = c.m ? `<path d="M34 70C40 64 47 66 50 69C53 66 60 64 66 70C60 75 54 73 50 72C46 73 40 75 34 70Z" fill="${hc}"/>` : '';
    const lips = female ? `<path d="M42 76Q46 73 50 75Q54 73 58 76Q50 83 42 76Z" fill="#d9486e"/>` : `<path d="M42 76Q50 82 58 76" stroke="#8c3b3b" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    const mouth = c.b || c.m ? `<path d="M43 77Q50 82 57 77" stroke="#6b2a2a" stroke-width="2" stroke-linecap="round" fill="none"/>` : lips;
    let hat = '';
    if (c.h) {
      const hi = (c.name.charCodeAt(0) + c.name.length) % 2;
      hat = hi ? `<path d="M19 36C18 8 82 8 81 36C70 30 30 30 19 36Z" fill="${hatc}"/><path d="M17 38Q50 28 83 38Q83 44 50 40Q17 44 17 38Z" fill="${hatc}" stroke="rgba(0,0,0,.25)" stroke-width="1"/><path d="M24 25C36 14 64 14 76 25" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/>`
        : `<path d="M21 38C20 12 80 12 79 38Z" fill="${hatc}"/><path d="M19 38C30 33 70 33 81 38Q82 42 50 42Q18 42 19 38Z" fill="rgba(0,0,0,.2)"/><path d="M20 36L12 42Q50 48 88 42L80 36Z" fill="${hatc}" stroke="rgba(0,0,0,.25)" stroke-width="1"/><rect x="21" y="28" width="58" height="5" fill="rgba(255,255,255,.4)"/>`;
    }
    return `<svg viewBox="0 0 100 120" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice"><rect width="100" height="120" fill="${c.bg}"/><circle cx="50" cy="60" r="46" fill="rgba(255,255,255,.55)"/>${back}${shirt}${neck}${ears}${ear}${head}${baldShine}${cheeks}${front}${brows}${eyes}${glasses}${nose}${beard}${stache}${mouth}${hat}</svg>`;
  }

  function gwCands(hist, by) {
    let c = GW_CAST.map((x, i) => i);
    hist.forEach(h => { if (h.by === by && h.q) { const q = gwQ(h.q); if (q) c = c.filter(i => !!q.test(GW_CAST[i]) === !!h.a); } });
    return c;
  }

  const GW_W = (() => {
    const N = GW_CAST.length + 1, W = Array.from({ length: N }, () => new Float64Array(N));
    for (let t = 2; t < 2 * N; t++) for (let n = 1; n < N; n++) {
      const m = t - n;
      if (m < 1 || m >= N) continue;
      let best = 1 / n;
      for (let k = 1; k * 2 <= n; k++) { const v = (k / n) * (1 - W[m][k]) + ((n - k) / n) * (1 - W[m][n - k]); if (v > best) best = v; }
      W[n][m] = best;
    }
    return W;
  })();

  function gwAI(hist, me, level, memo) {
    const cands = gwCands(hist, me), n = cands.length;
    const asked = new Set(hist.filter(h => h.by === me && h.q).map(h => h.q));
    const nh = gwCands(hist, me ^ 1).length;
    const L = { easy: { noise: .5, guess: 3 }, normal: { noise: .14, guess: 2 }, hard: { noise: 0, guess: 2 } }[level] || { noise: .14, guess: 2 };
    if (n <= 1) return { guess: cands[0] ?? rnd(24) };
    if (level === 'easy' && n <= L.guess && Math.random() < .6) return { guess: pick(cands) };
    if (level === 'normal' && n === 2 && (nh <= 2 || Math.random() < .2)) return { guess: pick(cands) };
    if (level === 'hard') {
      const m = Math.max(1, Math.min(GW_CAST.length, nh));
      let top = [], bv = 1 / n;
      GW_Q.forEach(q => {
        if (asked.has(q.id)) return;
        let y = 0;
        cands.forEach(i => { if (q.test(GW_CAST[i])) y++; });
        if (y === 0 || y === n) return;
        const v = (y / n) * (1 - GW_W[m][y]) + ((n - y) / n) * (1 - GW_W[m][n - y]);
        if (v > bv + 1e-9) { bv = v; top = [q.id]; } else if (top.length && v > bv - 1e-9) top.push(q.id);
      });
      return top.length ? { q: pick(top) } : { guess: pick(cands) };
    }
    const opts = [];
    GW_Q.forEach(q => {
      if (asked.has(q.id)) return;
      let y = 0;
      cands.forEach(i => { if (q.test(GW_CAST[i])) y++; });
      if (y === 0 || y === n) return;
      const exp = (y * y + (n - y) * (n - y)) / n;
      opts.push({ q: q.id, s: exp * (1 + (Math.random() - .5) * L.noise * 2) + (level === 'easy' ? Math.random() * n * .6 : 0) });
    });
    if (!opts.length) return { guess: pick(cands) };
    opts.sort((a, b) => a.s - b.s);
    return { q: opts[0].q };
  }

  const GW_CSS = BASE_CSS.replace(/gm-@/g, 'gm-guess-who') + `
.gm-guess-who{--bx:#1c58b8;--accent:#1c58b8}
.gm-guess-who .gw-wrap{width:100%;display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:flex-start}
.gm-guess-who .gw-case{position:relative;flex:1 1 400px;max-width:640px;min-width:0;border-radius:18px;padding:12px 12px 14px;background:linear-gradient(160deg,#2f6fd0,#173f86);box-shadow:0 12px 30px rgba(15,35,90,.4),inset 0 2px 0 rgba(255,255,255,.3);border:3px solid #0f2c63}
.gm-guess-who .gw-logo{display:flex;justify-content:center;align-items:center;gap:8px;margin:0 0 8px;font:900 24px/1 "Trebuchet MS",var(--sans);letter-spacing:1px;color:#ffd23f;text-shadow:0 2px 0 #7a4b00,0 4px 8px rgba(0,0,0,.35);font-style:italic}
.gm-guess-who .gw-logo span{display:inline-block;padding:2px 10px;border-radius:12px;background:#d8423a;color:#fff;text-shadow:0 2px 0 #7a1a14;transform:rotate(-3deg)}
.gm-guess-who .gw-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;background:#0d2552;padding:8px;border-radius:12px;box-shadow:inset 0 3px 8px rgba(0,0,0,.6)}
.gm-guess-who .gw-c{position:relative;display:block;padding:0;border:0;background:#112d63;border-radius:9px;aspect-ratio:100/138;perspective:700px;min-width:0;box-shadow:inset 0 -6px 0 #091b3e}
.gm-guess-who .gw-in{position:absolute;inset:0;transform-origin:50% 100%;transform-style:preserve-3d;transition:transform .5s cubic-bezier(.45,1.45,.5,1)}
.gm-guess-who .gw-c.down .gw-in{transform:rotateX(-93deg)}
.gm-guess-who .gw-f,.gm-guess-who .gw-bk{position:absolute;inset:0;border-radius:9px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.gm-guess-who .gw-f{background:#fff;border:3px solid #fff;display:flex;flex-direction:column;box-shadow:0 2px 0 rgba(0,0,0,.25)}
.gm-guess-who .gw-f svg{display:block;width:100%;flex:1 1 auto;min-height:0}
.gm-guess-who .gw-f b{flex:none;display:block;padding:2px 0 3px;font:800 clamp(9px,1.6vw,13px)/1.1 var(--sans);text-align:center;color:#fff;background:#d8423a;letter-spacing:.3px}
.gm-guess-who .gw-bk{transform:rotateX(180deg);background:repeating-linear-gradient(45deg,#2b66c9 0 6px,#2459b3 6px 12px);border:2px solid #0f2c63}
.gm-guess-who .gw-c.sel .gw-f{box-shadow:0 0 0 3px #ffd23f,0 0 14px 4px rgba(255,210,63,.8)}
.gm-guess-who .gw-c.secret .gw-f{box-shadow:0 0 0 3px #3ddc84,0 0 14px 4px rgba(61,220,132,.75)}
.gm-guess-who .gw-c.wrong .gw-f{box-shadow:0 0 0 3px #ff5a4a,0 0 14px 4px rgba(255,90,74,.75)}
.gm-guess-who .gw-c:focus-visible{outline:3px solid #fff;outline-offset:2px}
.gm-guess-who .gw-c.pop .gw-in{animation:gw-pop .5s}
@keyframes gw-pop{0%{transform:scale(1)}40%{transform:scale(1.14)}100%{transform:scale(1)}}
.gm-guess-who .gw-bubble{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%) scale(.6);z-index:4;pointer-events:none;opacity:0;text-align:center;padding:14px 30px;border-radius:24px;border:4px solid #fff;color:#fff;font:900 clamp(34px,7vw,58px)/1 "Trebuchet MS",var(--sans);text-shadow:0 3px 0 rgba(0,0,0,.3);box-shadow:0 14px 36px rgba(0,0,0,.5)}
.gm-guess-who .gw-bubble small{display:block;margin-bottom:6px;font:800 14px/1.3 var(--sans);text-shadow:none;max-width:22em}
.gm-guess-who .gw-bubble.y{background:linear-gradient(#3fd27a,#1b9a52)}
.gm-guess-who .gw-bubble.n{background:linear-gradient(#ff6b5a,#c8332a)}
.gm-guess-who .gw-bubble.show{animation:gw-bub 1.7s ease both}
@keyframes gw-bub{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}14%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}22%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-56%) scale(1)}}
.gm-guess-who .gw-side{flex:0 1 300px;min-width:250px;display:flex;flex-direction:column;gap:10px}
.gm-guess-who .gw-card{background:#fff;border:1px solid #e3e5f0;border-radius:16px;padding:10px 12px;box-shadow:0 4px 14px rgba(30,30,70,.07)}
.gm-guess-who .gw-stat{display:flex;align-items:center;gap:10px;font:800 15px/1.25 var(--sans)}
.gm-guess-who .gw-stat i{flex:none;width:14px;height:14px;border-radius:50%;background:#3ddc84;box-shadow:0 0 0 3px rgba(61,220,132,.25)}
.gm-guess-who .gw-stat i.w{background:#e0a31f;box-shadow:0 0 0 3px rgba(224,163,31,.25)}
.gm-guess-who .gw-stat small{display:block;font:600 12px/1.3 var(--sans);color:#6b7190}
.gm-guess-who .gw-h{margin:0 0 6px;font:900 11px var(--sans);letter-spacing:1.2px;text-transform:uppercase;color:#6b7190}
.gm-guess-who .gw-mine{display:flex;gap:10px;align-items:center}
.gm-guess-who .gw-mine .gw-mf{flex:none;width:58px;height:80px;border-radius:8px;overflow:hidden;border:3px solid #d8423a;background:#fff}
.gm-guess-who .gw-mine .gw-mf svg{display:block;width:100%;height:100%}
.gm-guess-who .gw-mine b{font:900 17px var(--sans)}
.gm-guess-who .gw-mine small{display:block;font:600 12px/1.3 var(--sans);color:#6b7190}
.gm-guess-who .gw-tabs{display:flex;gap:6px;margin-bottom:8px}
.gm-guess-who .gw-tabs button{flex:1;min-height:38px;border-radius:11px;border:2px solid #d5d8e8;background:#fff;color:#2a2f45;font:800 13px var(--sans)}
.gm-guess-who .gw-tabs button.on{background:#1c58b8;border-color:#1c58b8;color:#fff}
.gm-guess-who .gw-chips{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px}
.gm-guess-who .gw-chips button{min-height:34px;padding:0 11px;border-radius:17px;border:2px solid #d5d8e8;background:#f7f8fd;color:#2a2f45;font:700 12.5px var(--sans)}
.gm-guess-who .gw-chips button.on{background:#ffd23f;border-color:#e0a31f;color:#3a2a00}
.gm-guess-who .gw-chips.cats button.on{background:#1c58b8;border-color:#1c58b8;color:#fff}
.gm-guess-who .gw-q{margin:6px 0;padding:8px 10px;border-radius:12px;background:#eef3ff;font:800 14px/1.3 var(--sans);color:#173f86;min-height:20px}
.gm-guess-who .gw-go{display:block;width:100%;min-height:42px;border:0;border-radius:12px;background:#1c58b8;color:#fff;font:800 14px var(--sans);box-shadow:inset 0 -3px 0 rgba(0,0,0,.22);margin-top:4px}
.gm-guess-who .gw-go.red{background:#d8423a}
.gm-guess-who .gw-go:disabled{opacity:.4;pointer-events:none}
.gm-guess-who .gw-type{display:flex;gap:6px;margin-top:8px}
.gm-guess-who .gw-type input{flex:1;min-width:0;height:40px;padding:0 12px;border-radius:11px;border:2px solid #d5d8e8;background:#fff;color:#1d2230;font:600 14px var(--sans)}
.gm-guess-who .gw-type input:focus{outline:none;border-color:#1c58b8}
.gm-guess-who .gw-type button{flex:none;width:44px;height:40px;border-radius:11px;border:0;background:#1c58b8;color:#fff;font:900 16px var(--sans)}
.gm-guess-who .gw-err{margin:4px 0 0;font:700 12px/1.35 var(--sans);color:#c8332a;min-height:0}
.gm-guess-who .gw-log{max-height:190px;overflow:auto;font:600 12.5px/1.4 var(--sans);color:#3d4360}
.gm-guess-who .gw-log div{padding:4px 0;border-bottom:1px dashed #eceef6}
.gm-guess-who .gw-log b.y{color:#1b9a52}.gm-guess-who .gw-log b.n{color:#c8332a}
.gm-guess-who .gw-log em{font-style:normal;font-weight:800;color:#1c58b8}
.gm-guess-who .gw-row{display:flex;gap:6px;flex-wrap:wrap}
.gm-guess-who .gw-sm{flex:1 1 auto;min-height:36px;padding:0 10px;border-radius:10px;border:2px solid #d5d8e8;background:#fff;color:#2a2f45;font:800 12.5px var(--sans)}
.gm-guess-who .gw-sm.on{border-color:#1c58b8;background:#e8f0ff}
.gm-guess-who .gw-big{display:flex;gap:14px;justify-content:center;margin:10px 0}
.gm-guess-who .gw-big div{width:96px}
.gm-guess-who .gw-big .gw-bf{width:96px;height:132px;border-radius:10px;overflow:hidden;border:3px solid #fff;box-shadow:0 6px 16px rgba(0,0,0,.3);background:#fff}
.gm-guess-who .gw-big svg{display:block;width:100%;height:100%}
.gm-guess-who .gw-big small{display:block;margin-top:4px;font:800 12px var(--sans);color:#4a5068}
.gm-guess-who .gw-big small b{display:block;font-size:14px;color:#1d2230}
@media(max-width:700px){.gm-guess-who .gw-side{flex:1 1 100%}.gm-guess-who .gw-grid{gap:4px;padding:5px}.gm-guess-who .gw-logo{font-size:18px}}
`;

  const GW_HELP = `<div class="bx-rules">
<p><b>Goal.</b> Work out which of the 24 people your opponent secretly picked before they work out yours.</p>
<p><b>Setup.</b> Each player secretly picks one person. All 24 faces start standing up on your board.</p>
<p><b>Your turn.</b> Ask one yes/no question about your opponent's person, for example "Does your person wear glasses?". Choose it from the menus or type it. The answer is automatic and always honest. Then flip down the faces that cannot be the answer: tap a face to flap it down or back up. Auto-flip can do it for you.</p>
<p><b>Final guess.</b> Instead of asking, you may guess a person. A correct guess wins the game. A wrong guess loses immediately.</p>
<p><b>Tips.</b> The best questions split the remaining faces in half. A hat or glasses question rarely helps once only a few faces remain.</p></div>`;

  const GW_ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="8" width="44" height="48" rx="6"/><circle cx="32" cy="27" r="9"/><path d="M26 25h-3M41 25h-3M28 31q4 3 8 0M16 52q4-12 16-12t16 12"/></svg>';

  Ameplay.register({
    id: 'guess-who', engine: { gwAI, gwQ, gwCands, GW_CAST, GW_Q, GW_W },
    title: 'Guess Who',
    category: 'Board',
    tint: '#1c58b8',
    blurb: 'Flip down faces, ask the right questions and pin down your rival’s secret person first.',
    help: 'Pick a secret person · ask a question from the menus or type one · tap faces to flip them down · use <kbd>Guess</kbd> for the final answer (a wrong guess loses!)',
    width: 940,
    format: v => v + ' pts',
    icon: GW_ICON,
    _t: { gwCands, gwAI, gwParse, GW_CAST, GW_Q },
    css: GW_CSS,
    mount(root, api) {
      const au = mkAudio(api);
      const sv = api.load() || {};
      const opt = { diff: ['easy', 'normal', 'hard'].includes(sv.diff) ? sv.diff : 'normal', auto: sv.auto !== false, fast: !!sv.fast };
      const save = () => api.save(opt);
      const faces = GW_CAST.map(gwFace);
      const wrap = mk('div', 'gw-wrap');
      const cs = mk('div', 'gw-case', '<div class="gw-logo"><span>GUESS</span>WHO?</div>');
      const grid = mk('div', 'gw-grid');
      const bubble = mk('div', 'gw-bubble');
      cs.append(grid, bubble);
      const side = mk('div', 'gw-side');
      wrap.append(cs, side); root.append(wrap);
      const netEl = mk('div', 'bx-net', '<i></i><span>Online</span>'); netEl.hidden = true; root.append(netEl);
      const pane = mk('div', 'bx-pane'); pane.hidden = true; root.append(pane);
      let paneCb = null, killNet = null;
      const cards = GW_CAST.map((c, i) => {
        const b = mk('button', 'gw-c');
        b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-label', c.name);
        b.innerHTML = `<span class="gw-in"><span class="gw-f">${faces[i]}<b>${c.name}</b></span><span class="gw-bk"></span></span>`;
        grid.append(b);
        return b;
      });

      const M = { mode: 'cpu', role: 'local', phase: 'menu', me: 0, sec: [-1, -1], turn: 0, hist: [], down: new Set(), tab: 'ask', cat: 'Gender', pickQ: null, guessSel: -1, mySel: -1, names: ['You', 'CPU'], tok: 0, ready: [false, false], rematch: [false, false], err: '', busy: false, hooked: false, scored: false, typed: '' };
      const now = () => performance.now();

      function showPane(html, cb, cls) { pane.className = 'bx-pane' + (cls ? ' ' + cls : ''); pane.innerHTML = html; pane.hidden = false; paneCb = cb || null; }
      function hidePane() { pane.hidden = true; paneCb = null; pane.innerHTML = ''; }
      api.on(pane, 'click', e => { const b = e.target.closest('[data-a]'); if (!b || !paneCb) return; au.unlock(); au.tone(520, .05, 'sine', .05); paneCb(b.dataset.a, b); });

      const sfx = {
        flap: () => { au.noise(.09, .06, 900); au.tone(260, .08, 'triangle', .04, 120); },
        yes: () => { au.tone(660, .12, 'sine', .07); au.tone(990, .18, 'sine', .07, 0, .1); },
        no: () => { au.tone(260, .2, 'sawtooth', .05, 150); },
        win: () => { [523, 659, 784, 1046].forEach((f, i) => au.tone(f, .3, 'triangle', .07, 0, i * .12)); },
        lose: () => { [392, 330, 262, 196].forEach((f, i) => au.tone(f, .35, 'sawtooth', .05, 0, i * .16)); },
        pick: () => au.tone(700, .06, 'triangle', .06)
      };

      function renderBoard() {
        cards.forEach((b, i) => {
          b.classList.toggle('down', M.down.has(i));
          b.classList.toggle('sel', (M.phase === 'pick' && M.mySel === i) || (M.phase === 'play' && M.tab === 'guess' && M.guessSel === i));
        });
      }

      function flap(i, down) {
        if (down) M.down.add(i); else M.down.delete(i);
        cards[i].classList.toggle('down', down);
        sfx.flap();
      }

      function bubbleShow(a, text) {
        bubble.className = 'gw-bubble ' + (a ? 'y' : 'n');
        bubble.innerHTML = `${text ? `<small>${esc(text)}</small>` : ''}${a ? 'YES' : 'NO'}`;
        void bubble.offsetWidth; bubble.classList.add('show');
        (a ? sfx.yes : sfx.no)();
      }

      function statusLine() {
        if (M.phase === 'pick') return M.mode === 'online' && M.ready[M.me] ? ['Ready', 'Waiting for your opponent to choose.', 1] : ['Choose your person', 'Tap a face, then confirm. Your opponent has to find it.', 0];
        if (M.phase === 'play') {
          if (M.turn === M.me) return ['Your turn', M.tab === 'guess' ? 'Tap a face on the board to guess it.' : 'Ask a question, or make your final guess.', 0];
          return [M.mode === 'cpu' ? 'CPU is thinking…' : `${esc(M.names[M.turn])} is thinking…`, 'Flip down faces on your board while you wait.', 1];
        }
        if (M.phase === 'over') return ['Game over', '', 1];
        return ['', '', 0];
      }

      function histHtml() {
        if (!M.hist.length) return '<div>No questions yet.</div>';
        return M.hist.slice().reverse().map(h => {
          const who = h.by === M.me ? 'You' : M.mode === 'cpu' ? 'CPU' : esc(M.names[h.by]);
          if (h.guess != null) return `<div><em>${who}</em> guessed ${esc(GW_CAST[h.guess].name)}: <b class="${h.ok ? 'y' : 'n'}">${h.ok ? 'Correct!' : 'Wrong'}</b></div>`;
          const q = gwQ(h.q);
          return `<div><em>${who}</em> ${esc(h.text || q.text)} <b class="${h.a ? 'y' : 'n'}">${h.a ? 'Yes' : 'No'}</b></div>`;
        }).join('');
      }

      function renderSide() {
        if (M.phase === 'menu') { side.innerHTML = ''; return; }
        const [h, sub, w] = statusLine();
        let html = `<div class="gw-card"><div class="gw-stat"><i class="${w ? 'w' : ''}"></i><div>${h}<small>${sub}</small></div></div></div>`;
        if (M.phase === 'pick') {
          const sel = M.mySel;
          html += `<div class="gw-card"><div class="gw-h">Your secret person</div><div class="gw-mine">${sel >= 0 ? `<div class="gw-mf">${faces[sel]}</div><div><b>${GW_CAST[sel].name}</b><small>Your opponent has to guess this one.</small></div>` : '<div><small>Tap a face on the board.</small></div>'}</div>
<div class="gw-row" style="margin-top:8px"><button class="gw-sm" data-s="rand" ${M.ready[M.me] ? 'disabled' : ''}>Random</button><button class="gw-sm" data-s="menu">Leave</button></div>
<button class="gw-go" data-s="ok" ${sel < 0 || (M.mode === 'online' && M.ready[M.me]) ? 'disabled' : ''}>${M.mode === 'online' && M.ready[M.me] ? 'Waiting…' : 'Confirm'}</button></div>`;
        } else if (M.phase === 'play' || M.phase === 'over') {
          const my = M.sec[M.me] >= 0 ? M.sec[M.me] : M.mySel;
          html += `<div class="gw-card"><div class="gw-h">Your person</div><div class="gw-mine"><div class="gw-mf">${faces[my]}</div><div><b>${GW_CAST[my].name}</b><small>${[...M.down].length} faces flipped down</small></div></div></div>`;
          if (M.phase === 'play') {
            const mine = M.turn === M.me && !M.busy;
            html += `<div class="gw-card"><div class="gw-tabs"><button data-s="tab:ask" class="${M.tab === 'ask' ? 'on' : ''}">Ask a question</button><button data-s="tab:guess" class="${M.tab === 'guess' ? 'on' : ''}">Final guess</button></div>`;
            if (M.tab === 'ask') {
              html += `<div class="gw-chips cats">${GW_CATS.map(c => `<button data-s="cat:${c}" class="${M.cat === c ? 'on' : ''}">${c}</button>`).join('')}</div>
<div class="gw-chips">${GW_Q.filter(q => q.cat === M.cat).map(q => `<button data-s="q:${q.id}" class="${M.pickQ === q.id ? 'on' : ''}" ${M.hist.some(h => h.by === M.me && h.q === q.id) ? 'style="opacity:.45"' : ''}>${q.label}</button>`).join('')}</div>
<div class="gw-q">${M.pickQ ? esc(gwQ(M.pickQ).text) : 'Pick an option above, or type your own question.'}</div>
<button class="gw-go" data-s="ask" ${mine && M.pickQ && !M.hist.some(h => h.by === M.me && h.q === M.pickQ) ? '' : 'disabled'}>Ask</button>
<div class="gw-type"><input type="text" maxlength="80" placeholder="Or type: does she wear glasses?" value="${esc(M.typed)}" ${mine ? '' : 'disabled'}><button data-s="type" ${mine ? '' : 'disabled'} aria-label="Ask">&rarr;</button></div><div class="gw-err">${esc(M.err)}</div>`;
            } else {
              const g = M.guessSel;
              html += `<p style="margin:2px 0 8px;font:600 13px/1.4 var(--sans);color:#4a5068">Tap a face on the board. A wrong guess loses the game!</p><div class="gw-q">${g >= 0 ? `Is it <b>${GW_CAST[g].name}</b>?` : 'No face selected.'}</div><button class="gw-go red" data-s="guess" ${mine && g >= 0 ? '' : 'disabled'}>Guess ${g >= 0 ? GW_CAST[g].name : ''}</button>`;
            }
            html += '</div>';
          }
          html += `<div class="gw-card"><div class="gw-h">Questions asked</div><div class="gw-log">${histHtml()}</div></div>
<div class="gw-card"><div class="gw-row"><button class="gw-sm ${opt.auto ? 'on' : ''}" data-s="auto">Auto-flip: ${opt.auto ? 'On' : 'Off'}</button><button class="gw-sm" data-s="reset">Stand all up</button><button class="gw-sm" data-s="help">Rules</button>${M.phase === 'play' ? '<button class="gw-sm" data-s="resign">Resign</button>' : ''}</div></div>`;
        }
        side.innerHTML = html;
        const inp = side.querySelector('.gw-type input');
        if (inp) { inp.addEventListener('input', () => { M.typed = inp.value; }); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); typedAsk(); } }); }
      }

      function typedAsk() {
        if (M.phase !== 'play' || M.turn !== M.me || M.busy) return;
        const r = gwParse(M.typed);
        if (r.err) { M.err = r.err; renderSide(); return; }
        M.err = '';
        if (M.hist.some(h => h.by === M.me && h.q === r.q)) { M.err = 'You already asked that one.'; renderSide(); return; }
        M.pickQ = r.q; M.typed = '';
        askQ(r.q);
      }

      api.on(side, 'click', e => {
        au.unlock();
        const b = e.target.closest('[data-s]');
        if (!b) return;
        const s = b.dataset.s;
        if (s.startsWith('tab:')) { M.tab = s.slice(4); M.guessSel = -1; renderBoard(); renderSide(); }
        else if (s.startsWith('cat:')) { M.cat = s.slice(4); renderSide(); }
        else if (s.startsWith('q:')) { M.pickQ = s.slice(2); M.err = ''; renderSide(); }
        else if (s === 'ask') { if (M.pickQ) askQ(M.pickQ); }
        else if (s === 'type') typedAsk();
        else if (s === 'guess') { if (M.guessSel >= 0) doGuess(M.guessSel); }
        else if (s === 'auto') { opt.auto = !opt.auto; save(); renderSide(); }
        else if (s === 'reset') { [...M.down].forEach(i => flap(i, false)); renderSide(); }
        else if (s === 'help') showPane(`<div class="bx-box wide"><p class="bx-kick">Rules</p><h3>How to play Guess Who</h3>${GW_HELP}<button class="bx-btn" data-a="x">Back</button></div>`, () => hidePane());
        else if (s === 'resign') showPane(`<div class="bx-box"><h3>Resign?</h3><p>You will lose this game.</p><button class="bx-btn" data-a="y">Resign</button><button class="bx-btn alt" data-a="n">Keep playing</button></div>`, a => { hidePane(); if (a === 'y') resign(); });
        else if (s === 'rand') { M.mySel = rnd(24); sfx.pick(); renderBoard(); renderSide(); }
        else if (s === 'ok') confirmPick();
        else if (s === 'menu') { if (M.mode === 'online') leaveOnline(); showMenu(); }
      });

      api.on(grid, 'click', e => {
        au.unlock();
        const b = e.target.closest('.gw-c');
        if (!b) return;
        const i = +b.dataset.i;
        if (M.phase === 'pick') {
          if (M.mode === 'online' && M.ready[M.me]) return;
          M.mySel = i; sfx.pick(); renderBoard(); renderSide();
        } else if (M.phase === 'play' || M.phase === 'over') {
          if (M.phase === 'play' && M.tab === 'guess' && M.turn === M.me && !M.busy) { M.guessSel = i; sfx.pick(); renderBoard(); renderSide(); }
          else if (M.phase === 'play') { flap(i, !M.down.has(i)); renderSide(); }
        }
      });

      function menuHtml() {
        return `<div class="bx-box"><p class="bx-kick">Mystery</p><h3>Guess Who?</h3><p>Pick a secret person, ask yes/no questions, flip down the faces that don't fit and be the first to name your rival's person.</p>
<div class="bx-lbl">Computer level</div><div class="bx-seg">${['easy', 'normal', 'hard'].map(d => `<button data-a="d:${d}" class="${opt.diff === d ? 'on' : ''}">${d === 'hard' ? 'Hardest' : d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>
<button class="bx-btn" data-a="cpu">Play vs computer</button>
<button class="bx-btn" data-a="online">Play online<small>1 vs 1 with a friend</small></button>
<div class="bx-row"><button class="bx-btn alt sm" data-a="help">How to play</button><button class="bx-btn alt sm" data-a="auto">Auto-flip: ${opt.auto ? 'On' : 'Off'}</button></div></div>`;
      }
      function showMenu() {
        M.tok++; M.phase = 'menu'; M.mode = 'cpu'; M.role = 'local';
        M.down.clear(); renderBoard(); renderSide();
        showPane(menuHtml(), menuAct);
      }
      function menuAct(a) {
        if (a.startsWith('d:')) { opt.diff = a.slice(2); save(); showPane(menuHtml(), menuAct); }
        else if (a === 'cpu') { M.mode = 'cpu'; beginPick(); }
        else if (a === 'online') startOnline();
        else if (a === 'auto') { opt.auto = !opt.auto; save(); showPane(menuHtml(), menuAct); }
        else if (a === 'help') showPane(`<div class="bx-box wide"><p class="bx-kick">Rules</p><h3>How to play Guess Who</h3>${GW_HELP}<button class="bx-btn" data-a="x">Back</button></div>`, () => showPane(menuHtml(), menuAct));
      }

      function newSession() {
        M.tok++; M.sec = [-1, -1]; M.hist = []; M.down.clear(); M.mySel = -1; M.guessSel = -1; M.tab = 'ask'; M.pickQ = null; M.err = ''; M.typed = '';
        M.ready = [false, false]; M.rematch = [false, false]; M.busy = false; M.scored = false; M.turn = 0;
        cards.forEach(c => c.classList.remove('secret', 'wrong', 'sel'));
        bubble.className = 'gw-bubble';
      }
      function beginPick() {
        newSession();
        M.phase = 'pick';
        if (M.mode !== 'online') { M.role = 'local'; M.me = 0; M.names = ['You', 'CPU']; }
        api.score(0);
        hidePane(); renderBoard(); renderSide();
      }

      function confirmPick() {
        if (M.mySel < 0) return;
        if (M.mode === 'cpu') {
          M.sec[0] = M.mySel; M.sec[1] = rnd(24);
          startPlay(rnd(2));
          return;
        }
        M.ready[M.me] = true;
        if (M.role === 'guest') api.net.send({ t: 'pick', i: M.mySel });
        else { M.sec[0] = M.mySel; tryStartOnline(); }
        renderSide();
      }
      function tryStartOnline() {
        if (M.role !== 'host' || M.sec[0] < 0 || M.sec[1] < 0) return;
        const first = rnd(2);
        api.net.send({ t: 'start', first });
        startPlay(first);
      }
      function startPlay(first) {
        M.phase = 'play'; M.turn = first; M.hist = []; M.down.clear(); M.mySel = M.sec[M.me] >= 0 ? M.sec[M.me] : M.mySel;
        hidePane(); renderBoard(); renderSide();
        api.toast(first === M.me ? 'You go first' : (M.mode === 'cpu' ? 'CPU goes first' : esc(M.names[first]) + ' goes first'));
        nextTurn();
      }

      function answerFor(asker, qid) {
        const target = GW_CAST[M.sec[asker ^ 1]];
        return !!gwQ(qid).test(target);
      }

      function askQ(qid) {
        if (M.phase !== 'play' || M.turn !== M.me || M.busy) return;
        if (M.hist.some(h => h.by === M.me && h.q === qid)) { M.err = 'You already asked that one.'; renderSide(); return; }
        if (M.mode === 'online' && M.role === 'guest') { M.busy = true; api.net.send({ t: 'ask', q: qid }); renderSide(); return; }
        qaEvent(M.me, qid, answerFor(M.me, qid));
      }

      function qaEvent(by, qid, a) {
        const h = { by, q: qid, a: !!a };
        M.hist.push(h);
        if (M.mode === 'online' && M.role === 'host') api.net.send({ t: 'qa', by, q: qid, a: !!a, turn: by ^ 1 });
        showQA(h, by ^ 1);
      }
      function showQA(h, nextTurn) {
        M.busy = true; M.pickQ = null; M.err = '';
        const q = gwQ(h.q);
        bubbleShow(h.a, (h.by === M.me ? 'You ask: ' : (M.mode === 'cpu' ? 'CPU asks: ' : esc(M.names[h.by]) + ' asks: ')) + q.text);
        renderSide();
        const tok = M.tok;
        api.timeout(() => {
          if (tok !== M.tok) return;
          if (h.by === M.me && opt.auto) {
            const out = [];
            GW_CAST.forEach((c, i) => { if (!!q.test(c) !== h.a && !M.down.has(i)) out.push(i); });
            out.forEach((i, k) => api.timeout(() => { if (tok === M.tok) flap(i, true); }, k * 70));
            api.timeout(() => { if (tok === M.tok) { M.busy = false; M.turn = nextTurn; renderSide(); nextTurn_(); } }, out.length * 70 + 650);
          } else { M.busy = false; M.turn = nextTurn; renderSide(); nextTurn_(); }
        }, 1500 / (opt.fast ? 2 : 1));
      }
      const nextTurn_ = () => nextTurn();
      function nextTurn() {
        if (M.phase !== 'play') return;
        renderSide();
        if (M.mode === 'cpu' && M.turn === 1 && !M.busy) {
          const tok = M.tok;
          M.busy = true; renderSide();
          api.timeout(() => {
            if (tok !== M.tok || M.phase !== 'play') return;
            M.busy = false;
            const d = gwAI(M.hist, 1, opt.diff);
            if (d.guess != null) { cpuGuess(d.guess); return; }
            qaEvent(1, d.q, answerFor(1, d.q));
          }, 900 + rnd(800));
        }
      }
      function cpuGuess(i) { finishGuess(1, i); }

      function doGuess(i) {
        if (M.phase !== 'play' || M.turn !== M.me || M.busy) return;
        if (M.mode === 'online' && M.role === 'guest') { M.busy = true; api.net.send({ t: 'guess', i }); renderSide(); return; }
        finishGuess(M.me, i);
      }
      function finishGuess(by, i) {
        const ok = i === M.sec[by ^ 1];
        const win = ok ? by : by ^ 1;
        M.hist.push({ by, guess: i, ok });
        if (M.mode === 'online' && M.role === 'host') api.net.send({ t: 'end', by, i, ok, win, sec: M.sec.slice() });
        endGame(win, by, i, ok, '');
      }
      function resign() {
        if (M.phase !== 'play') return;
        if (M.mode === 'online' && M.role === 'guest') { api.net.send({ t: 'resign' }); return; }
        const win = M.me ^ 1;
        if (M.mode === 'online') api.net.send({ t: 'end', by: -1, i: -1, ok: false, win, sec: M.sec.slice(), why: 'resign' });
        endGame(win, -1, -1, false, 'resign');
      }

      function endGame(win, by, i, ok, why) {
        if (M.phase === 'over') return;
        M.phase = 'over'; M.busy = false;
        const mine = win === M.me;
        cards.forEach((c, k) => {
          c.classList.remove('down');
          if (k === M.sec[M.me ^ 1]) c.classList.add('secret');
          if (by >= 0 && !ok && k === i) { c.classList.remove('secret'); c.classList.add('wrong'); }
        });
        M.down.clear();
        (mine ? sfx.win : sfx.lose)();
        let pts = 0;
        if (mine && M.mode === 'cpu') {
          const asked = M.hist.filter(h => h.by === 0 && h.q).length;
          pts = Math.round(Math.max(50, 400 - asked * 25) * ({ easy: .5, normal: 1, hard: 1.5 }[opt.diff]));
          if (!M.scored) { M.scored = true; api.submit(pts); }
        }
        api.score(pts);
        renderSide();
        const theirName = GW_CAST[M.sec[M.me ^ 1]], myName = GW_CAST[M.sec[M.me]];
        const reason = why === 'resign' ? (mine ? 'Your opponent resigned.' : 'You resigned.') : why === 'left' ? 'Your opponent left the game.' : by === M.me ? (ok ? `You guessed ${theirName.name} correctly!` : `You guessed ${GW_CAST[i].name}, but it was ${theirName.name}.`) : (ok ? `${M.mode === 'cpu' ? 'The CPU' : esc(M.names[by])} guessed ${myName.name}.` : `${M.mode === 'cpu' ? 'The CPU' : esc(M.names[by])} guessed ${GW_CAST[i].name} and was wrong.`);
        const online = M.mode === 'online';
        const result = () => {
          if (M.phase !== 'over') return;
          showPane(`<div class="bx-box"><p class="bx-kick">${mine ? 'Victory' : 'Defeat'}</p><h3>${mine ? 'You win!' : 'You lose'}</h3><p>${reason}</p>
<div class="gw-big"><div><div class="gw-bf">${faces[M.sec[M.me ^ 1]]}</div><small>Their person<b>${theirName.name}</b></small></div><div><div class="gw-bf">${faces[M.sec[M.me]]}</div><small>Your person<b>${myName.name}</b></small></div></div>
${pts ? `<p><b>${pts} pts</b></p>` : ''}
${online && why === 'left' ? `<button class="bx-btn" data-a="cpu">Play vs computer</button><button class="bx-btn alt" data-a="lobby">Back to lobby</button>` : online ? `<button class="bx-btn" data-a="rematch">${M.rematch[M.me] ? 'Waiting for opponent…' : 'Rematch'}</button><button class="bx-btn alt" data-a="lobby">Back to lobby</button>` : `<button class="bx-btn" data-a="again">Play again</button><button class="bx-btn alt" data-a="menu">Menu</button>`}
<button class="bx-btn alt sm" data-a="look">Look at the board</button></div>`, a => {
            if (a === 'again') { hidePane(); beginPick(); }
            else if (a === 'menu') showMenu();
            else if (a === 'look') showPane('<div class="bx-row" style="position:absolute;left:0;right:0;bottom:8px;justify-content:center"><button class="bx-btn sm" data-a="back">Results</button></div>', result, 'clear');
            else if (a === 'rematch') rematch();
            else if (a === 'cpu') { leaveOnline(); M.mode = 'cpu'; beginPick(); }
            else if (a === 'lobby') startOnline();
          });
        };
        api.timeout(result, 1300);
      }

      function leaveOnline() {
        HS.clear();
        if (killNet) { killNet(); killNet = null; }
        M.hooked = false;
        try { api.net.close(); } catch (e) {}
        M.mode = 'cpu'; M.role = 'local'; M.me = 0; netEl.hidden = true;
      }
      function rematch() {
        if (M.rematch[M.me]) return;
        M.rematch[M.me] = true;
        api.net.send({ t: 'rm' });
        showPane(`<div class="bx-box"><h3>Rematch requested</h3><p>Waiting for ${esc(M.names[M.me ^ 1])}…</p><button class="bx-btn alt" data-a="lobby">Back to lobby</button></div>`, a => { if (a === 'lobby') startOnline(); });
        checkRematch();
      }
      function checkRematch() {
        if (M.role !== 'host' || !(M.rematch[0] && M.rematch[1])) return;
        beginPick(); M.mode = 'online';
        api.net.send({ t: 'again' });
      }

      function snapFor() {
        return { phase: M.phase, hist: M.hist, turn: M.turn, sec: M.phase === 'over' ? M.sec : null, mine: M.sec[1], hostReady: M.sec[0] >= 0, names: M.names, rm: M.rematch };
      }

      const HS = mkHs(api, 'guess-who');
      function saveHost() {
        if (M.mode !== 'online' || M.role !== 'host') return;
        if (M.phase === 'play') HS.save({ sec: M.sec, hist: M.hist, turn: M.turn, down: [...M.down] });
        else if (M.phase === 'over') HS.clear();
      }
      function offerResume(sv, pl) {
        showPane(hsPane('Online', `Saved game: ${sv.hist.length} question${sv.hist.length === 1 ? '' : 's'} asked.`), a => {
          if (a === 'new') { HS.clear(); hidePane(); return; }
          M.sec = sv.sec.slice(); M.hist = sv.hist; M.mySel = M.sec[0]; M.down = new Set(sv.down); M.busy = false; M.rematch = [false, false];
          M.turn = M.hist.length ? M.hist[M.hist.length - 1].by ^ 1 : sv.turn; M.phase = 'play';
          hidePane(); renderBoard(); renderSide();
          api.toast('Game resumed');
          api.timeout(() => { if (M.mode === 'online' && M.role === 'host' && pl[1]) api.net.sendTo(pl[1].id, { t: 'snap', ...snapFor() }); }, 500);
        });
      }

      function hookNet() {
        if (M.hooked) return;
        M.hooked = true;
        killNet = mkNetHooks(api, {
          data: onData,
          leave: () => {
            if (M.mode !== 'online' || M.role !== 'host' || M.phase === 'menu') return;
            if (M.phase === 'play') { api.net.send({ t: 'end', by: -1, i: -1, ok: false, win: 0, sec: M.sec.slice(), why: 'left' }); endGame(0, -1, -1, false, 'left'); }
            else showPane(`<div class="bx-box"><p class="bx-kick">Online</p><h3>Opponent left</h3><p>${esc(M.names[1])} left the game.</p><button class="bx-btn" data-a="cpu">Play vs computer</button><button class="bx-btn alt" data-a="lobby">Back to lobby</button></div>`, a => { if (a === 'cpu') { leaveOnline(); M.mode = 'cpu'; beginPick(); } else startOnline(); });
          },
          rejoin: p => {
            if (M.mode !== 'online' || M.role !== 'host' || !p) return;
            api.net.sendTo(p.id, { t: 'snap', ...snapFor() });
          },
          lobby: () => { if (M.mode === 'online' && M.role === 'guest') { M.keepDown = M.phase === 'play' ? [...M.down] : null; startOnline(); } },
          close: reason => {
            if (M.mode !== 'online' || M.role !== 'guest') return;
            M.tok++; sfx.lose();
            const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
            showPane(`<div class="bx-box"><p class="bx-kick">Online</p><h3>${h}</h3><p>The game cannot continue.</p><button class="bx-btn" data-a="room">Online lobby</button><button class="bx-btn alt" data-a="cpu">Play vs computer</button></div>`, a => { if (a === 'room') startOnline(); else { leaveOnline(); M.mode = 'cpu'; beginPick(); } });
          }
        });
        api.interval(saveHost, 1000);
        window.addEventListener('pagehide', saveHost);
        api.interval(() => {
          if (M.mode !== 'online') { netEl.hidden = true; return; }
          netEl.hidden = false;
          const on = api.net.connected;
          netEl.classList.toggle('bad', !on);
          netEl.lastChild.textContent = !on ? 'Reconnecting…' : M.role === 'host' ? 'Online · host' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        }, 1000);
      }

      async function startOnline() {
        M.tok++; const tok = M.tok;
        hookNet();
        M.mode = 'online'; M.role = null; M.phase = 'menu'; M.down.clear(); renderBoard(); renderSide(); hidePane();
        const r = await api.net.room({ title: 'Guess Who', sizes: [2], defaultSize: 2, min: 2, max: 2 });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { leaveOnline(); return showMenu(); }
        const pl = r.players || [];
        beginPick();
        M.mode = 'online'; M.role = r.role; M.me = r.role === 'host' ? 0 : 1;
        M.names = [pl[0] ? pl[0].name : 'Host', pl[1] ? pl[1].name : 'Guest'];
        renderSide();
        if (r.role === 'host' && pl.length > 1) { const sv = HS.load(); if (sv && sv.sec && sv.hist) offerResume(sv, pl); }
      }

      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (M.role === 'host') {
          if (d.t === 'pick') {
            if (M.phase !== 'pick' || M.sec[1] >= 0 || !Number.isInteger(d.i) || d.i < 0 || d.i > 23) return;
            M.sec[1] = d.i; M.ready[1] = true;
            api.net.sendTo(from, { t: 'ok' });
            if (M.sec[0] >= 0) tryStartOnline(); else { api.toast(esc(M.names[1]) + ' is ready'); }
            renderSide();
          } else if (d.t === 'ask') {
            if (M.phase !== 'play' || M.turn !== 1 || M.busy || !gwQ(d.q) || M.hist.some(h => h.by === 1 && h.q === d.q)) { api.net.sendTo(from, { t: 'snap', ...snapFor(), mine: M.sec[1] }); return; }
            qaEvent(1, d.q, answerFor(1, d.q));
          } else if (d.t === 'guess') {
            if (M.phase !== 'play' || M.turn !== 1 || M.busy || !Number.isInteger(d.i) || d.i < 0 || d.i > 23) return;
            finishGuess(1, d.i);
          } else if (d.t === 'resign') {
            if (M.phase !== 'play') return;
            api.net.send({ t: 'end', by: -1, i: -1, ok: false, win: 0, sec: M.sec.slice(), why: 'resign' });
            endGame(0, -1, -1, false, 'resign');
          } else if (d.t === 'rm') { M.rematch[1] = true; if (M.phase === 'over') api.toast(esc(M.names[1]) + ' wants a rematch'); checkRematch(); }
        } else {
          if (d.t === 'start') { startPlay(d.first); }
          else if (d.t === 'qa') {
            if (!gwQ(d.q)) return;
            const h = { by: d.by, q: d.q, a: !!d.a };
            M.hist.push(h); M.busy = false;
            showQA(h, d.turn);
          } else if (d.t === 'end') {
            M.sec = d.sec.slice();
            if (d.by >= 0) M.hist.push({ by: d.by, guess: d.i, ok: d.ok });
            endGame(d.win, d.by, d.i, d.ok, d.why || '');
          } else if (d.t === 'ok') { renderSide(); }
          else if (d.t === 'again') { beginPick(); M.mode = 'online'; M.role = 'guest'; M.me = 1; renderSide(); }
          else if (d.t === 'rm') { M.rematch[0] = true; if (M.phase === 'over') api.toast(esc(M.names[0]) + ' wants a rematch'); }
          else if (d.t === 'snap') {
            M.names = d.names || M.names; M.rematch = d.rm || M.rematch; M.busy = false;
            if (d.phase === 'play' || d.phase === 'over') {
              M.sec = [-1, d.mine ?? -1]; M.mySel = d.mine ?? M.mySel; M.hist = d.hist || []; M.turn = d.turn; M.phase = 'play'; if (M.keepDown) { M.down = new Set(M.keepDown); M.keepDown = null; }
              hidePane(); renderBoard(); renderSide();
              if (d.phase === 'over' && d.sec) { M.sec = d.sec; endGame(M.hist.length && M.hist[M.hist.length - 1].ok === true ? M.hist[M.hist.length - 1].by : (M.hist.length ? M.hist[M.hist.length - 1].by ^ 1 : 0), -1, -1, false, ''); }
            } else {
              M.phase = 'pick'; if (d.mine >= 0) { M.mySel = d.mine; M.ready[1] = true; }
              hidePane(); renderBoard(); renderSide();
            }
          }
        }
      }

      renderSide();
      if (api.net.invite) startOnline(); else showMenu();
      root._gw = { M, opt };
      return { destroy() { window.removeEventListener('pagehide', saveHost); M.tok++; if (killNet) killNet(); } };
    }
  });

  (() => {
    const F = [0, 3, 5, 8, 9, 14], px = 29, py = 80, cw = 52, ch = 78, gap = 6;
    let g = '';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
      const i = r * 6 + c, x = px + c * (cw + gap), y = py + r * (ch + 8);
      const down = (i === 4 || i === 7);
      g += down
        ? `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="6" fill="#0b1f46"/><rect x="${x}" y="${y + ch - 9}" width="${cw}" height="9" rx="3" fill="#2b66c9"/>`
        : `<svg x="${x}" y="${y}" width="${cw}" height="${ch - 14}" viewBox="0 0 100 120" preserveAspectRatio="xMidYMid slice">${gwFace(GW_CAST[F[i % 6] + (r ? 6 : 0)]).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg><rect x="${x}" y="${y + ch - 14}" width="${cw}" height="14" fill="#d8423a"/><rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="6" fill="none" stroke="#fff" stroke-width="3"/>`;
    }
    Ameplay.covers['guess-who'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="gwc-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f6fd0"/><stop offset="1" stop-color="#173f86"/></linearGradient></defs><rect width="400" height="300" fill="url(#gwc-b)"/><rect x="8" y="8" width="384" height="284" rx="14" fill="none" stroke="#0f2c63" stroke-width="4"/><g transform="rotate(-3 200 36)"><rect x="96" y="14" width="96" height="40" rx="12" fill="#d8423a"/><text x="144" y="44" text-anchor="middle" font-family="Trebuchet MS,Arial" font-weight="900" font-style="italic" font-size="28" fill="#fff">GUESS</text></g><text x="208" y="46" font-family="Trebuchet MS,Arial" font-weight="900" font-style="italic" font-size="32" fill="#ffd23f">WHO?</text>${g}<g transform="translate(334 268) rotate(8)"><rect x="-26" y="-20" width="70" height="40" rx="14" fill="#fff"/><path d="M-6 20l-6 12l16-12z" fill="#fff"/><text x="9" y="9" text-anchor="middle" font-family="Trebuchet MS,Arial" font-weight="900" font-size="28" fill="#d8423a">?</text></g></svg>`;
  })();

})();
