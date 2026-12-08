(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = n => Math.floor(Math.random() * n);
  const pick = a => a[rnd(a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => { t = clamp(t, 0, 1); return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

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

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  const CL_W = 24, CL_H = 25;
  const CL_SUS = [
    { n: 'Miss Scarlett', s: 'Scarlett', c: '#d8352f', d: '#8f1d1a', st: [16, 0] },
    { n: 'Colonel Mustard', s: 'Mustard', c: '#e8b820', d: '#946d06', st: [23, 8] },
    { n: 'Mrs. White', s: 'White', c: '#f3f1ea', d: '#a29fb0', st: [16, 24] },
    { n: 'Mr. Green', s: 'Green', c: '#2f9e5a', d: '#176b38', st: [7, 24] },
    { n: 'Mrs. Peacock', s: 'Peacock', c: '#2f72d6', d: '#16438c', st: [0, 18] },
    { n: 'Professor Plum', s: 'Plum', c: '#8f45b8', d: '#55227c', st: [0, 5] }
  ];
  const CL_WEP = ['Candlestick', 'Dagger', 'Lead Pipe', 'Revolver', 'Rope', 'Wrench'];
  const CL_RM = [
    { n: 'Study', r: [0, 0, 6, 3], d: [[6, 4], [7, 1]], pass: 8, col: '#8a5a3a', col2: '#6d4228' },
    { n: 'Hall', r: [9, 0, 14, 6], d: [[8, 4], [11, 7], [12, 7]], pass: -1, col: '#b8934a', col2: '#8f6e2c' },
    { n: 'Lounge', r: [17, 0, 23, 5], d: [[17, 6], [16, 2]], pass: 6, col: '#b04a42', col2: '#82312b' },
    { n: 'Library', r: [0, 7, 5, 11], d: [[6, 9], [3, 6]], pass: -1, col: '#6f5a8f', col2: '#4f3d6d' },
    { n: 'Dining Room', r: [16, 9, 23, 14], d: [[15, 11], [16, 8], [20, 15]], pass: -1, col: '#c5782f', col2: '#97541a' },
    { n: 'Billiard Room', r: [0, 13, 5, 17], d: [[6, 15], [3, 12], [3, 18]], pass: -1, col: '#2f8456', col2: '#1d5e3a' },
    { n: 'Conservatory', r: [0, 20, 5, 24], d: [[4, 19]], pass: 2, col: '#58a86a', col2: '#3a7e4b' },
    { n: 'Ballroom', r: [8, 18, 15, 24], d: [[9, 17], [14, 17], [7, 21], [16, 21]], pass: -1, col: '#c78fc4', col2: '#9a5f98' },
    { n: 'Kitchen', r: [18, 19, 23, 24], d: [[19, 18]], pass: 0, col: '#5f8ab8', col2: '#3f6794' }
  ];
  const CL_CELLAR = [9, 8, 14, 14];
  const CL_CARDS = CL_SUS.map(s => s.n).concat(CL_WEP, CL_RM.map(r => r.n));
  const clCat = c => c < 6 ? 0 : c < 12 ? 1 : 2;
  const CL_CAT_LO = [0, 6, 12], CL_CAT_HI = [6, 12, 21];
  const CL_KIND = new Int8Array(CL_W * CL_H).fill(-1);
  CL_RM.forEach((m, i) => { for (let r = m.r[1]; r <= m.r[3]; r++) for (let c = m.r[0]; c <= m.r[2]; c++) CL_KIND[r * CL_W + c] = i; });
  for (let r = CL_CELLAR[1]; r <= CL_CELLAR[3]; r++) for (let c = CL_CELLAR[0]; c <= CL_CELLAR[2]; c++) CL_KIND[r * CL_W + c] = 9;
  const CL_DOOR = new Map();
  CL_RM.forEach((m, i) => m.d.forEach(([c, r]) => CL_DOOR.set(r * CL_W + c, i)));
  const CL_NB = [];
  for (let id = 0; id < CL_W * CL_H; id++) {
    const a = [];
    if (CL_KIND[id] === -1) {
      const c = id % CL_W, r = (id / CL_W) | 0;
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([dc, dr]) => {
        const x = c + dc, y = r + dr;
        if (x >= 0 && y >= 0 && x < CL_W && y < CL_H && CL_KIND[y * CL_W + x] === -1) a.push(y * CL_W + x);
      });
    }
    CL_NB.push(a);
  }

  let CL_DIST = null;
  function clDist() {
    if (CL_DIST) return CL_DIST;
    CL_DIST = CL_RM.map(m => {
      const d = new Int16Array(CL_W * CL_H).fill(999), q = [];
      m.d.forEach(([c, r]) => { d[r * CL_W + c] = 0; q.push(r * CL_W + c); });
      for (let h = 0; h < q.length; h++) for (const nb of CL_NB[q[h]]) if (d[nb] === 999) { d[nb] = d[q[h]] + 1; q.push(nb); }
      return d;
    });
    return CL_DIST;
  }

  function clReach(V, seat) {
    const ch = V.seats[seat].ch, from = V.pawn[ch], roll = V.roll || 0;
    const blocked = new Set();
    V.pawn.forEach((p, i) => { if (i !== ch && p < 1000) blocked.add(p); });
    const dist = new Map(), prev = new Map(), q = [], res = new Map();
    const startRoom = from >= 1000 ? from - 1000 : -1;
    const push = (cell, d, pr) => { if (dist.has(cell) || blocked.has(cell)) return; dist.set(cell, d); prev.set(cell, pr); q.push(cell); };
    if (startRoom >= 0) CL_RM[startRoom].d.forEach(([c, r]) => push(r * CL_W + c, 1, -1));
    else { dist.set(from, 0); prev.set(from, -1); q.push(from); }
    const pathTo = c => { const p = []; for (let x = c; x !== -1; x = prev.get(x)) p.push(x); return p.reverse(); };
    for (let h = 0; h < q.length; h++) {
      const c = q[h], d = dist.get(c);
      if (d > roll) continue;
      if (d >= 1 && c !== from) res.set(c, pathTo(c));
      const dr = CL_DOOR.get(c);
      if (dr !== undefined && dr !== startRoom && d + 1 <= roll && !res.has(1000 + dr)) res.set(1000 + dr, pathTo(c).concat(1000 + dr));
      if (d >= roll) continue;
      for (const nb of CL_NB[c]) push(nb, d + 1, c);
    }
    return res;
  }

  function clNew(spec) {
    const seats = spec.slice().sort((a, b) => a.ch - b.ch).map(s => ({ ch: s.ch, bot: !!s.bot, lvl: s.lvl || 'normal', name: s.name || CL_SUS[s.ch].n, uid: s.uid == null ? null : s.uid, alive: true, hand: [] }));
    const n = seats.length;
    const sus = shuffle([0, 1, 2, 3, 4, 5]), wep = shuffle([6, 7, 8, 9, 10, 11]), rm = shuffle([12, 13, 14, 15, 16, 17, 18, 19, 20]);
    const env = [sus[0], wep[0], rm[0]];
    shuffle([...sus.slice(1), ...wep.slice(1), ...rm.slice(1)]).forEach((c, i) => seats[i % n].hand.push(c));
    seats.forEach(s => s.hand.sort((a, b) => a - b));
    return {
      n, seats, env, pawn: CL_SUS.map(s => s.st[1] * CL_W + s.st[0]), weap: shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 6),
      turn: 0, ph: 'start', roll: 0, dice: [0, 0], pulled: Array(n).fill(false), canSug: false, did: false, pend: null, evs: [], fx: [], winner: -1, over: false, why: '', ver: 0, turns: 0
    };
  }

  const clNext = (G, from) => { for (let i = 1; i <= G.n; i++) { const s = (from + i) % G.n; if (G.seats[s].alive) return s; } return from; };

  function clView(G, p) {
    return {
      n: G.n, me: p, seats: G.seats.map(s => ({ ch: s.ch, bot: s.bot, alive: s.alive, hs: s.hand.length, name: s.name, uid: s.uid })),
      hand: G.seats[p].hand.slice(), pawn: G.pawn.slice(), weap: G.weap.slice(), turn: G.turn, ph: G.ph, roll: G.roll, dice: G.dice.slice(),
      pulled: G.pulled.slice(), canSug: G.canSug, did: G.did, over: G.over, winner: G.winner, why: G.why, env: G.over ? G.env.slice() : null, ver: G.ver, turns: G.turns,
      pend: G.pend && G.pend.q === p ? { by: G.pend.by, s: G.pend.s, w: G.pend.w, r: G.pend.r, q: G.pend.q, m: G.pend.m.slice() } : G.pend ? { by: G.pend.by, s: G.pend.s, w: G.pend.w, r: G.pend.r, q: G.pend.q } : null,
      evs: G.evs.map(e => e.k === 'sug' && e.by !== p ? { ...e, card: undefined } : e)
    };
  }

  function clRoomOf(G, seat) { const p = G.pawn[G.seats[seat].ch]; return p >= 1000 ? p - 1000 : -1; }

  function clResolveShow(G) {
    const pd = G.pend, cs = [pd.s, pd.w, pd.r];
    while (pd.i < pd.order.length) {
      const q = pd.order[pd.i], m = G.seats[q].hand.filter(c => cs.includes(c));
      if (!m.length) { pd.skip.push(q); pd.i++; continue; }
      if (m.length === 1) return clFinishShow(G, q, m[0]);
      pd.q = q; pd.m = m; G.ph = 'show';
      return false;
    }
    return clFinishShow(G, -1, -1);
  }
  function clFinishShow(G, q, card) {
    const pd = G.pend;
    G.evs.push({ k: 'sug', by: pd.by, s: pd.s, w: pd.w, r: pd.r, skip: pd.skip.slice(), showed: q, card: q >= 0 ? card : undefined });
    G.pend = null; G.ph = 'post'; G.canSug = false; G.did = true; G.ver++;
    return { done: true, q, card };
  }

  function clAct(G, seat, a) {
    if (G.over) return false;
    const me = G.seats[seat];
    if (a.t === 'show') {
      if (G.ph !== 'show' || !G.pend || G.pend.q !== seat || !G.pend.m.includes(a.c)) return false;
      clFinishShow(G, seat, a.c); G.ver++; return true;
    }
    if (seat !== G.turn || G.ph === 'show') return false;
    if (a.t === 'roll') {
      if (G.ph !== 'start') return false;
      const d1 = 1 + rnd(6), d2 = 1 + rnd(6);
      G.dice = [d1, d2]; G.roll = d1 + d2; G.pulled[seat] = false;
      G.evs.push({ k: 'roll', by: seat, a: d1, b: d2 });
      G.fx.push({ k: 'dice', a: d1, b: d2 });
      const V = { seats: G.seats, pawn: G.pawn, roll: G.roll };
      if (clReach(V, seat).size) G.ph = 'move'; else { G.ph = 'post'; G.canSug = false; G.evs.push({ k: 'stuck', by: seat }); }
      G.ver++; return true;
    }
    if (a.t === 'pass') {
      const ri = clRoomOf(G, seat);
      if (G.ph !== 'start' || ri < 0 || CL_RM[ri].pass < 0) return false;
      const to = CL_RM[ri].pass;
      G.pawn[me.ch] = 1000 + to; G.pulled[seat] = false;
      G.fx.push({ k: 'mv', ch: me.ch, path: [1000 + ri, 1000 + to], pass: true });
      G.evs.push({ k: 'pass', by: seat, to });
      G.ph = 'post'; G.canSug = true; G.ver++; return true;
    }
    if (a.t === 'stay') {
      const ri = clRoomOf(G, seat);
      if (G.ph !== 'start' || ri < 0 || !G.pulled[seat]) return false;
      G.pulled[seat] = false; G.ph = 'post'; G.canSug = true; G.ver++; return true;
    }
    if (a.t === 'move') {
      if (G.ph !== 'move') return false;
      const res = clReach({ seats: G.seats, pawn: G.pawn, roll: G.roll }, seat), path = res.get(a.to);
      if (!path) return false;
      G.pawn[me.ch] = a.to;
      G.fx.push({ k: 'mv', ch: me.ch, path });
      G.evs.push({ k: 'move', by: seat, to: a.to });
      G.ph = 'post'; G.canSug = a.to >= 1000; G.ver++; return true;
    }
    if (a.t === 'sug') {
      const ri = clRoomOf(G, seat);
      if (G.ph !== 'post' || !G.canSug || G.did || ri < 0) return false;
      if (!(a.s >= 0 && a.s < 6 && a.w >= 6 && a.w < 12)) return false;
      const sc = a.s;
      const old = G.pawn[sc];
      if (old !== 1000 + ri) {
        G.pawn[sc] = 1000 + ri;
        G.fx.push({ k: 'mv', ch: sc, path: [old, 1000 + ri], pull: true });
        const sSeat = G.seats.findIndex(s => s.ch === sc);
        if (sSeat >= 0 && sSeat !== seat) G.pulled[sSeat] = true;
      }
      const wi = a.w - 6;
      G.fx.push({ k: 'wp', w: wi, from: G.weap[wi], to: ri });
      G.weap[wi] = ri;
      const order = []; for (let i = 1; i < G.n; i++) order.push((seat + i) % G.n);
      G.pend = { by: seat, s: sc, w: a.w, r: 12 + ri, order, i: 0, skip: [], q: -1, m: [] };
      G.fx.push({ k: 'sug', by: seat, s: sc, w: a.w, r: 12 + ri });
      G.ph = 'show';
      clResolveShow(G);
      G.ver++;
      return true;
    }
    if (a.t === 'acc') {
      if (!(a.s >= 0 && a.s < 6 && a.w >= 6 && a.w < 12 && a.r >= 12 && a.r < 21)) return false;
      const ok = a.s === G.env[0] && a.w === G.env[1] && a.r === G.env[2];
      G.evs.push({ k: 'acc', by: seat, s: a.s, w: a.w, r: a.r, ok });
      G.fx.push({ k: 'acc', by: seat, ok });
      if (ok) { G.over = true; G.winner = seat; G.why = 'solved'; G.ph = 'over'; }
      else {
        me.alive = false;
        G.evs.push({ k: 'out', by: seat });
        if (G.seats.filter(s => s.alive).length <= 1) {
          const w = G.seats.findIndex(s => s.alive);
          G.over = true; G.winner = w; G.why = 'last'; G.ph = 'over';
        } else clTurnEnd(G);
      }
      G.ver++; return true;
    }
    if (a.t === 'end') {
      if (G.ph !== 'post') return false;
      clTurnEnd(G); G.ver++; return true;
    }
    return false;
  }
  function clTurnEnd(G) {
    G.turn = clNext(G, G.turn); G.ph = 'start'; G.roll = 0; G.canSug = false; G.did = false; G.turns++;
  }

  function clKnow(V) {
    const n = V.n, me = V.me;
    const has = Array.from({ length: n }, () => new Int8Array(21).fill(-1)), env = new Int8Array(21).fill(-1), cl = [];
    const hs = V.seats.map(s => s.hs);
    for (let c = 0; c < 21; c++) has[me][c] = 0;
    V.hand.forEach(c => { for (let p = 0; p < n; p++) has[p][c] = p === me ? 1 : 0; env[c] = 0; });
    V.evs.forEach(e => {
      if (e.k !== 'sug') return;
      const cs = [e.s, e.w, e.r];
      e.skip.forEach(q => cs.forEach(c => { if (has[q][c] === -1) has[q][c] = 0; }));
      if (e.showed >= 0) {
        if (e.card !== undefined) { for (let p = 0; p < n; p++) has[p][e.card] = p === e.showed ? 1 : 0; }
        else if (e.showed !== me) cl.push({ p: e.showed, cs });
      }
    });
    const K = { n, me, has, env, cl, hs };
    clProp(K);
    return K;
  }
  function clProp(K) {
    const { n, has, env, hs } = K;
    let ch = true, guard = 0;
    const set = (p, c, v) => { if (has[p][c] !== v) { has[p][c] = v; ch = true; } };
    while (ch && guard++ < 60) {
      ch = false;
      for (let c = 0; c < 21; c++) {
        let holder = -1, none = 0;
        for (let p = 0; p < n; p++) { if (has[p][c] === 1) holder = p; else if (has[p][c] === 0) none++; }
        if (holder >= 0) { for (let p = 0; p < n; p++) if (p !== holder) set(p, c, 0); if (env[c] !== 0) { env[c] = 0; ch = true; } }
        else if (none === n && env[c] !== 1) { env[c] = 1; ch = true; }
      }
      for (let p = 0; p < n; p++) {
        let one = 0, unk = 0;
        for (let c = 0; c < 21; c++) { if (has[p][c] === 1) one++; else if (has[p][c] === -1) unk++; }
        if (one >= hs[p] && unk) { for (let c = 0; c < 21; c++) if (has[p][c] === -1) set(p, c, 0); }
        else if (one + unk === hs[p] && unk) { for (let c = 0; c < 21; c++) if (has[p][c] === -1) set(p, c, 1); }
      }
      K.cl = K.cl.map(x => {
        if (x.cs.some(c => has[x.p][c] === 1)) return null;
        const r = x.cs.filter(c => has[x.p][c] !== 0);
        if (r.length === 1) { set(x.p, r[0], 1); return null; }
        return r.length ? { p: x.p, cs: r } : null;
      }).filter(Boolean);
      for (let k = 0; k < 3; k++) {
        let known = -1, open = [];
        for (let c = CL_CAT_LO[k]; c < CL_CAT_HI[k]; c++) { if (env[c] === 1) known = c; if (env[c] !== 0) open.push(c); }
        if (known < 0 && open.length === 1) { env[open[0]] = 1; ch = true; known = open[0]; }
        if (known >= 0) for (let c = CL_CAT_LO[k]; c < CL_CAT_HI[k]; c++) if (c !== known && env[c] !== 0) { env[c] = 0; ch = true; }
      }
    }
  }
  const clSolved = K => { const s = []; for (let k = 0; k < 3; k++) { let f = -1; for (let c = CL_CAT_LO[k]; c < CL_CAT_HI[k]; c++) if (K.env[c] === 1) f = c; if (f < 0) return null; s.push(f); } return s; };

  function clSample(K, N) {
    const { n, has, env, cl, hs } = K;
    const known = new Int8Array(21).fill(-1), cap0 = hs.slice();
    for (let c = 0; c < 21; c++) { for (let p = 0; p < n; p++) if (has[p][c] === 1) { known[c] = p; cap0[p]--; } if (env[c] === 1) known[c] = -2; }
    const catHas = [0, 1, 2].map(k => { for (let c = CL_CAT_LO[k]; c < CL_CAT_HI[k]; c++) if (known[c] === -2) return true; return false; });
    const pe = new Float64Array(21), tri = new Map();
    const hold = new Int8Array(21), cp = new Int16Array(n);
    let ok = 0, tries = 0;
    while (ok < N && tries < N * 8) {
      tries++;
      hold.set(known); for (let p = 0; p < n; p++) cp[p] = cap0[p];
      let fail = false;
      const ord = shuffle(cl.map((x, i) => i));
      for (const i of ord) {
        const { p, cs } = cl[i];
        if (cs.some(c => hold[c] === p)) continue;
        const cand = cs.filter(c => hold[c] === -1 && has[p][c] !== 0);
        if (!cand.length || cp[p] <= 0) { fail = true; break; }
        const c = pick(cand); hold[c] = p; cp[p]--;
      }
      if (fail) continue;
      for (let k = 0; k < 3 && !fail; k++) {
        if (catHas[k]) continue;
        const cand = [];
        for (let c = CL_CAT_LO[k]; c < CL_CAT_HI[k]; c++) if (hold[c] === -1 && env[c] !== 0) cand.push(c);
        if (!cand.length) fail = true; else hold[pick(cand)] = -2;
      }
      if (fail) continue;
      const rest = []; for (let c = 0; c < 21; c++) if (hold[c] === -1) rest.push(c);
      shuffle(rest);
      for (const c of rest) {
        let tot = 0; for (let p = 0; p < n; p++) if (cp[p] > 0 && has[p][c] !== 0) tot += cp[p];
        if (!tot) { fail = true; break; }
        let r = Math.random() * tot, sel = -1;
        for (let p = 0; p < n; p++) if (cp[p] > 0 && has[p][c] !== 0) { r -= cp[p]; if (r <= 0) { sel = p; break; } }
        if (sel < 0) for (let p = 0; p < n; p++) if (cp[p] > 0 && has[p][c] !== 0) sel = p;
        hold[c] = sel; cp[sel]--;
      }
      if (fail) continue;
      ok++;
      const t = [];
      for (let c = 0; c < 21; c++) if (hold[c] === -2) { pe[c]++; t.push(c); }
      const key = t.join(','); tri.set(key, (tri.get(key) || 0) + 1);
    }
    if (!ok) {
      for (let c = 0; c < 21; c++) pe[c] = env[c] === 1 ? 1 : env[c] === 0 ? 0 : 1 / 6;
      return { ok: 0, pe, top: null, topP: 0 };
    }
    for (let c = 0; c < 21; c++) pe[c] /= ok;
    let best = null, bn = 0;
    tri.forEach((v, k) => { if (v > bn) { bn = v; best = k; } });
    return { ok, pe, top: best.split(',').map(Number), topP: bn / ok };
  }

  const CL_LVL = {
    easy: { N: 50, thr: .995, rnd: .5, bluff: 0, mv: .4 },
    normal: { N: 110, thr: .88, rnd: .12, bluff: .08, mv: .08 },
    hard: { N: 220, thr: .8, rnd: 0, bluff: .12, mv: 0 }
  };

  function clBot(V, level, mem) {
    const L = CL_LVL[level] || CL_LVL.normal, me = V.me, K = clKnow(V);
    const mine = new Set(V.hand);
    const pos = V.pawn[V.seats[me].ch], ri = pos >= 1000 ? pos - 1000 : -1;
    const P = () => clSample(K, L.N);
    const resolved = c => { for (let p = 0; p < K.n; p++) if (K.has[p][c] === 1) return true; return false; };
    const roomVal = (r, pe) => { const c = 12 + r; if (K.env[c] === 1) return .12; if (!resolved(c)) return .55 + pe[c]; return .32; };
    const accuse = pr => {
      const s = clSolved(K);
      if (s) return { t: 'acc', s: s[0], w: s[1], r: s[2] };
      if (pr.top && pr.topP >= L.thr) return { t: 'acc', s: pr.top[0], w: pr.top[1], r: pr.top[2] };
      return null;
    };
    if (V.ph === 'show') {
      const seen = (mem.shown && mem.shown[V.pend.by]) || new Set();
      const m = V.pend.m, pre = m.filter(c => seen.has(c));
      const c = pre.length ? pick(pre) : pick(m);
      mem.shown = mem.shown || {}; (mem.shown[V.pend.by] = mem.shown[V.pend.by] || new Set()).add(c);
      return { t: 'show', c };
    }
    if (V.ph === 'start') {
      const pr = P(), a = accuse(pr);
      if (a) return a;
      if (ri >= 0 && CL_RM[ri].pass >= 0) {
        const to = CL_RM[ri].pass;
        if (roomVal(to, pr.pe) > roomVal(ri, pr.pe) + .25 && !(V.pulled[me] && roomVal(ri, pr.pe) > .5)) return { t: 'pass' };
      }
      if (ri >= 0 && V.pulled[me] && roomVal(ri, pr.pe) >= .45) return { t: 'stay' };
      return { t: 'roll' };
    }
    if (V.ph === 'move') {
      const pr = P(), res = clReach(V, me), D = clDist();
      let best = null, bs = -1e9;
      res.forEach((path, to) => {
        let s;
        if (to >= 1000) s = 100 * roomVal(to - 1000, pr.pe) + 5 - path.length * .2 + Math.random() * 3;
        else {
          let m = 1e9;
          for (let r = 0; r < 9; r++) { const v = D[r][to] - 7 * roomVal(r, pr.pe); if (v < m) m = v; }
          s = -m - 20 + Math.random() * 2;
        }
        if (s > bs) { bs = s; best = to; }
      });
      if (Math.random() < L.mv) best = pick([...res.keys()]);
      return { t: 'move', to: best };
    }
    if (V.ph === 'post') {
      if (V.canSug && !V.did && ri >= 0) {
        const pr = P();
        const sc = (c, rng) => { if (mine.has(c)) return -1; if (resolved(c)) return .01 + Math.random() * .01; const p = pr.pe[c]; return p * (1 - p) + .04 + Math.random() * (rng ? .5 : .02); };
        const choose = (lo, hi) => {
          let b = lo, bs = -9;
          for (let c = lo; c < hi; c++) { const s = sc(c, Math.random() < L.rnd); if (s > bs) { bs = s; b = c; } }
          if (bs < 0 || Math.random() < L.bluff) { const own = V.hand.filter(c => c >= lo && c < hi); if (own.length && (bs < .02 || Math.random() < L.bluff)) b = pick(own); }
          return b;
        };
        return { t: 'sug', s: choose(0, 6), w: choose(6, 12) };
      }
      const pr = P(), a = accuse(pr);
      if (a) return a;
      return { t: 'end' };
    }
    return null;
  }

  const CL_ICO = [
    c => `<ellipse cx="20" cy="36" rx="12" ry="3" fill="rgba(0,0,0,.18)"/><path d="M8 35c0-10 5-14 12-14s12 4 12 14z" fill="${c.c}" stroke="${c.d}" stroke-width="1.6"/><circle cx="20" cy="13" r="8" fill="${c.c}" stroke="${c.d}" stroke-width="1.6"/><ellipse cx="17" cy="10" rx="3" ry="2" fill="#fff" opacity=".5"/><text x="20" y="33" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="10" fill="${c.c === '#f3f1ea' || c.c === '#e8b820' ? c.d : '#fff'}">${c.s[0]}</text>`
  ];
  const CL_WICO = [
    '<ellipse cx="20" cy="34" rx="9" ry="3" fill="#b98a2e"/><rect x="17.5" y="14" width="5" height="19" rx="1.5" fill="#e6c25a"/><rect x="15" y="12" width="10" height="3" rx="1.5" fill="#c9a03c"/><path d="M20 2c4 4 4 7 0 9c-4-2-4-5 0-9z" fill="#ff9a2a"/><path d="M20 5c2 2 2 4 0 5c-2-1-2-3 0-5z" fill="#ffe27a"/>',
    '<path d="M20 2l4 20h-8z" fill="#cfd5de" stroke="#7d8796" stroke-width="1.2"/><path d="M20 3v19" stroke="#fff" stroke-width="1" opacity=".7"/><rect x="11" y="22" width="18" height="4" rx="2" fill="#8a5a2a"/><rect x="17.5" y="26" width="5" height="9" rx="2" fill="#5c3a1c"/><circle cx="20" cy="37" r="2.4" fill="#c9a03c"/>',
    '<g transform="rotate(-35 20 20)"><rect x="4" y="15" width="32" height="10" rx="3" fill="#8e98a6" stroke="#566070" stroke-width="1.2"/><rect x="4" y="15" width="32" height="3.5" rx="2" fill="#c6ced9" opacity=".7"/><rect x="2" y="13.5" width="5" height="13" rx="2" fill="#6b7686"/><rect x="33" y="13.5" width="5" height="13" rx="2" fill="#6b7686"/></g>',
    '<rect x="4" y="12" width="26" height="6" rx="2" fill="#5b6270"/><circle cx="25" cy="16" r="6" fill="#7a8394" stroke="#3b414d" stroke-width="1.2"/><circle cx="25" cy="16" r="2" fill="#3b414d"/><path d="M26 20l8 14-6 2-6-12z" fill="#7a4a24" stroke="#4a2a12" stroke-width="1"/><path d="M12 18v5h5" fill="none" stroke="#3b414d" stroke-width="1.5"/>',
    '<path d="M8 28c-4-8 4-20 14-18s12 12 4 18-18 6-18 0 8-14 16-12" fill="none" stroke="#a97c3c" stroke-width="4" stroke-linecap="round"/><path d="M8 28c-4-8 4-20 14-18s12 12 4 18-18 6-18 0 8-14 16-12" fill="none" stroke="#e0bd7c" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 4"/>',
    '<g transform="rotate(40 20 20)"><rect x="17" y="12" width="6" height="26" rx="3" fill="#8a94a4" stroke="#566070"/><path d="M12 3h6v7h4V3h6v10a6 6 0 0 1-4 5.6H16A6 6 0 0 1 12 13z" fill="#aab3c0" stroke="#566070" stroke-width="1.2"/></g>'
  ];
  const clBooks = () => { let s = ''; const cols = ['#c0392b', '#2e86c1', '#27ae60', '#d4ac0d', '#8e44ad', '#e67e22']; for (let r = 0; r < 3; r++) { let x = 6; for (let i = 0; i < 6; i++) { const w = 3 + (i * 7 + r * 3) % 3; s += `<rect x="${x}" y="${7 + r * 10}" width="${w}" height="8" fill="${cols[(i + r * 2) % 6]}"/>`; x += w + 1; } } return s; };
  const CL_RICO = [
    '<path d="M4 10q8-3 16 2q8-5 16-2v22q-8-3-16 2q-8-5-16-2z" fill="#f3e6c4" stroke="#6d4228" stroke-width="1.6"/><path d="M20 12v22" stroke="#6d4228" stroke-width="1.6"/><path d="M8 16q5-1 9 1M8 21q5-1 9 1M23 17q5-2 9-1M23 22q5-2 9-1" stroke="#9c7a56" stroke-width="1.2" fill="none"/>',
    '<path d="M8 36V16a12 12 0 0 1 24 0v20z" fill="#8a5a2c" stroke="#4a2c10" stroke-width="1.6"/><path d="M13 36V17a7 7 0 0 1 14 0v19z" fill="#a8723a"/><circle cx="24" cy="26" r="1.6" fill="#f2d377"/>',
    '<rect x="6" y="14" width="28" height="12" rx="4" fill="#b04a42" stroke="#6b1f1a" stroke-width="1.5"/><rect x="3" y="18" width="7" height="14" rx="3" fill="#c25a50" stroke="#6b1f1a" stroke-width="1.5"/><rect x="30" y="18" width="7" height="14" rx="3" fill="#c25a50" stroke="#6b1f1a" stroke-width="1.5"/><rect x="8" y="24" width="24" height="9" rx="3" fill="#cf6a5f" stroke="#6b1f1a" stroke-width="1.5"/>',
    '<rect x="4" y="4" width="32" height="32" rx="2" fill="#6f4b2a" stroke="#3d2711" stroke-width="1.5"/><path d="M4 16h32M4 26h32" stroke="#3d2711" stroke-width="1.5"/>' + clBooks(),
    '<circle cx="20" cy="20" r="11" fill="#fff" stroke="#9aa3b5" stroke-width="1.6"/><circle cx="20" cy="20" r="7" fill="none" stroke="#c9cfdc" stroke-width="1.2"/><path d="M4 8v26M2 8v7M6 8v7" stroke="#8d96a8" stroke-width="1.6" fill="none"/><path d="M36 8c3 4 3 14 0 16v10" stroke="#8d96a8" stroke-width="2" fill="none"/>',
    '<circle cx="20" cy="21" r="14" fill="#222a36"/><circle cx="20" cy="21" r="7.5" fill="#fff"/><text x="20" y="25" text-anchor="middle" font-size="11" font-weight="900" fill="#222a36" font-family="Arial">8</text><ellipse cx="14" cy="12" rx="4" ry="2.5" fill="#fff" opacity=".35"/>',
    '<path d="M12 38h16l-2-10H14z" fill="#b8653a" stroke="#6c3a1c" stroke-width="1.4"/><path d="M20 28V10" stroke="#2f7a3f" stroke-width="2.4"/><path d="M20 22c-8 0-12-6-12-12c8 0 12 4 12 12zM20 18c8 0 12-6 12-12c-8 0-12 4-12 12z" fill="#4fb26a" stroke="#2a7a40" stroke-width="1.3"/>',
    '<path d="M15 30V9l16-3v21" fill="none" stroke="#5a2d73" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="11.5" cy="31" rx="5.5" ry="4" fill="#7b3fa3" stroke="#5a2d73" stroke-width="1.4"/><ellipse cx="27.5" cy="28" rx="5.5" ry="4" fill="#7b3fa3" stroke="#5a2d73" stroke-width="1.4"/>',
    '<rect x="8" y="16" width="24" height="16" rx="3" fill="#8f99aa" stroke="#4a5262" stroke-width="1.5"/><rect x="6" y="12" width="28" height="5" rx="2.5" fill="#aab3c3" stroke="#4a5262" stroke-width="1.5"/><path d="M8 22h-5M32 22h5" stroke="#4a5262" stroke-width="3" stroke-linecap="round"/><path d="M15 8q2-3 0-6M21 8q2-3 0-6M27 8q2-3 0-6" stroke="#cbd2de" stroke-width="1.6" fill="none"/>'
  ];
  function clIconSvg(c, sz) {
    const body = c < 6 ? CL_ICO[0](CL_SUS[c]) : c < 12 ? CL_WICO[c - 6] : CL_RICO[c - 12];
    return `<svg viewBox="0 0 40 40" width="${sz || 40}" height="${sz || 40}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  }
  const CL_IMG = {};
  function clImg(c) {
    if (CL_IMG[c]) return CL_IMG[c];
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clIconSvg(c, 80));
    return (CL_IMG[c] = im);
  }
  const clCardHtml = (c, cls, extra) => {
    const col = c < 6 ? CL_SUS[c].c : c < 12 ? '#8e98a6' : CL_RM[c - 12].col;
    return `<span class="cl-cd ${cls || ''}" style="--cc:${col}">${clIconSvg(c, 34)}<b>${esc(CL_CARDS[c])}</b>${extra || ''}</span>`;
  };

  function clPaintBoard(CELL, PAD) {
    const W = CL_W * CELL + PAD * 2, H = CL_H * CELL + PAD * 2;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    let g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#6e4122'); g.addColorStop(.5, '#8b5a2c'); g.addColorStop(1, '#4b2a12');
    x.fillStyle = g; rr(x, 0, 0, W, H, 16); x.fill();
    x.save(); rr(x, 0, 0, W, H, 16); x.clip();
    for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${Math.random() < .5 ? '30,12,0' : '255,220,170'},${.04 + Math.random() * .06})`; x.lineWidth = 1 + Math.random() * 2; const y = Math.random() * H; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(W * .3, y + (Math.random() - .5) * 14, W * .7, y + (Math.random() - .5) * 14, W, y); x.stroke(); }
    x.restore();
    x.strokeStyle = '#d4a94a'; x.lineWidth = 2; rr(x, PAD - 6, PAD - 6, W - PAD * 2 + 12, H - PAD * 2 + 12, 6); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 3; rr(x, PAD - 9, PAD - 9, W - PAD * 2 + 18, H - PAD * 2 + 18, 8); x.stroke();
    x.fillStyle = '#2b3a2e'; x.fillRect(PAD, PAD, CL_W * CELL, CL_H * CELL);
    const px = c => PAD + c * CELL, py = r => PAD + r * CELL;
    for (let r = 0; r < CL_H; r++) for (let c = 0; c < CL_W; c++) {
      if (CL_KIND[r * CL_W + c] !== -1) continue;
      x.fillStyle = (r + c) & 1 ? '#efe1b8' : '#e7d6a6';
      x.fillRect(px(c), py(r), CELL, CELL);
      x.strokeStyle = 'rgba(110,88,40,.55)'; x.lineWidth = 1; x.strokeRect(px(c) + .5, py(r) + .5, CELL - 1, CELL - 1);
    }
    CL_SUS.forEach(s => {
      const c = s.st[0], r = s.st[1];
      x.fillStyle = s.c; x.fillRect(px(c) + 1, py(r) + 1, CELL - 2, CELL - 2);
      x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px(c) + 1, py(r) + CELL - 6, CELL - 2, 5);
      x.strokeStyle = s.d; x.lineWidth = 2; x.strokeRect(px(c) + 1.5, py(r) + 1.5, CELL - 3, CELL - 3);
    });
    CL_RM.forEach((m, i) => {
      const x0 = px(m.r[0]), y0 = py(m.r[1]), w = (m.r[2] - m.r[0] + 1) * CELL, h = (m.r[3] - m.r[1] + 1) * CELL;
      g = x.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, m.col); g.addColorStop(1, m.col2);
      x.fillStyle = g; x.fillRect(x0, y0, w, h);
      x.save(); x.beginPath(); x.rect(x0, y0, w, h); x.clip();
      if (i === 0 || i === 3 || i === 4) {
        for (let yy = y0; yy < y0 + h; yy += 9) { x.fillStyle = (((yy - y0) / 9) | 0) & 1 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.06)'; x.fillRect(x0, yy, w, 9); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(x0, yy, w, 1); }
        for (let yy = y0; yy < y0 + h; yy += 9) { const off = ((((yy - y0) / 9) | 0) * 37) % 60; for (let xx = x0 + off; xx < x0 + w; xx += 60) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(xx, yy, 1, 9); } }
      } else if (i === 1 || i === 7 || i === 8 || i === 6) {
        const s = i === 7 ? 16 : 13;
        for (let yy = 0; yy * s < h; yy++) for (let xx = 0; xx * s < w; xx++) { if ((xx + yy) & 1) { x.fillStyle = i === 1 ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.14)'; x.fillRect(x0 + xx * s, y0 + yy * s, s, s); } else { x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(x0 + xx * s, y0 + yy * s, s, s); } }
      } else {
        x.strokeStyle = 'rgba(255,225,150,.55)'; x.lineWidth = 2; x.setLineDash([6, 4]); x.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12); x.setLineDash([]);
        for (let yy = y0 + 10; yy < y0 + h - 10; yy += 12) for (let xx = x0 + 10 + (((yy - y0) / 12 | 0) & 1) * 6; xx < x0 + w - 10; xx += 12) { x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.arc(xx, yy, 1.6, 0, TAU); x.fill(); }
      }
      g = x.createLinearGradient(x0, y0, x0, y0 + 14); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(x0, y0, w, 14);
      g = x.createLinearGradient(x0, y0, x0 + 12, y0); g.addColorStop(0, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g; x.fillRect(x0, y0, 12, h);
      x.restore();
      x.strokeStyle = '#2d1a0a'; x.lineWidth = 4; x.strokeRect(x0, y0, w, h);
      x.strokeStyle = 'rgba(255,230,170,.5)'; x.lineWidth = 1; x.strokeRect(x0 + 2.5, y0 + 2.5, w - 5, h - 5);
      x.save();
      x.font = `900 ${Math.round(CELL * .46)}px Georgia,"Times New Roman",serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 4; x.shadowOffsetY = 1;
      x.fillStyle = '#fff4d4';
      const name = m.n.toUpperCase();
      if (x.letterSpacing !== undefined) x.letterSpacing = '1px';
      x.fillText(name, x0 + w / 2, y0 + CELL * .55);
      x.restore();
    });
    CL_RM.forEach((m, i) => {
      m.d.forEach(([c, r]) => {
        const id = r * CL_W + c;
        let dx = 0, dy = 0;
        [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([a, b]) => { const xx = c + a, yy = r + b; if (xx >= 0 && yy >= 0 && xx < CL_W && yy < CL_H && CL_KIND[yy * CL_W + xx] === i) { dx = a; dy = b; } });
        x.fillStyle = 'rgba(214,160,40,.55)'; x.fillRect(px(c) + 1, py(r) + 1, CELL - 2, CELL - 2);
        const cx = px(c) + CELL / 2, cy = py(r) + CELL / 2;
        x.fillStyle = '#6d3c14';
        x.beginPath(); x.moveTo(cx + dx * CELL * .28 - dy * CELL * .2, cy + dy * CELL * .28 + dx * CELL * .2); x.lineTo(cx + dx * CELL * .28 + dy * CELL * .2, cy + dy * CELL * .28 - dx * CELL * .2); x.lineTo(cx + dx * CELL * .02, cy + dy * CELL * .02); x.closePath(); x.fill();
        const ex = cx + dx * CELL / 2, ey = cy + dy * CELL / 2;
        x.save(); x.translate(ex, ey); if (dx) x.rotate(Math.PI / 2);
        x.fillStyle = '#f2dc9a'; x.strokeStyle = '#4a2a0c'; x.lineWidth = 2;
        rr(x, -CELL * .38, -3.5, CELL * .76, 7, 2); x.fill(); x.stroke();
        x.fillStyle = '#c9972e'; x.beginPath(); x.arc(CELL * .24, 0, 1.8, 0, TAU); x.fill();
        x.restore();
      });
      if (m.pass >= 0) {
        const x0 = px(m.r[0]), y0 = py(m.r[1]), w = (m.r[2] - m.r[0] + 1) * CELL, h = (m.r[3] - m.r[1] + 1) * CELL;
        const left = m.r[0] === 0, top = m.r[1] === 0;
        const cx = left ? x0 + 15 : x0 + w - 15, cy = top ? y0 + 15 : y0 + h - 15;
        x.save(); x.translate(cx, cy);
        x.fillStyle = '#1b1208'; x.strokeStyle = '#f2d377'; x.lineWidth = 1.5;
        x.beginPath(); x.arc(0, 0, 10.5, 0, TAU); x.fill(); x.stroke();
        const t = CL_RM[m.pass], ang = Math.atan2((t.r[1] + t.r[3]) / 2 - (m.r[1] + m.r[3]) / 2, (t.r[0] + t.r[2]) / 2 - (m.r[0] + m.r[2]) / 2);
        x.rotate(ang); x.strokeStyle = '#f2d377'; x.fillStyle = '#f2d377'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(-6, 0); x.lineTo(5, 0); x.stroke();
        x.beginPath(); x.moveTo(8, 0); x.lineTo(2, -4.5); x.lineTo(2, 4.5); x.closePath(); x.fill();
        x.restore();
      }
    });
    const cx0 = px(CL_CELLAR[0]), cy0 = py(CL_CELLAR[1]), cw = (CL_CELLAR[2] - CL_CELLAR[0] + 1) * CELL, ch = (CL_CELLAR[3] - CL_CELLAR[1] + 1) * CELL;
    g = x.createRadialGradient(cx0 + cw / 2, cy0 + ch / 2, 10, cx0 + cw / 2, cy0 + ch / 2, cw * .75);
    g.addColorStop(0, '#34425a'); g.addColorStop(1, '#141a28');
    x.fillStyle = g; x.fillRect(cx0, cy0, cw, ch);
    x.strokeStyle = '#d4a94a'; x.lineWidth = 3; x.strokeRect(cx0 + 4, cy0 + 4, cw - 8, ch - 8);
    x.strokeStyle = 'rgba(212,169,74,.4)'; x.lineWidth = 1; x.strokeRect(cx0 + 9, cy0 + 9, cw - 18, ch - 18);
    x.strokeStyle = '#05070c'; x.lineWidth = 4; x.strokeRect(cx0, cy0, cw, ch);
    x.save(); x.translate(cx0 + cw / 2, cy0 + ch / 2 + CELL * 1.5);
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 8; x.shadowOffsetY = 3;
    x.fillStyle = '#f4ecd2'; rr(x, -CELL * 1.15, -CELL * .72, CELL * 2.3, CELL * 1.44, 4); x.fill();
    x.shadowColor = 'transparent';
    x.strokeStyle = '#b09a68'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-CELL * 1.15, -CELL * .72); x.lineTo(0, CELL * .1); x.lineTo(CELL * 1.15, -CELL * .72); x.stroke();
    x.beginPath(); x.moveTo(-CELL * 1.15, CELL * .72); x.lineTo(-CELL * .35, 0); x.moveTo(CELL * 1.15, CELL * .72); x.lineTo(CELL * .35, 0); x.stroke();
    x.fillStyle = '#b3282a'; x.beginPath(); x.arc(0, CELL * .1, CELL * .26, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(-CELL * .08, CELL * .02, CELL * .08, 0, TAU); x.fill();
    x.restore();
    x.save(); x.font = `900 ${Math.round(CELL * .5)}px Georgia,serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#e9cf88'; x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 4;
    if (x.letterSpacing !== undefined) x.letterSpacing = '3px';
    x.fillText('CASE FILE', cx0 + cw / 2, cy0 + CELL * 1.2); x.restore();
    return cv;
  }

  function clPawn(c, cx, cy, R, ch, lift) {
    const s = CL_SUS[ch];
    c.save();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(cx, cy + R * .95, R * .85, R * .3, 0, 0, TAU); c.fill();
    cy -= lift || 0;
    let g = c.createLinearGradient(cx - R, cy, cx + R, cy);
    g.addColorStop(0, s.c); g.addColorStop(.45, s.c); g.addColorStop(1, s.d);
    c.fillStyle = g; c.strokeStyle = s.d; c.lineWidth = Math.max(1.5, R * .14);
    c.beginPath(); c.moveTo(cx - R * .8, cy + R * .95); c.quadraticCurveTo(cx - R * .75, cy + R * .1, cx - R * .22, cy - R * .12); c.lineTo(cx + R * .22, cy - R * .12); c.quadraticCurveTo(cx + R * .75, cy + R * .1, cx + R * .8, cy + R * .95); c.closePath(); c.fill(); c.stroke();
    g = c.createRadialGradient(cx - R * .15, cy - R * .6, R * .05, cx, cy - R * .5, R * .5);
    g.addColorStop(0, '#fff'); g.addColorStop(.25, s.c); g.addColorStop(1, s.d);
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy - R * .5, R * .46, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(cx - R * .38, cy + R * .3, R * .1, R * .35, .2, 0, TAU); c.fill();
    c.restore();
  }

  function clDie(c, x, y, s, v, rot) {
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
    const g = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2); g.addColorStop(0, '#fff'); g.addColorStop(1, '#dcdfe8');
    c.fillStyle = g; rr(c, -s / 2, -s / 2, s, s, s * .2); c.fill();
    c.shadowColor = 'transparent'; c.strokeStyle = '#9aa0b4'; c.lineWidth = 1.5; c.stroke();
    const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    c.fillStyle = '#1d2230';
    (P[v] || []).forEach(([a, b]) => { c.beginPath(); c.arc(a * s * .26, b * s * .26, s * .08, 0, TAU); c.fill(); });
    c.restore();
  }

  const CL_CSS = BASE_CSS.replace(/gm-@/g, 'gm-clue') + `
.gm-clue{--bx:#8a2535;--accent:#8a2535}
.gm-clue .cl-wrap{width:100%;display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:flex-start}
.gm-clue .cl-bd{position:relative;flex:1 1 440px;max-width:680px;min-width:0;display:flex;justify-content:center;align-items:flex-start}
.gm-clue .cl-bd canvas{display:block;border-radius:16px;box-shadow:0 12px 30px rgba(40,22,6,.4);touch-action:manipulation}
.gm-clue .cl-side{flex:0 1 340px;min-width:260px;display:flex;flex-direction:column;gap:10px}
.gm-clue .cl-card{background:#fff;border:1px solid #e3e5f0;border-radius:16px;padding:10px 12px;box-shadow:0 4px 14px rgba(30,30,70,.07)}
.gm-clue .cl-stat{display:flex;align-items:center;gap:10px;font:800 15px/1.25 var(--sans)}
.gm-clue .cl-stat i{flex:none;width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 3px rgba(0,0,0,.08);border:2px solid rgba(0,0,0,.25)}
.gm-clue .cl-stat small{display:block;font:600 12px/1.3 var(--sans);color:#6b7190}
.gm-clue .cl-h{margin:0 0 6px;font:900 11px var(--sans);letter-spacing:1.2px;text-transform:uppercase;color:#6b7190;display:flex;justify-content:space-between;align-items:center}
.gm-clue .cl-seats{display:flex;flex-direction:column;gap:3px}
.gm-clue .cl-seat{display:flex;align-items:center;gap:8px;padding:3px 6px;border-radius:9px;font:700 12.5px var(--sans);color:#2a2f45}
.gm-clue .cl-seat.turn{background:#fff3d2;box-shadow:inset 0 0 0 2px #e2b02c}
.gm-clue .cl-seat.out{opacity:.45;text-decoration:line-through}
.gm-clue .cl-seat i{flex:none;width:14px;height:14px;border-radius:50%;border:2px solid rgba(0,0,0,.3)}
.gm-clue .cl-seat span{margin-left:auto;font:700 11px var(--sans);color:#6b7190}
.gm-clue .cl-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.gm-clue .cl-b{min-height:42px;padding:0 10px;border-radius:12px;border:2px solid #d5d8e8;background:#fff;color:#2a2f45;font:800 13.5px var(--sans)}
.gm-clue .cl-b.p{background:#8a2535;border-color:#8a2535;color:#fff;box-shadow:inset 0 -3px 0 rgba(0,0,0,.22)}
.gm-clue .cl-b.r{background:#fff1f0;border-color:#e08a82;color:#a8281d}
.gm-clue .cl-b.w{grid-column:1/-1}
.gm-clue .cl-b:disabled{opacity:.38;pointer-events:none}
.gm-clue .cl-hand{display:flex;flex-wrap:wrap;gap:5px}
.gm-clue .cl-cd{display:inline-flex;align-items:center;gap:5px;padding:3px 9px 3px 4px;border-radius:10px;background:#fbfaf4;border:2px solid var(--cc,#bbb);font:800 12px/1.15 var(--sans);color:#2a2f45;text-align:left}
.gm-clue .cl-cd svg{flex:none}
.gm-clue .cl-cd b{font-weight:800}
.gm-clue button.cl-cd{cursor:pointer}
.gm-clue button.cl-cd.on{background:#ffe9a6;box-shadow:0 0 0 3px rgba(226,176,44,.55)}
.gm-clue .cl-tabs{display:flex;gap:6px;margin-bottom:8px}
.gm-clue .cl-tabs button{flex:1;min-height:36px;border-radius:10px;border:2px solid #d5d8e8;background:#fff;color:#2a2f45;font:800 13px var(--sans)}
.gm-clue .cl-tabs button.on{background:#8a2535;border-color:#8a2535;color:#fff}
.gm-clue .cl-nb{overflow:auto;max-height:330px}
.gm-clue .cl-nb table{width:100%;border-collapse:collapse;font:700 11.5px var(--sans);color:#2a2f45}
.gm-clue .cl-nb th{position:sticky;top:0;background:#fff;padding:3px 2px;font:900 10px var(--sans);color:#6b7190;z-index:1}
.gm-clue .cl-nb th i{display:block;margin:0 auto 1px;width:12px;height:12px;border-radius:50%;border:2px solid rgba(0,0,0,.3)}
.gm-clue .cl-nb td{padding:0;border-bottom:1px solid #eceef6;text-align:center;height:24px}
.gm-clue .cl-nb td.n{text-align:left;padding-left:4px;white-space:nowrap}
.gm-clue .cl-nb td.n svg{vertical-align:middle;margin-right:3px}
.gm-clue .cl-nb tr.sec td{background:#f1f2f9;font:900 10px var(--sans);letter-spacing:1px;text-transform:uppercase;color:#6b7190;height:18px;text-align:left;padding-left:5px}
.gm-clue .cl-nb td.k{cursor:pointer;min-width:26px}
.gm-clue .cl-nb td.k:hover{background:#fff6d6}
.gm-clue .cl-nb td.y{color:#1b9a52;font-weight:900}
.gm-clue .cl-nb td.x{color:#c8332a;opacity:.7}
.gm-clue .cl-nb td.m{color:#3369c9;font-style:italic;opacity:.8}
.gm-clue .cl-nb tr.mine td.n{opacity:.55}
.gm-clue .cl-nb td.case{background:#fff3d2;font-weight:900;color:#a8281d}
.gm-clue .cl-nb td.case.y{background:#ffdc7a}
.gm-clue .cl-log{max-height:330px;overflow:auto;font:600 12.5px/1.4 var(--sans);color:#3d4360}
.gm-clue .cl-log div{padding:4px 0;border-bottom:1px dashed #eceef6}
.gm-clue .cl-log em{font-style:normal;font-weight:800}
.gm-clue .cl-log .pr{color:#8a2535}
.gm-clue .cl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:6px 0}
.gm-clue .cl-grid button.cl-cd{width:100%}
.gm-clue .cl-sol{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:10px 0}
.gm-clue .cl-big{display:flex;flex-direction:column;align-items:center;gap:4px;width:104px;padding:10px 6px;border-radius:12px;border:3px solid var(--cc,#999);background:#fffdf4;font:800 12px/1.2 var(--sans);box-shadow:0 6px 14px rgba(0,0,0,.2)}
.gm-clue .cl-big.rev{animation:cl-flip .7s both}
@keyframes cl-flip{0%{transform:rotateY(90deg) scale(.8);opacity:0}100%{transform:none;opacity:1}}
.gm-clue .cl-lbl{text-align:left;margin:8px 0 2px;font:900 11px var(--sans);letter-spacing:1.2px;text-transform:uppercase;color:#6b7190}
.gm-clue .cl-warn{margin:6px 0;padding:6px 10px;border-radius:10px;background:#fff1f0;color:#a8281d;font:700 12.5px/1.4 var(--sans)}
.gm-clue .cl-seg{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}
.gm-clue .cl-seg button{flex:1 0 auto;min-height:40px;border-radius:12px;border:2px solid #d5d8e8;background:#fff;color:#2a2f45;font:800 13.5px var(--sans);padding:0 10px;display:flex;align-items:center;justify-content:center;gap:6px}
.gm-clue .cl-seg button.on{background:#8a2535;border-color:#8a2535;color:#fff}
.gm-clue .cl-seg button i{width:14px;height:14px;border-radius:50%;border:2px solid rgba(0,0,0,.3)}
@media (max-width:520px){.gm-clue .cl-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:4px 0}.gm-clue .cl-seg button{min-height:34px;padding:0 4px;font-size:12.5px;gap:4px}.gm-clue .cl-seg button i{width:10px;height:10px}.gm-clue .bx-box>p:not(.bx-kick){font-size:12px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}
@media(max-width:700px){.gm-clue .cl-side{flex:1 1 100%}.gm-clue .cl-nb,.gm-clue .cl-log{max-height:260px}}
`;

  const CL_HELP = `<div class="bx-rules">
<p><b>Goal.</b> A murder was committed. Find out WHO did it, with WHAT weapon and in WHICH room, before the other detectives do.</p>
<p><b>Setup.</b> One suspect, one weapon and one room are sealed in the case file. The other 18 cards are dealt to the players. Your cards are innocent: nobody in your hand can be part of the solution.</p>
<p><b>Your turn.</b> Roll the dice and move up to that many squares along the corridors. Enter a room through one of its doors (rooms end your move, you cannot cross them). The corner rooms have secret passages: use one instead of rolling to jump to the opposite corner room.</p>
<p><b>Suggest.</b> In a room, suggest a suspect and a weapon. The suspect and the weapon are moved into the room. Clockwise from you, the first player holding one of the three named cards must secretly show you one of them. Everybody sees who showed a card, but only you see which one. A suspect moved by a suggestion may stay in that room next turn and suggest again.</p>
<p><b>Notebook.</b> Your detective notebook fills in automatically with everything that is certain, and you can mark your own hunches by clicking a square.</p>
<p><b>Accuse.</b> When you are sure, accuse: name any suspect, weapon and room. If the case file matches, you win. If not, you are out of the game. You stay on the board and still show cards for the others.</p>
<p><b>Keys.</b> <kbd>R</kbd> roll, <kbd>S</kbd> suggest or stay, <kbd>A</kbd> accuse, <kbd>E</kbd> end turn, <kbd>N</kbd> notebook, <kbd>&larr;</kbd><kbd>&rarr;</kbd> pick a square, <kbd>Enter</kbd> move.</p></div>`;

  const CL_ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="27" cy="27" r="14"/><path d="M37 37l15 15"/><path d="M22 28l4 4 8-9"/></svg>';

  Ameplay.register({
    id: 'clue',
    title: 'Clue',
    category: 'Board',
    tint: '#8a2535',
    blurb: 'Who did it, with what, and where? Roll, move, suggest, deduce and name the culprit before the other detectives.',
    help: '<kbd>R</kbd> roll · click a glowing square or room to move · <kbd>S</kbd> suggest · <kbd>A</kbd> accuse · your notebook fills itself in · a wrong accusation knocks you out',
    width: 1060,
    format: v => v + ' pts',
    icon: CL_ICON,
    _t: { clNew, clAct, clView, clBot, clKnow, clSample, clReach },
    css: CL_CSS,
    mount(root, api) {
      const au = mkAudio(api);
      const sv = api.load() || {};
      const opt = { diff: ['easy', 'normal', 'hard'].includes(sv.diff) ? sv.diff : 'normal', opp: clamp(sv.opp | 0 || 3, 2, 5), ch: sv.ch >= 0 && sv.ch < 6 ? sv.ch | 0 : 0, fast: !!sv.fast };
      const save = () => api.save(opt);
      const CELL = 26, PAD = 16, W = CL_W * CELL + PAD * 2, H = CL_H * CELL + PAD * 2;
      const wrap = mk('div', 'cl-wrap'), bd = mk('div', 'cl-bd'), side = mk('div', 'cl-side');
      wrap.append(bd, side); root.append(wrap);
      const { canvas, ctx, toLocal } = api.canvas(W, H, bd);
      const board = clPaintBoard(CELL, PAD);
      const netEl = mk('div', 'bx-net', '<i></i><span>Online</span>'); netEl.hidden = true; root.append(netEl);
      const pane = mk('div', 'bx-pane'); pane.hidden = true; root.append(pane);
      let paneCb = null, killNet = null;
      const M = { mode: 'cpu', role: 'local', phase: 'menu', G: null, V: null, K: null, me: 0, tab: 'nb', notes: {}, tok: 0, pt: 0, rm: new Set(), away: {}, mem: [], hooked: false, scored: false, dests: null, dl: [], sel: -1, hover: -1, dlg: null, shown: 0, evN: 0, revealed: 0 };
      const D = { anim: {}, wanim: {}, tokXY: {}, wepXY: {}, dice: { a: 1, b: 1, t0: -1e9, on: false }, busyUntil: 0, flash: [], ring: 0 };
      const now = () => performance.now();
      const spd = () => opt.fast ? .5 : 1;
      const sg = ch => CL_SUS[ch];
      const nmOf = (V, i) => { const s = V.seats[i]; return `<em style="color:${sg(s.ch).d}">${sg(s.ch).n}</em>`; };

      function showPane(html, cb, cls) { pane.className = 'bx-pane' + (cls ? ' ' + cls : ''); pane.innerHTML = html; pane.hidden = false; paneCb = cb || null; }
      function hidePane() { pane.hidden = true; paneCb = null; pane.innerHTML = ''; M.dlg = null; }
      api.on(pane, 'click', e => { const b = e.target.closest('[data-a]'); if (!b || !paneCb) return; au.unlock(); au.tone(520, .05, 'sine', .05); paneCb(b.dataset.a, b); });

      const sfx = {
        dice: () => { for (let i = 0; i < 7; i++) { au.noise(.05, .09, 1800 + Math.random() * 800, i * .08, 'bandpass'); au.tone(180 + Math.random() * 120, .04, 'square', .02, 0, i * .08); } },
        step: () => au.tone(330 + Math.random() * 50, .05, 'triangle', .05, 220),
        door: () => { au.noise(.28, .06, 500); au.tone(120, .25, 'sawtooth', .03, 90); },
        sug: () => { au.tone(392, .12, 'triangle', .06); au.tone(523, .2, 'triangle', .06, 0, .1); },
        reveal: () => { au.tone(784, .12, 'sine', .07); au.tone(1175, .3, 'sine', .07, 0, .1); },
        pass: () => { au.noise(.35, .05, 700); au.tone(200, .4, 'sine', .05, 700); },
        acc: () => { for (let i = 0; i < 6; i++) au.tone(110, .12, 'square', .05, 0, i * .09); },
        win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => au.tone(f, .3, 'triangle', .07, 0, i * .11)),
        lose: () => [392, 330, 262, 196].forEach((f, i) => au.tone(f, .35, 'sawtooth', .05, 0, i * .16)),
        tick: () => au.tone(880, .05, 'sine', .05)
      };

      const slotMaps = V => {
        const tp = {}, wp = {}, tl = Array.from({ length: 9 }, () => []), wl = Array.from({ length: 9 }, () => []);
        V.pawn.forEach((p, ch) => { if (p >= 1000) tl[p - 1000].push(ch); });
        V.weap.forEach((r, wi) => wl[r].push(wi));
        CL_RM.forEach((m, ri) => {
          const x0 = PAD + m.r[0] * CELL, y0 = PAD + m.r[1] * CELL, w = (m.r[2] - m.r[0] + 1) * CELL, h = (m.r[3] - m.r[1] + 1) * CELL;
          const lay = (list, sp, y, up, out) => {
            const per = Math.max(1, Math.floor((w - 14) / sp));
            list.forEach((it, k) => {
              const row = (k / per) | 0, col = k % per, cnt = Math.min(per, list.length - row * per);
              out[it] = [x0 + w / 2 + (col - (cnt - 1) / 2) * sp, up ? y - row * sp * .85 : y + row * sp * .9];
            });
          };
          lay(tl[ri], CELL * .88, y0 + CELL * 1.95, false, tp);
          lay(wl[ri], CELL * .74, y0 + h - CELL * .62, true, wp);
        });
        return { tp, wp };
      };
      const posXY = (V, sl, ch) => { const p = V.pawn[ch]; return p >= 1000 ? sl.tp[ch] : [PAD + (p % CL_W) * CELL + CELL / 2, PAD + ((p / CL_W) | 0) * CELL + CELL / 2]; };

      function startAnim(V, sl, ch, path, kind) {
        const from = D.tokXY[ch] || posXY(V, sl, ch);
        const to = posXY(V, sl, ch);
        const pts = [from];
        if (kind === 'step') path.forEach((p, i) => { if (i === path.length - 1) pts.push(to); else if (p < 1000) pts.push([PAD + (p % CL_W) * CELL + CELL / 2, PAD + ((p / CL_W) | 0) * CELL + CELL / 2]); });
        else pts.push(to);
        let len = 0; const seg = [];
        for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); len += d; }
        const dur = kind === 'step' ? clamp(len / CELL * 105, 260, 1600) : 750;
        D.anim[ch] = { pts, seg, len: Math.max(1, len), t0: now(), dur: dur * spd(), kind, last: -1 };
        D.busyUntil = Math.max(D.busyUntil, now() + dur * spd());
      }
      function animPos(a, t) {
        const p = clamp((t - a.t0) / a.dur, 0, 1);
        if (p >= 1) return null;
        const e = a.kind === 'step' ? p : easeIO(p);
        let d = e * a.len, i = 0;
        while (i < a.seg.length - 1 && d > a.seg[i]) { d -= a.seg[i]; i++; }
        const k = a.seg[i] ? clamp(d / a.seg[i], 0, 1) : 1;
        const x = lerp(a.pts[i][0], a.pts[i + 1][0], k), y = lerp(a.pts[i][1], a.pts[i + 1][1], k);
        const lift = a.kind === 'step' ? Math.abs(Math.sin(e * a.len / CELL * Math.PI)) * 5 : Math.sin(p * Math.PI) * 26;
        return { x, y, lift, step: a.kind === 'step' ? Math.floor(e * a.len / CELL) : 0, p };
      }

      const history = () => M.V ? M.V.evs : [];
      function pName(c) { return esc(CL_CARDS[c]); }
      function evHtml(e, V) {
        const w = e.by != null ? nmOf(V, e.by) : '';
        if (e.k === 'roll') return `${w} rolled <b>${e.a + e.b}</b>.`;
        if (e.k === 'move') return e.to >= 1000 ? `${w} entered the ${CL_RM[e.to - 1000].n}.` : `${w} moved.`;
        if (e.k === 'pass') return `${w} took the secret passage to the ${CL_RM[e.to].n}.`;
        if (e.k === 'stuck') return `${w} is boxed in and cannot move.`;
        if (e.k === 'sug') {
          let r = `${w} suggests <b>${pName(e.s)}</b> with the <b>${pName(e.w)}</b> in the <b>${pName(e.r)}</b>.`;
          if (e.showed < 0) r += ' <span class="pr">Nobody could disprove it!</span>';
          else if (e.by === V.me) r += ` <span class="pr">${nmOf(V, e.showed)} showed you <b>${pName(e.card)}</b>.</span>`;
          else r += ` <span class="pr">${nmOf(V, e.showed)} showed a card${e.showed === V.me ? ' (yours)' : ''}.</span>`;
          return r;
        }
        if (e.k === 'acc') return `${w} accuses <b>${pName(e.s)}</b>, <b>${pName(e.w)}</b>, <b>${pName(e.r)}</b>: <b>${e.ok ? 'CORRECT!' : 'wrong, out of the game.'}</b>`;
        if (e.k === 'left') return `${w} left; a bot takes over.`;
        return '';
      }

      function renderNotebook() {
        const V = M.V, K = M.K;
        if (!V || !K) return '';
        let h = '<div class="cl-nb"><table><thead><tr><th></th>';
        V.seats.forEach((s, i) => { h += `<th title="${esc(sg(s.ch).n)}"><i style="background:${sg(s.ch).c}"></i>${i === V.me ? 'You' : sg(s.ch).s.slice(0, 3)}</th>`; });
        h += '<th>Case</th></tr></thead><tbody>';
        const secs = ['Suspects', 'Weapons', 'Rooms'];
        for (let c = 0; c < 21; c++) {
          if (c === 0 || c === 6 || c === 12) h += `<tr class="sec"><td colspan="${V.n + 2}">${secs[clCat(c)]}</td></tr>`;
          const mine = V.hand.includes(c);
          h += `<tr class="${mine ? 'mine' : ''}"><td class="n">${clIconSvg(c, 20)}${esc(CL_CARDS[c])}</td>`;
          for (let p = 0; p < V.n; p++) {
            const a = K.has[p][c], note = M.notes[c + ',' + p] || '';
            let cl = 'k', t = '';
            if (a === 1) { cl += ' y'; t = '&#10003;'; } else if (a === 0) { cl += ' x'; t = '&#10005;'; }
            else if (note) { cl += ' m'; t = note === 'v' ? '&#10003;' : note === 'x' ? '&#10005;' : '?'; }
            h += `<td class="${cl}" data-c="${c}" data-p="${p}">${t}</td>`;
          }
          const ev = K.env[c];
          h += `<td class="case ${ev === 1 ? 'y' : ''}">${ev === 1 ? '&#9733;' : ev === 0 ? '' : ''}</td></tr>`;
        }
        return h + '</tbody></table></div>';
      }
      function renderLog() {
        const V = M.V; if (!V) return '';
        const items = V.evs.filter(e => e.k !== 'move' || e.to >= 1000).slice(-60).reverse().map(e => `<div>${evHtml(e, V)}</div>`).join('');
        return `<div class="cl-log">${items || '<div>The game is afoot.</div>'}</div>`;
      }

      function statusLine(V) {
        if (V.over) return [sg(V.seats[V.winner].ch).c, 'Case closed', `${sg(V.seats[V.winner].ch).n} solved it.`];
        const t = V.turn, s = V.seats[t], isMe = t === V.me;
        const who = isMe ? 'Your turn' : `${sg(s.ch).n}'s turn`;
        const col = sg(s.ch).c;
        if (V.ph === 'show') {
          const q = V.pend.q;
          return [col, q === V.me ? 'Show a card' : `${sg(V.seats[q].ch).s} must show a card`, q === V.me ? 'Pick which card to reveal in secret.' : `${sg(V.seats[V.pend.by].ch).s} made a suggestion.`];
        }
        if (!V.seats[V.me].alive && isMe) return [col, who, ''];
        const hints = { start: isMe ? 'Roll the dice, or accuse if you are sure.' : 'Rolling soon…', move: isMe ? `Rolled ${V.roll}. Pick a glowing square or room.` : `Rolled ${V.roll}…`, post: isMe ? (V.canSug && !V.did ? 'Make a suggestion, or end your turn.' : 'Accuse, or end your turn.') : 'Thinking…' };
        return [col, who, hints[V.ph] || ''];
      }

      function renderSide() {
        const V = M.V;
        if (!V || M.phase === 'menu') { side.innerHTML = ''; return; }
        const [col, h, sub] = statusLine(V);
        const mt = V.turn === V.me && V.ph !== 'show' && !V.over && V.seats[V.me].alive;
        const pos = V.pawn[V.seats[V.me].ch], ri = pos >= 1000 ? pos - 1000 : -1;
        let acts = '';
        if (mt) {
          if (V.ph === 'start') {
            acts += '<button class="cl-b p w" data-s="roll">Roll dice <kbd>R</kbd></button>';
            if (ri >= 0 && CL_RM[ri].pass >= 0) acts += `<button class="cl-b w" data-s="pass">Secret passage to ${CL_RM[ri].n}</button>`.replace(CL_RM[ri].n, CL_RM[CL_RM[ri].pass].n);
            if (ri >= 0 && V.pulled[V.me]) acts += '<button class="cl-b w" data-s="stay">Stay and suggest <kbd>S</kbd></button>';
          } else if (V.ph === 'move') acts += `<button class="cl-b w" disabled>Pick a glowing square</button>`;
          else if (V.ph === 'post') {
            acts += `<button class="cl-b p" data-s="sug" ${V.canSug && !V.did ? '' : 'disabled'}>Suggest <kbd>S</kbd></button><button class="cl-b" data-s="end">End turn <kbd>E</kbd></button>`;
          }
          acts += '<button class="cl-b r w" data-s="acc">Make an accusation <kbd>A</kbd></button>';
        }
        let seats = V.seats.map((s, i) => `<div class="cl-seat ${i === V.turn && !V.over ? 'turn' : ''} ${s.alive ? '' : 'out'}"><i style="background:${sg(s.ch).c}"></i>${esc(sg(s.ch).n)}${i === V.me ? ' (you)' : ''}<span>${s.bot ? 'bot' : esc(s.name && s.name !== sg(s.ch).n ? s.name : 'player')} · ${s.hs} cards</span></div>`).join('');
        side.innerHTML = `<div class="cl-card"><div class="cl-stat"><i style="background:${col}"></i><div>${h}<small>${sub}</small></div></div></div>
${acts ? `<div class="cl-card"><div class="cl-acts">${acts}</div></div>` : ''}
<div class="cl-card"><div class="cl-h">Your cards</div><div class="cl-hand">${V.hand.map(c => clCardHtml(c)).join('')}</div></div>
<div class="cl-card"><div class="cl-tabs"><button data-s="tab:nb" class="${M.tab === 'nb' ? 'on' : ''}">Notebook</button><button data-s="tab:log" class="${M.tab === 'log' ? 'on' : ''}">Log</button><button data-s="tab:pl" class="${M.tab === 'pl' ? 'on' : ''}">Players</button></div>
${M.tab === 'nb' ? renderNotebook() : M.tab === 'log' ? renderLog() : `<div class="cl-seats">${seats}</div>`}</div>
<div class="cl-card"><div class="cl-acts"><button class="cl-b" data-s="help">Rules</button><button class="cl-b" data-s="quit">Leave game</button></div></div>`;
      }

      api.on(side, 'click', e => {
        au.unlock();
        const td = e.target.closest('td.k');
        if (td && M.V) {
          const k = td.dataset.c + ',' + td.dataset.p, cyc = ['', '?', 'x', 'v'];
          M.notes[k] = cyc[(cyc.indexOf(M.notes[k] || '') + 1) % 4]; renderSide(); return;
        }
        const b = e.target.closest('[data-s]');
        if (!b) return;
        const s = b.dataset.s;
        if (s.startsWith('tab:')) { M.tab = s.slice(4); renderSide(); }
        else if (s === 'roll') act({ t: 'roll' });
        else if (s === 'pass') act({ t: 'pass' });
        else if (s === 'stay') act({ t: 'stay' });
        else if (s === 'end') act({ t: 'end' });
        else if (s === 'sug') dlgSug();
        else if (s === 'acc') dlgAcc();
        else if (s === 'help') showPane(`<div class="bx-box wide"><p class="bx-kick">Rules</p><h3>How to play Clue</h3>${CL_HELP}<button class="bx-btn" data-a="x">Back</button></div>`, () => hidePane());
        else if (s === 'quit') showPane(`<div class="bx-box"><h3>Leave the game?</h3><p>${M.mode === 'online' ? 'A bot will take your seat.' : 'Your progress will be lost.'}</p><button class="bx-btn" data-a="y">Leave</button><button class="bx-btn alt" data-a="n">Keep playing</button></div>`, a => { hidePane(); if (a === 'y') { if (M.mode === 'online') leaveOnline(); showMenu(); } });
      });

      function chipHtml(c, a, on) {
        const col = c < 6 ? CL_SUS[c].c : c < 12 ? '#8e98a6' : CL_RM[c - 12].col;
        return `<button type="button" class="cl-cd ${on ? 'on' : ''}" style="--cc:${col}" data-a="${a}">${clIconSvg(c, 30)}<b>${esc(CL_CARDS[c])}</b></button>`;
      }
      function dlgSug() {
        const V = M.V, pos = V.pawn[V.seats[V.me].ch];
        if (!(V.turn === V.me && V.ph === 'post' && V.canSug && !V.did && pos >= 1000)) return;
        M.dlg = { kind: 'sug', s: -1, w: -1 };
        drawDlg();
      }
      function dlgAcc() {
        const V = M.V;
        if (!(V.turn === V.me && V.ph !== 'show' && !V.over)) return;
        M.dlg = { kind: 'acc', s: -1, w: -1, r: -1 };
        drawDlg();
      }
      function drawDlg() {
        const d = M.dlg, V = M.V;
        if (!d) return;
        const pos = V.pawn[V.seats[V.me].ch];
        const sus = [0, 1, 2, 3, 4, 5].map(c => chipHtml(c, 's:' + c, d.s === c)).join('');
        const wep = [6, 7, 8, 9, 10, 11].map(c => chipHtml(c, 'w:' + c, d.w === c)).join('');
        let body;
        if (d.kind === 'sug') {
          const rc = 12 + pos - 1000;
          body = `<p class="bx-kick">Suggestion</p><h3>In the ${CL_RM[pos - 1000].n}</h3><p>Name a suspect and a weapon. They will be moved into the room.</p><div class="cl-lbl">Suspect</div><div class="cl-grid">${sus}</div><div class="cl-lbl">Weapon</div><div class="cl-grid">${wep}</div><div class="cl-lbl">Room</div><div class="cl-grid">${chipHtml(rc, 'x', true)}</div>
<button class="bx-btn" data-a="go" ${d.s >= 0 && d.w >= 0 ? '' : 'disabled'}>Make the suggestion</button><button class="bx-btn alt" data-a="cancel">Cancel</button>`;
        } else {
          const rm = [12, 13, 14, 15, 16, 17, 18, 19, 20].map(c => chipHtml(c, 'r:' + c, d.r === c)).join('');
          body = `<p class="bx-kick">Accusation</p><h3>Who did it?</h3><div class="cl-warn">A wrong accusation knocks you out of the game.</div><div class="cl-lbl">Suspect</div><div class="cl-grid">${sus}</div><div class="cl-lbl">Weapon</div><div class="cl-grid">${wep}</div><div class="cl-lbl">Room</div><div class="cl-grid">${rm}</div>
<button class="bx-btn" data-a="go" ${d.s >= 0 && d.w >= 0 && d.r >= 0 ? '' : 'disabled'}>Accuse</button><button class="bx-btn alt" data-a="cancel">Cancel</button>`;
        }
        const st = pane.scrollTop;
        showPane(`<div class="bx-box wide">${body}</div>`, a => {
          if (a === 'cancel') return hidePane();
          if (a === 'go') {
            const x = M.dlg; hidePane();
            if (x.kind === 'sug') act({ t: 'sug', s: x.s, w: x.w }); else act({ t: 'acc', s: x.s, w: x.w, r: x.r });
            return;
          }
          if (a === 'x') return;
          const [k, v] = a.split(':'); M.dlg[k] = +v; drawDlg();
        });
        pane.scrollTop = st;
      }
      function dlgShow() {
        const V = M.V, pd = V.pend;
        if (!pd || pd.q !== V.me || !pd.m) return;
        showPane(`<div class="bx-box"><p class="bx-kick">Disprove</p><h3>${sg(V.seats[pd.by].ch).n} suggests</h3><p><b>${pName(pd.s)}</b> with the <b>${pName(pd.w)}</b> in the <b>${pName(pd.r)}</b>.</p><p>You hold more than one of these. Choose the card to show, in secret.</p><div class="cl-grid">${pd.m.map(c => chipHtml(c, 'c:' + c, false)).join('')}</div></div>`, a => { hidePane(); act({ t: 'show', c: +a.slice(2) }); });
      }

      function act(a) {
        if (!M.V || M.V.over) return;
        if (M.mode === 'online' && M.role === 'guest') { api.net.send({ t: 'a', a }); return; }
        doAct(M.me, a);
      }
      function doAct(seat, a) {
        const G = M.G; if (!G) return false;
        const ok = clAct(G, seat, a);
        if (ok) publish();
        return ok;
      }
      function publish(first) {
        const G = M.G, fx = G.fx; G.fx = [];
        if (M.mode === 'online' && M.role === 'host') G.seats.forEach((s, i) => { if (s.uid != null && !s.bot && i !== M.me) api.net.sendTo(s.uid, { t: 'v', v: clView(G, i), fx, nw: !!first }); });
        onView(clView(G, M.me), fx, first);
        pump();
      }
      function pump() {
        const G = M.G;
        if (!G || G.over || M.role === 'guest') return;
        const seat = G.ph === 'show' ? G.pend.q : G.turn, s = G.seats[seat];
        if (!s.bot) return;
        const tk = ++M.pt, mt = M.tok;
        const quick = opt.fast || !G.seats[M.me].alive;
        const delay = Math.max(quick ? 200 : 650 * (G.ph === 'show' ? .8 : 1), D.busyUntil - now() + (quick ? 80 : 380));
        api.timeout(() => {
          if (tk !== M.pt || mt !== M.tok || !M.G || M.G.over) return;
          const V = clView(M.G, seat);
          const a = clBot(V, M.G.seats[seat].lvl, M.mem[seat] || (M.mem[seat] = {}));
          if (!a || !doAct(seat, a)) { if (!doAct(seat, { t: 'end' })) doAct(seat, { t: 'roll' }); }
        }, delay);
      }

      function onView(V, fx, first) {
        const prev = M.V;
        if (first || !prev || V.evs.length < prev.evs.length) { M.notes = {}; M.evN = first || !prev ? V.evs.length : 0; M.revealed = 0; D.anim = {}; D.wanim = {}; D.tokXY = {}; D.wepXY = {}; D.dice.on = false; }
        M.V = V; M.me = V.me; M.K = clKnow(V);
        const sl = slotMaps(V);
        fx.forEach(f => {
          if (f.k === 'dice') { D.dice = { a: f.a, b: f.b, t0: now(), on: true }; sfx.dice(); D.busyUntil = Math.max(D.busyUntil, now() + 900 * spd()); }
          else if (f.k === 'mv') { startAnim(V, sl, f.ch, f.path, f.pass || f.pull ? 'jump' : 'step'); if (f.pass) sfx.pass(); else if (f.path[f.path.length - 1] >= 1000) setTimeout(() => sfx.door(), 150); }
          else if (f.k === 'wp') { D.wanim[f.w] = { t0: now() + 150, dur: 700 * spd(), from: D.wepXY[f.w] }; D.busyUntil = Math.max(D.busyUntil, now() + 900 * spd()); }
          else if (f.k === 'sug') { sfx.sug(); D.flash.push({ ri: f.r - 12, t0: now() }); D.busyUntil = Math.max(D.busyUntil, now() + 1100 * spd()); }
          else if (f.k === 'acc') { sfx.acc(); D.busyUntil = Math.max(D.busyUntil, now() + 900); }
        });
        for (let i = M.evN; i < V.evs.length; i++) {
          const e = V.evs[i];
          if (e.k === 'sug' && e.by === V.me && e.showed >= 0 && M.revealed <= i) {
            M.revealed = i + 1;
            const who = sg(V.seats[e.showed].ch).n, tok = M.tok;
            api.timeout(() => { if (tok !== M.tok || !M.V || M.V.over || !pane.hidden) return; sfx.reveal(); showPane(`<div class="bx-box"><p class="bx-kick">Evidence</p><h3>${who} shows you</h3><div class="cl-sol"><div class="cl-big rev" style="--cc:${e.card < 6 ? CL_SUS[e.card].c : e.card < 12 ? '#8e98a6' : CL_RM[e.card - 12].col}">${clIconSvg(e.card, 64)}<span>${pName(e.card)}</span></div></div><p>This card is not part of the solution. Your notebook has been updated.</p><button class="bx-btn" data-a="ok">Got it</button></div>`, () => hidePane()); }, 1100 * spd());
          } else if (e.k === 'sug' && e.showed < 0 && e.by === V.me) api.toast('Nobody could disprove that!');
          else if (e.k === 'sug' && e.by !== V.me && e.showed === V.me) api.toast('You showed a card');
          if (e.k === 'out' && e.by === V.me) { const tok = M.tok; api.timeout(() => { if (tok === M.tok && M.V && !M.V.over && pane.hidden) showPane(`<div class="bx-box"><p class="bx-kick">Out</p><h3>Wrong accusation</h3><p>You are out of the game, but you stay at the table and still show cards when needed.</p><button class="bx-btn" data-a="w">Keep watching</button><button class="bx-btn alt" data-a="q">Leave</button></div>`, a => { hidePane(); if (a === 'q') { if (M.mode === 'online') leaveOnline(); showMenu(); } }); }, 1300); sfx.lose(); }
        }
        M.evN = V.evs.length;
        M.dests = null; M.dl = []; M.sel = -1;
        if (V.ph === 'move' && V.turn === V.me && V.seats[V.me].alive) {
          M.dests = clReach(V, V.me);
          M.dl = [...M.dests.keys()].sort((a, b) => (b >= 1000) - (a >= 1000) || a - b);
          M.sel = 0;
        }
        if (V.over) endGame(); else if (pane.hidden && !M.dlg) { if (V.ph === 'show' && V.pend && V.pend.q === V.me) dlgShow(); }
        else if (!pane.hidden && V.ph === 'show' && V.pend && V.pend.q === V.me && !M.dlg) dlgShow();
        renderSide();
      }

      function endGame() {
        const V = M.V;
        if (M.phase === 'over') return;
        M.phase = 'over';
        const mine = V.winner === V.me;
        (mine ? sfx.win : sfx.lose)();
        let pts = 0;
        if (M.mode === 'cpu') {
          if (mine && !M.scored) { M.scored = true; pts = Math.max(100, Math.round((1000 - V.turns * 9) * ({ easy: .6, normal: 1, hard: 1.4 }[opt.diff]) * (1 + (V.n - 3) * .12))); api.submit(pts); }
          api.score(pts);
        }
        const tok = M.tok, wn = sg(V.seats[V.winner].ch).n;
        const online = M.mode === 'online';
        const reason = V.why === 'last' ? `${wn} is the last detective standing.` : V.winner === V.me ? 'You cracked the case!' : `${wn} cracked the case.`;
        const result = () => {
          if (tok !== M.tok || !M.V || !M.V.over) return;
          const e = V.env || [0, 6, 12];
          showPane(`<div class="bx-box wide"><p class="bx-kick">${mine ? 'Victory' : 'Case closed'}</p><h3>${mine ? 'You solved it!' : `${wn} wins`}</h3><p>${reason}</p>
<div class="cl-lbl" style="text-align:center">The solution</div><div class="cl-sol">${e.map((c, i) => `<div class="cl-big rev" style="animation-delay:${i * .35}s;--cc:${c < 6 ? CL_SUS[c].c : c < 12 ? '#8e98a6' : CL_RM[c - 12].col}">${clIconSvg(c, 56)}<span>${pName(c)}</span></div>`).join('')}</div>
${pts ? `<p><b>${pts} pts</b></p>` : ''}
${online ? `<button class="bx-btn" data-a="rematch">${M.rm.has(api.net.id) ? 'Waiting for the others…' : 'Rematch'}</button><button class="bx-btn alt" data-a="lobby">Back to lobby</button>` : `<button class="bx-btn" data-a="again">Play again</button><button class="bx-btn alt" data-a="menu">Menu</button>`}
<button class="bx-btn alt sm" data-a="look">Look at the board</button></div>`, a => {
            if (a === 'again') startSolo();
            else if (a === 'menu') showMenu();
            else if (a === 'look') showPane('<div class="bx-row" style="position:absolute;left:0;right:0;bottom:8px;justify-content:center"><button class="bx-btn sm" data-a="b">Results</button></div>', result, 'clear');
            else if (a === 'rematch') rematch();
            else if (a === 'lobby') startOnline();
          });
        };
        api.timeout(result, V.evs.length && V.evs[V.evs.length - 1].k === 'acc' ? 1500 : 600);
      }

      function menuHtml() {
        return `<div class="bx-box"><p class="bx-kick">Mystery</p><h3>Clue</h3><p>Someone did it, somewhere, with something. Question the other detectives, fill in your notebook and name the culprit first.</p>
<div class="bx-lbl">Your suspect</div><div class="cl-seg">${CL_SUS.map((s, i) => `<button data-a="c:${i}" class="${opt.ch === i ? 'on' : ''}"><i style="background:${s.c}"></i>${s.s}</button>`).join('')}</div>
<div class="bx-lbl">Opponents</div><div class="bx-seg">${[2, 3, 4, 5].map(n => `<button data-a="o:${n}" class="${opt.opp === n ? 'on' : ''}">${n}</button>`).join('')}</div>
<div class="bx-lbl">Computer level</div><div class="bx-seg">${['easy', 'normal', 'hard'].map(d => `<button data-a="d:${d}" class="${opt.diff === d ? 'on' : ''}">${d === 'hard' ? 'Hardest' : d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>
<button class="bx-btn" data-a="cpu">Play vs computer</button>
<button class="bx-btn" data-a="online">Play online<small>3 to 6 detectives, bots fill empty seats</small></button>
<div class="bx-row"><button class="bx-btn alt sm" data-a="help">How to play</button><button class="bx-btn alt sm" data-a="fast">Bot speed: ${opt.fast ? 'Fast' : 'Normal'}</button></div></div>`;
      }
      function showMenu() {
        M.tok++; M.pt++; M.phase = 'menu'; M.mode = 'cpu'; M.role = 'local'; M.G = null; M.V = null; M.K = null;
        D.anim = {}; D.wanim = {}; D.tokXY = {}; D.wepXY = {}; D.dice.on = false;
        renderSide();
        showPane(menuHtml(), menuAct);
      }
      function menuAct(a) {
        if (a.startsWith('c:')) { opt.ch = +a.slice(2); save(); showPane(menuHtml(), menuAct); }
        else if (a.startsWith('o:')) { opt.opp = +a.slice(2); save(); showPane(menuHtml(), menuAct); }
        else if (a.startsWith('d:')) { opt.diff = a.slice(2); save(); showPane(menuHtml(), menuAct); }
        else if (a === 'fast') { opt.fast = !opt.fast; save(); showPane(menuHtml(), menuAct); }
        else if (a === 'cpu') startSolo();
        else if (a === 'online') startOnline();
        else if (a === 'help') showPane(`<div class="bx-box wide"><p class="bx-kick">Rules</p><h3>How to play Clue</h3>${CL_HELP}<button class="bx-btn" data-a="x">Back</button></div>`, () => showPane(menuHtml(), menuAct));
      }

      function resetGameState() {
        M.tok++; M.pt++; M.phase = 'play'; M.scored = false; M.notes = {}; M.evN = 0; M.revealed = 0; M.rm = new Set(); M.away = {}; M.tab = 'nb';
        D.anim = {}; D.wanim = {}; D.tokXY = {}; D.wepXY = {}; D.dice = { a: 1, b: 1, t0: -1e9, on: false }; D.flash = []; D.busyUntil = 0;
        api.score(0);
      }
      function startSolo() {
        resetGameState(); M.mode = 'cpu'; M.role = 'local';
        const others = shuffle([0, 1, 2, 3, 4, 5].filter(c => c !== opt.ch)).slice(0, opt.opp);
        const spec = [{ ch: opt.ch, name: 'You' }].concat(others.map(c => ({ ch: c, bot: true, lvl: opt.diff })));
        M.G = clNew(spec);
        M.me = M.G.seats.findIndex(s => s.ch === opt.ch);
        M.mem = M.G.seats.map(() => ({}));
        hidePane();
        D.tokXY = {};
        publish(true);
        if (M.G.turn === M.me) api.toast('You go first');
      }

      function dealOnline(humans) {
        resetGameState(); M.mode = 'online'; M.role = 'host';
        const size = Math.max(3, Math.min(6, M.size || humans.length)), n = Math.max(size, humans.length);
        const chs = shuffle([0, 1, 2, 3, 4, 5]).slice(0, n);
        const spec = chs.map((ch, i) => i < humans.length ? { ch, uid: humans[i].id, name: humans[i].name } : { ch, bot: true, lvl: opt.diff });
        M.G = clNew(spec);
        M.me = M.G.seats.findIndex(s => s.uid === api.net.id);
        M.mem = M.G.seats.map(() => ({}));
        hidePane();
        publish(true);
      }

      const HS = mkHs(api, 'clue');
      function saveHost() {
        if (M.mode !== 'online' || M.role !== 'host' || !M.G) return;
        if (!M.G.over) HS.save({ G: M.G });
        else HS.clear();
      }
      function offerResume(sv, pl) {
        const G = sv.G, hum = G.seats.filter(s => s.uid != null && !s.bot).length;
        showPane(hsPane('Online', `Saved game: turn ${G.turns + 1}, ${G.seats.filter(s => s.alive).length} detectives left. ${hum > pl.length ? 'Missing players are replaced by bots.' : ''}`), a => {
          if (a === 'new') { HS.clear(); dealOnline(pl.map(p => ({ id: p.id, name: p.name }))); return; }
          const used = new Set();
          G.seats.forEach(s => {
            if (s.uid == null || s.bot) return;
            const p = pl.find(q => q.id === s.uid && !used.has(q.id)) || pl.find(q => q.name === s.name && !used.has(q.id));
            if (p) { used.add(p.id); s.uid = p.id; } else { s.bot = true; s.lvl = opt.diff; }
          });
          resetGameState(); M.mode = 'online'; M.role = 'host';
          M.G = G; G.fx = []; G.ver++;
          M.me = G.seats.findIndex(s => s.uid === api.net.id);
          M.mem = G.seats.map(() => ({}));
          hidePane(); publish(true);
          api.toast('Game resumed');
        });
      }

      function leaveOnline() {
        HS.clear();
        if (killNet) { killNet(); killNet = null; }
        M.hooked = false; M.tok++; M.pt++;
        try { api.net.close(); } catch (e) {}
        M.mode = 'cpu'; M.role = 'local'; netEl.hidden = true;
      }
      function rematch() {
        if (M.rm.has(api.net.id)) return;
        M.rm.add(api.net.id);
        if (M.role === 'guest') api.net.send({ t: 'rm' });
        showPane(`<div class="bx-box"><h3>Rematch requested</h3><p>Waiting for the other detectives…</p><button class="bx-btn alt" data-a="lobby">Back to lobby</button></div>`, a => { if (a === 'lobby') startOnline(); });
        checkRematch();
      }
      function checkRematch() {
        if (M.role !== 'host' || !M.G || !M.G.over) return;
        const hum = M.G.seats.filter(s => s.uid != null && !s.bot);
        if (hum.every(s => s.uid === api.net.id ? M.rm.has(api.net.id) : M.rm.has(s.uid)) && M.rm.has(api.net.id)) dealOnline(hum.map(s => ({ id: s.uid, name: s.name })));
      }

      function hookNet() {
        if (M.hooked) return;
        M.hooked = true;
        killNet = mkNetHooks(api, {
          data: onData,
          leave: p => {
            if (M.mode !== 'online' || M.role !== 'host' || !M.G || !p) return;
            const i = M.G.seats.findIndex(s => s.uid === p.id);
            if (i < 0 || M.G.seats[i].bot) return;
            M.away[p.id] = true;
            const tok = M.tok;
            api.timeout(() => {
              if (tok !== M.tok || !M.away[p.id] || !M.G) return;
              const s = M.G.seats[i];
              if (s.bot) return;
              s.bot = true; s.lvl = opt.diff; M.mem[i] = {};
              if (!M.G.over) { M.G.evs.push({ k: 'left', by: i }); M.G.ver++; }
              if (M.G.over) { checkRematch(); renderSide(); } else publish();
            }, 9000);
          },
          rejoin: p => {
            if (M.mode !== 'online' || M.role !== 'host' || !M.G || !p) return;
            const i = M.G.seats.findIndex(s => s.uid === p.id);
            delete M.away[p.id];
            if (i < 0) return;
            if (M.G.seats[i].bot) api.net.sendTo(p.id, { t: 'out' });
            else api.net.sendTo(p.id, { t: 'v', v: clView(M.G, i), fx: [], nw: true });
          },
          lobby: () => { if (M.mode === 'online' && M.role === 'guest') startOnline(); },
          close: reason => {
            if (M.mode !== 'online' || M.role !== 'guest') return;
            M.tok++; sfx.lose();
            const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
            showPane(`<div class="bx-box"><p class="bx-kick">Online</p><h3>${h}</h3><p>The game cannot continue.</p><button class="bx-btn" data-a="room">Online lobby</button><button class="bx-btn alt" data-a="cpu">Play vs computer</button></div>`, a => { if (a === 'room') startOnline(); else { leaveOnline(); showMenu(); } });
          }
        });
        api.interval(() => {
          if (M.mode !== 'online') { netEl.hidden = true; return; }
          netEl.hidden = false;
          const on = api.net.connected;
          netEl.classList.toggle('bad', !on);
          netEl.lastChild.textContent = !on ? 'Reconnecting…' : M.role === 'host' ? 'Online · host' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        }, 1000);
      }

      async function startOnline() {
        M.tok++; M.pt++; const tok = M.tok;
        hookNet();
        M.mode = 'online'; M.role = null; M.phase = 'menu'; M.G = null; M.V = null; renderSide(); hidePane();
        const r = await api.net.room({ title: 'Clue', sizes: [3, 4, 5, 6], defaultSize: 4, min: 3, bots: true });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { leaveOnline(); return showMenu(); }
        resetGameState(); M.mode = 'online'; M.role = r.role; M.size = r.bots ? r.size : (r.players || []).length;
        if (r.role === 'host') {
          const pl = r.players || [], sv = HS.load();
          if (sv && sv.G && sv.G.seats && !sv.G.over) offerResume(sv, pl); else dealOnline(pl.map(p => ({ id: p.id, name: p.name })));
        }
        else showPane('<div class="bx-box"><p class="bx-kick">Online</p><h3>Dealing the cards…</h3><p>Waiting for the host.</p></div>', null);
      }

      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (M.role === 'host') {
          if (d.t === 'a' && d.a && M.G) {
            const i = M.G.seats.findIndex(s => s.uid === from && !s.bot);
            if (i < 0) return;
            const a = { t: String(d.a.t) };
            ['s', 'w', 'r', 'c', 'to'].forEach(k => { if (Number.isInteger(d.a[k])) a[k] = d.a[k]; });
            if (!doAct(i, a)) api.net.sendTo(from, { t: 'v', v: clView(M.G, i), fx: [] });
          } else if (d.t === 'rm') { M.rm.add(from); if (M.G && M.G.over) { api.toast('A detective wants a rematch'); checkRematch(); } }
        } else {
          if (d.t === 'v' && d.v) {
            if (d.nw) { M.phase = 'play'; hidePane(); }
            if (M.phase === 'menu') M.phase = 'play';
            if (M.phase === 'over' && !d.v.over) { M.phase = 'play'; M.rm = new Set(); hidePane(); }
            onView(d.v, d.fx || [], !!d.nw);
            if (d.nw && !pane.hidden && !M.dlg) hidePane();
            if (d.nw) resetGuestRound();
          } else if (d.t === 'out') {
            M.tok++;
            showPane('<div class="bx-box"><p class="bx-kick">Online</p><h3>A bot took your seat</h3><p>You were away for too long.</p><button class="bx-btn" data-a="room">Online lobby</button></div>', () => startOnline());
          }
        }
      }
      function resetGuestRound() { M.scored = false; M.rm = new Set(); if (M.phase === 'over') M.phase = 'play'; }

      api.on(canvas, 'pointermove', e => {
        const p = toLocal(e), c = Math.floor((p.x - PAD) / CELL), r = Math.floor((p.y - PAD) / CELL);
        M.hover = c >= 0 && r >= 0 && c < CL_W && r < CL_H ? posAt(r * CL_W + c) : -1;
        canvas.style.cursor = M.dests && M.dests.has(M.hover) ? 'pointer' : 'default';
      });
      api.on(canvas, 'pointerleave', () => { M.hover = -1; });
      const posAt = id => { const k = CL_KIND[id]; return k >= 0 && k < 9 ? 1000 + k : k === 9 ? -1 : id; };
      api.on(canvas, 'click', e => {
        au.unlock();
        if (!M.dests) return;
        const p = toLocal(e), c = Math.floor((p.x - PAD) / CELL), r = Math.floor((p.y - PAD) / CELL);
        if (c < 0 || r < 0 || c >= CL_W || r >= CL_H) return;
        const pos = posAt(r * CL_W + c);
        if (M.dests.has(pos)) { M.dests = null; act({ t: 'move', to: pos }); }
      });
      api.on(window, 'keydown', e => {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        const V = M.V;
        if (!pane.hidden) { if (e.key === 'Escape' && M.dlg) hidePane(); return; }
        if (!V || M.phase !== 'play') return;
        const k = e.key.toLowerCase();
        const mt = V.turn === V.me && V.ph !== 'show' && !V.over && V.seats[V.me].alive;
        if (k === 'n') { M.tab = M.tab === 'nb' ? 'log' : 'nb'; renderSide(); return; }
        if (!mt) return;
        if (k === 'r' && V.ph === 'start') act({ t: 'roll' });
        else if (k === 'e' && V.ph === 'post') act({ t: 'end' });
        else if (k === 'a') dlgAcc();
        else if (k === 's') { if (V.ph === 'start' && V.pulled[V.me]) act({ t: 'stay' }); else dlgSug(); }
        else if (M.dests && M.dl.length && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) { M.sel = (M.sel + 1) % M.dl.length; e.preventDefault(); }
        else if (M.dests && M.dl.length && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) { M.sel = (M.sel + M.dl.length - 1) % M.dl.length; e.preventDefault(); }
        else if (M.dests && e.key === 'Enter' && M.sel >= 0) { const to = M.dl[M.sel]; M.dests = null; act({ t: 'move', to }); e.preventDefault(); }
      });

      function frame(t) {
        const V = M.V, c = ctx;
        c.clearRect(0, 0, W, H);
        c.drawImage(board, 0, 0);
        if (!V) return;
        CL_RM.forEach((m, i) => {
          const im = clImg(12 + i);
          if (!im.complete || !im.naturalWidth) return;
          const x0 = PAD + m.r[0] * CELL, y0 = PAD + m.r[1] * CELL, w = (m.r[2] - m.r[0] + 1) * CELL, h = (m.r[3] - m.r[1] + 1) * CELL;
          const s = Math.min(w, h) * .62;
          c.globalAlpha = .17; c.drawImage(im, x0 + w / 2 - s / 2, y0 + h / 2 - s / 2 + CELL * .35, s, s); c.globalAlpha = 1;
        });
        const sl = slotMaps(V);
        D.flash = D.flash.filter(f => t - f.t0 < 1400);
        D.flash.forEach(f => {
          const m = CL_RM[f.ri], k = (t - f.t0) / 1400, x0 = PAD + m.r[0] * CELL, y0 = PAD + m.r[1] * CELL, w = (m.r[2] - m.r[0] + 1) * CELL, h = (m.r[3] - m.r[1] + 1) * CELL;
          c.save(); c.globalAlpha = (1 - k) * .55; c.fillStyle = '#fff3b0'; c.fillRect(x0, y0, w, h);
          c.globalAlpha = 1 - k; c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.strokeRect(x0 - 2, y0 - 2, w + 4, h + 4); c.restore();
        });
        const pulse = .5 + .5 * Math.sin(t / 220);
        if (M.dests) {
          const hov = M.hover, selp = M.sel >= 0 ? M.dl[M.sel] : -2;
          M.dests.forEach((path, pos) => {
            const on = pos === hov || pos === selp;
            if (pos >= 1000) {
              const m = CL_RM[pos - 1000], x0 = PAD + m.r[0] * CELL, y0 = PAD + m.r[1] * CELL, w = (m.r[2] - m.r[0] + 1) * CELL, h = (m.r[3] - m.r[1] + 1) * CELL;
              c.save(); c.globalAlpha = (on ? .38 : .16) + pulse * .1; c.fillStyle = '#ffe27a'; c.fillRect(x0, y0, w, h);
              c.globalAlpha = 1; c.strokeStyle = on ? '#fff' : '#ffd23f'; c.lineWidth = 3 + pulse * 2; c.strokeRect(x0 + 2, y0 + 2, w - 4, h - 4); c.restore();
            } else {
              const x0 = PAD + (pos % CL_W) * CELL, y0 = PAD + ((pos / CL_W) | 0) * CELL;
              c.save(); c.globalAlpha = (on ? .85 : .5) + pulse * .15; c.fillStyle = '#ffcf3a'; c.fillRect(x0 + 1, y0 + 1, CELL - 2, CELL - 2);
              c.globalAlpha = 1; c.strokeStyle = on ? '#fff' : '#b87d00'; c.lineWidth = on ? 3 : 1.5; c.strokeRect(x0 + 2, y0 + 2, CELL - 4, CELL - 4); c.restore();
            }
          });
          const hp = M.dests.get(hov) || (selp >= 0 && M.dests.get(selp));
          if (hp) {
            c.save(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.setLineDash([6, 5]); c.lineDashOffset = -t / 40; c.beginPath();
            const start = posXY(V, sl, V.seats[V.me].ch);
            c.moveTo(start[0], start[1]);
            hp.forEach(p => { if (p < 1000) c.lineTo(PAD + (p % CL_W) * CELL + CELL / 2, PAD + ((p / CL_W) | 0) * CELL + CELL / 2); else { const q = sl.tp[V.seats[V.me].ch] || [PAD + CL_RM[p - 1000].r[0] * CELL + CELL, PAD + CL_RM[p - 1000].r[1] * CELL + CELL]; const m = CL_RM[p - 1000]; c.lineTo(PAD + (m.r[0] + m.r[2] + 1) / 2 * CELL, PAD + (m.r[1] + m.r[3] + 1) / 2 * CELL); } });
            c.stroke(); c.restore();
          }
        }
        for (let wi = 0; wi < 6; wi++) {
          let xy = sl.wp[wi]; if (!xy) continue;
          const wa = D.wanim[wi];
          let x = xy[0], y = xy[1], lift = 0;
          if (wa && wa.from) {
            const p = clamp((t - wa.t0) / wa.dur, 0, 1);
            if (t < wa.t0) { x = wa.from[0]; y = wa.from[1]; } else if (p < 1) { const e = easeIO(p); x = lerp(wa.from[0], xy[0], e); y = lerp(wa.from[1], xy[1], e); lift = Math.sin(p * Math.PI) * 20; } else delete D.wanim[wi];
          } else if (wa) delete D.wanim[wi];
          D.wepXY[wi] = [x, y];
          const im = clImg(6 + wi);
          c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(x, y + 9, 9, 3.2, 0, 0, TAU); c.fill();
          if (im.complete && im.naturalWidth) c.drawImage(im, x - 12, y - 12 - lift, 24, 24);
        }
        const order = [0, 1, 2, 3, 4, 5].map(ch => {
          const a = D.anim[ch], ap = a ? animPos(a, t) : null;
          if (a && !ap) delete D.anim[ch];
          const xy = ap ? [ap.x, ap.y] : posXY(V, sl, ch);
          if (a && ap && a.kind === 'step' && ap.step !== a.last) { a.last = ap.step; sfx.step(); }
          D.tokXY[ch] = xy;
          return { ch, x: xy[0], y: xy[1], lift: ap ? ap.lift : 0 };
        }).sort((a, b) => a.y - b.y);
        const turnCh = V.over ? -1 : V.seats[V.turn].ch;
        order.forEach(o => {
          const inRoom = V.pawn[o.ch] >= 1000;
          const R = inRoom ? CELL * .36 : CELL * .4;
          if (o.ch === turnCh) {
            c.save(); c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.globalAlpha = .55 + pulse * .45;
            c.beginPath(); c.ellipse(o.x, o.y + R * .95, R * (1.2 + pulse * .25), R * .5, 0, 0, TAU); c.stroke(); c.restore();
          }
          clPawn(c, o.x, o.y - R * .1, R, o.ch, o.lift);
          const si = V.seats.findIndex(s => s.ch === o.ch);
          if (si === V.me) {
            c.save(); c.font = '900 9px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.8)'; c.lineWidth = 3;
            c.strokeText('YOU', o.x, o.y - R * 1.7 - o.lift); c.fillText('YOU', o.x, o.y - R * 1.7 - o.lift); c.restore();
          } else if (si >= 0 && !V.seats[si].alive) {
            c.save(); c.strokeStyle = '#c8332a'; c.lineWidth = 3; c.beginPath(); c.moveTo(o.x - 7, o.y - 9); c.lineTo(o.x + 7, o.y + 5); c.moveTo(o.x + 7, o.y - 9); c.lineTo(o.x - 7, o.y + 5); c.stroke(); c.restore();
          }
        });
        const cx = PAD + 11.5 * CELL, cy = PAD + 10.6 * CELL;
        if (D.dice.on || V.roll) {
          const el = t - D.dice.t0, roll = el < 900;
          let a = D.dice.a, b = D.dice.b;
          if (!D.dice.on && V.roll) { a = V.dice[0] || 1; b = V.dice[1] || 1; }
          let ox = 0, oy = 0, r1 = 0, r2 = 0;
          if (roll && D.dice.on) {
            if (el < 780) { a = 1 + (Math.floor(t / 70) % 6); b = 1 + (Math.floor(t / 55 + 2) % 6); }
            const k = 1 - el / 900;
            ox = Math.sin(el / 40) * 5 * k; oy = -Math.abs(Math.sin(el / 120)) * 26 * k; r1 = Math.sin(el / 60) * .8 * k; r2 = -Math.sin(el / 70) * .8 * k;
          }
          clDie(c, cx - 26 + ox, cy + oy, 40, a, r1); clDie(c, cx + 26 - ox, cy + oy, 40, b, r2);
          if (!roll && V.ph !== 'start') { c.save(); c.font = '900 13px Georgia,serif'; c.textAlign = 'center'; c.fillStyle = '#e9cf88'; c.shadowColor = '#000'; c.shadowBlur = 4; c.fillText(`${sg(V.seats[V.turn].ch).s} rolled ${a + b}`, cx, cy + 36); c.restore(); }
        }
      }
      api.interval(saveHost, 1000);
      window.addEventListener('pagehide', saveHost);
      api.loop((dt, t) => frame(performance.now()));
      renderSide();
      if (api.net.invite) startOnline(); else showMenu();
      root._cl = { M, D, opt, CELL, PAD, act, T: { clBot, clKnow, clReach, clSample, clView, clAct } };
      return { destroy() { window.removeEventListener('pagehide', saveHost); M.tok++; M.pt++; if (killNet) killNet(); } };
    }
  });

  (() => {
    const s = 10.4, bx = 18, by = 20;
    let b = `<rect x="${bx - 4}" y="${by - 4}" width="${24 * s + 8}" height="${25 * s + 8}" rx="6" fill="#6e4122" stroke="#d4a94a" stroke-width="2"/><rect x="${bx}" y="${by}" width="${24 * s}" height="${25 * s}" fill="#e9d9aa"/>`;
    CL_RM.forEach(m => { b += `<rect x="${bx + m.r[0] * s}" y="${by + m.r[1] * s}" width="${(m.r[2] - m.r[0] + 1) * s}" height="${(m.r[3] - m.r[1] + 1) * s}" fill="${m.col}" stroke="#2d1a0a" stroke-width="1.6"/>`; });
    b += `<rect x="${bx + 9 * s}" y="${by + 8 * s}" width="${6 * s}" height="${7 * s}" fill="#1c2436" stroke="#d4a94a" stroke-width="1.4"/><rect x="${bx + 10.3 * s}" y="${by + 10.6 * s}" width="${3.4 * s}" height="${2.2 * s}" rx="1" fill="#f4ecd2"/><circle cx="${bx + 12 * s}" cy="${by + 11.8 * s}" r="${.6 * s}" fill="#b3282a"/>`;
    CL_SUS.forEach(p => { b += `<circle cx="${bx + (p.st[0] + .5) * s}" cy="${by + (p.st[1] + .5) * s}" r="${s * .62}" fill="${p.c}" stroke="${p.d}" stroke-width="1.4"/>`; });
    Ameplay.covers['clue'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="clc-b" cx=".7" cy=".4" r=".9"><stop offset="0" stop-color="#4a1520"/><stop offset="1" stop-color="#170608"/></radialGradient><radialGradient id="clc-g" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#e8f4ff" stop-opacity=".85"/><stop offset="1" stop-color="#8fb4d8" stop-opacity=".35"/></radialGradient></defs><rect width="400" height="300" fill="url(#clc-b)"/>${b}<g transform="translate(305 128)"><circle r="62" fill="url(#clc-g)" stroke="#d4a94a" stroke-width="9"/><circle r="62" fill="none" stroke="#6e4122" stroke-width="3" transform="scale(1.08)"/><path d="M44 44L92 92" stroke="#6e4122" stroke-width="17" stroke-linecap="round"/><path d="M44 44L92 92" stroke="#d4a94a" stroke-width="5" stroke-linecap="round"/><svg x="-34" y="-36" width="68" height="68" viewBox="0 0 40 40">${CL_ICO[0](CL_SUS[0])}</svg><path d="M-40-30a52 52 0 0 1 40-24" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/></g><svg x="262" y="214" width="46" height="46" viewBox="0 0 40 40">${CL_WICO[1]}</svg><svg x="318" y="226" width="42" height="42" viewBox="0 0 40 40">${CL_WICO[4]}</svg></svg>`;
  })();

})();
