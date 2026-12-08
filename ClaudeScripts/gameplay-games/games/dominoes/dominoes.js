(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FONT = 'Nunito, "Arial Rounded MT Bold", system-ui, sans-serif';
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeIO = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const rint = (n, R = Math.random) => Math.floor(R() * n);
  const shuffle = (a, R = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = rint(i + 1, R); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const NAMES = ['Maya', 'Leo', 'Nora', 'Theo', 'Iris', 'Kai', 'Zoe', 'Finn', 'Ada', 'Otto', 'Luna', 'Remy', 'Sasha', 'Milo', 'Vera', 'Jules'];
  const SEAT = ['#f4c542', '#ff7a6b', '#49c9bd', '#9d8cff', '#6ec26a', '#ff9f43'];
  const now = () => performance.now();

  const ICON = {
    menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    help: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.6 2.4c-.8.4-1.1.9-1.1 1.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>',
    hint: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
    undo: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>'
  };

  function audioKit(api) {
    let ac = null, nb = null;
    const ctx = () => {
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; }
    };
    const tone = (f, d, type, vol, f2, delay = 0) => {
      if (api.muted) return;
      const c = ctx(); if (!c) return;
      try {
        const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.setValueAtTime(f, t);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
        g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .03);
      } catch (e) {}
    };
    const noise = (d, vol, freq, q, delay = 0) => {
      if (api.muted) return;
      const c = ctx(); if (!c) return;
      try {
        if (!nb) { nb = c.createBuffer(1, c.sampleRate * .3, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
        const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = nb; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
        s.connect(f).connect(g).connect(c.destination); s.start(t, Math.random() * .1); s.stop(t + d + .02);
      } catch (e) {}
    };
    const K = {
      clack(v = 1) { noise(.05, .5 * v, 1500 + Math.random() * 700, 2.2); tone(190 + Math.random() * 40, .07, 'triangle', .16 * v, 90); },
      slide() { noise(.12, .12, 900, 1.2); },
      die(v = 1) { noise(.04, .42 * v, 2300 + Math.random() * 900, 3.4); tone(520 + Math.random() * 160, .035, 'square', .03 * v, 260); },
      rattle(n = 9) { for (let i = 0; i < n; i++) noise(.035, .28, 1800 + Math.random() * 1600, 2.8, i * .055 + Math.random() * .02); },
      tick() { tone(1500, .03, 'square', .02, 1100); },
      peg() { noise(.03, .3, 1100, 2); tone(300, .06, 'sine', .08, 160); },
      pop() { tone(880, .06, 'sine', .06, 440); },
      good() { tone(660, .1, 'sine', .07, 990); },
      bad() { tone(220, .18, 'triangle', .08, 120); },
      pass() { tone(330, .12, 'sine', .06, 250); tone(250, .16, 'sine', .05, 190, .1); },
      score(n = 1) { for (let i = 0; i < Math.min(4, n); i++) tone(660 + i * 165, .16, 'sine', .08, 0, i * .07); },
      win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .24, 'triangle', .09, 0, i * .11)); },
      lose() { [392, 330, 262].forEach((f, i) => tone(f, .26, 'sine', .08, 0, i * .14)); },
      close() { try { if (ac) ac.close(); } catch (e) {} }
    };
    return K;
  }

  function Pane(host) {
    const el = document.createElement('div');
    el.className = 'gx-pane'; el.hidden = true; host.append(el);
    let cb = null, kind = '';
    el.addEventListener('click', ev => {
      const b = ev.target.closest('[data-a]');
      if (!b || !cb) return;
      ev.stopPropagation();
      cb(b.dataset.a, b, ev);
    });
    return {
      el,
      get open() { return !el.hidden; },
      get kind() { return kind; },
      show(k, html, fn, cls = '') { kind = k; cb = fn; el.className = 'gx-pane ' + cls; el.innerHTML = html; el.hidden = false; el.scrollTop = 0; },
      hide() { el.hidden = true; kind = ''; cb = null; el.innerHTML = ''; }
    };
  }

  const seg = (k, opts, cur) => `<div class="gx-seg">${opts.map(([v, l]) => `<button data-a="set:${k}:${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const row = (label, hint, ctl) => `<div class="gx-opt"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span>${ctl}</div>`;
  const parseV = v => v === 'true' ? true : v === 'false' ? false : /^-?\d+(\.\d+)?$/.test(v) ? +v : v;

  const svGet = (id, code) => { try { const x = JSON.parse(sessionStorage.getItem('gameplay:sv-' + id) || 'null'); return x && x.code === code && Date.now() - x.at < 432e5 ? x.o : null; } catch (e) { return null; } };
  const svPut = (id, code, o) => { try { sessionStorage.setItem('gameplay:sv-' + id, JSON.stringify({ code, at: Date.now(), o })); } catch (e) {} };
  const svDel = id => { try { sessionStorage.removeItem('gameplay:sv-' + id); } catch (e) {} };
  function svMap(sv, players) {
    const used = {}, map = {};
    for (const g of players.slice(1)) {
      const q = sv.human.findIndex((h, i) => i > 0 && h && !used[i] && sv.names[i] === g.name);
      if (q < 0) return null;
      used[q] = 1; map[q] = g;
    }
    return map;
  }
  const svAsk = (pane, txt, fn) => pane.show('resume', `<div class="gx-box"><p class="gx-kick">Online</p><h3>Game in progress</h3><p>${txt}</p><button class="gx-big" data-a="go">Resume game</button><button class="gx-big alt" data-a="new">New game</button><button class="gx-big red" data-a="leave">Leave</button></div>`, fn);

  function hookNet(api, h) {
    const n = api.net;
    n.on('data', h.data);
    n.on('leave', p => h.leave && h.leave(p));
    n.on('rejoin', p => h.rejoin && h.rejoin(p));
    n.on('lobby', () => h.lobby && h.lobby());
    n.on('close', r => h.close && h.close(r));
  }

  const baseCss = (id, acc) => `
.gm-${id}{gap:0;--gx-acc:${acc};--gx-ink:#f4f1e6}
.gm-${id} [hidden]{display:none!important}
.gm-${id} *{box-sizing:border-box}
.gm-${id} .gx-ui{position:absolute;inset:0;pointer-events:none;font-family:var(--sans);color:var(--gx-ink)}
.gm-${id} .gx-ui button,.gm-${id} .gx-pane button{font-family:var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.gm-${id} .gx-top{position:absolute;left:8px;right:8px;top:8px;display:flex;align-items:center;gap:8px;pointer-events:none}
.gm-${id} .gx-ico{pointer-events:auto;width:42px;height:42px;border-radius:14px;border:2px solid rgba(255,255,255,.2);background:rgba(10,14,12,.42);color:#fff;display:grid;place-items:center;padding:0;flex:none;transition:background .2s,transform .15s}
.gm-${id} .gx-ico:hover{background:rgba(10,14,12,.62)}
.gm-${id} .gx-ico:active{transform:scale(.94)}
.gm-${id} .gx-ico:disabled{opacity:.35;pointer-events:none}
.gm-${id} .gx-ico.on{background:var(--gx-acc);border-color:#fff;color:#1b1b1f}
.gm-${id} .gx-stat{flex:1;min-width:0;text-align:center;font:800 14px/1.25 var(--sans);text-shadow:0 1px 3px rgba(0,0,0,.6);pointer-events:none}
.gm-${id} .gx-stat b{color:var(--gx-acc)}
.gm-${id} .gx-net{position:absolute;right:8px;bottom:8px;display:flex;align-items:center;gap:6px;padding:4px 9px;border-radius:12px;background:rgba(0,0,0,.4);font:800 11px var(--sans);color:#fff;pointer-events:none}
.gm-${id} .gx-net i{width:8px;height:8px;border-radius:50%;background:#5be27a}
.gm-${id} .gx-net.bad i{background:#ff5b4b}
.gm-${id} .gx-pane{position:absolute;inset:0;z-index:6;display:flex;align-items:flex-start;justify-content:center;padding:12px;pointer-events:auto;background:rgba(5,12,9,.62);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);overflow:auto;touch-action:pan-y;border-radius:inherit}
.gm-${id} .gx-pane.clear{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none}
.gm-${id} .gx-box{width:100%;max-width:420px;margin:auto;background:linear-gradient(#2a3552,#171e33);border:3px solid rgba(255,255,255,.15);border-radius:22px;padding:16px 16px 14px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.5);animation:gx-in .32s cubic-bezier(.2,1.4,.4,1);color:#fff}
.gm-${id} .gx-box.wide{max-width:600px}
.gm-${id} .gx-box.warm{background:linear-gradient(#4a3a2a,#2a2016)}
@keyframes gx-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
.gm-${id} .gx-box h3{margin:2px 0 8px;font:900 24px var(--sans);letter-spacing:.2px}
.gm-${id} .gx-box p{margin:6px 0;font:700 14px/1.4 var(--sans);color:rgba(255,255,255,.86)}
.gm-${id} .gx-kick{font:900 11px var(--sans)!important;letter-spacing:1.4px;text-transform:uppercase;color:var(--gx-acc)!important;margin:0 0 2px!important}
.gm-${id} .gx-big{display:block;width:100%;min-height:52px;margin:8px 0;border:0;border-radius:16px;color:#14110a;font:900 19px/1.05 var(--sans);padding:6px 10px;background:var(--gx-acc);box-shadow:inset 0 -5px 0 rgba(0,0,0,.2),0 6px 14px rgba(0,0,0,.3);transition:transform .15s,filter .2s}
.gm-${id} .gx-big:hover{filter:brightness(1.08)}
.gm-${id} .gx-big:active{transform:translateY(2px)}
.gm-${id} .gx-big small{display:block;font:800 12px var(--sans);opacity:.75;margin-top:2px}
.gm-${id} .gx-big.alt{background:linear-gradient(#5b6a92,#3d4a6e);color:#fff}
.gm-${id} .gx-big.red{background:linear-gradient(#ff6a5a,#d12a1d);color:#fff}
.gm-${id} .gx-big:disabled{opacity:.4;pointer-events:none}
.gm-${id} .gx-sm{min-height:42px;padding:0 14px;border-radius:13px;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;font:800 14px var(--sans);margin:4px}
.gm-${id} .gx-sm:hover{background:rgba(255,255,255,.18)}
.gm-${id} .gx-row{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
.gm-${id} .gx-opt{display:flex;align-items:center;gap:10px;margin:7px 0;text-align:left}
.gm-${id} .gx-opt>span{flex:0 0 33%;font:800 13px/1.2 var(--sans);color:rgba(255,255,255,.88)}
.gm-${id} .gx-opt>span small{display:block;font:700 11px/1.25 var(--sans);color:rgba(255,255,255,.5);margin-top:2px}
.gm-${id} .gx-seg{flex:1;display:flex;gap:4px;flex-wrap:wrap}
.gm-${id} .gx-seg button{flex:1;min-width:46px;min-height:38px;border-radius:11px;border:2px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font:900 13px var(--sans);padding:0 5px}
.gm-${id} .gx-seg button.on{background:var(--gx-acc);border-color:#fff;color:#1b1b1f}
.gm-${id} .gx-sec{margin:12px 0 2px!important;text-align:left;font:900 11px var(--sans)!important;letter-spacing:1.3px;text-transform:uppercase;color:var(--gx-acc)!important}
.gm-${id} .gx-tbl{width:100%;border-collapse:collapse;margin:8px 0;font:800 14px var(--sans)}
.gm-${id} .gx-tbl td,.gm-${id} .gx-tbl th{padding:6px 5px;border-bottom:1px solid rgba(255,255,255,.1);text-align:right}
.gm-${id} .gx-tbl th{font:900 11px var(--sans);letter-spacing:.8px;text-transform:uppercase;color:rgba(255,255,255,.55)}
.gm-${id} .gx-tbl td:first-child,.gm-${id} .gx-tbl th:first-child{text-align:left}
.gm-${id} .gx-tbl tr.win td{color:var(--gx-acc)}
.gm-${id} .gx-tbl i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px;vertical-align:-1px;border:2px solid #fff}
.gm-${id} .gx-rules{text-align:left}
.gm-${id} .gx-rules p{font:700 13px/1.45 var(--sans)!important;margin:7px 0!important}
.gm-${id} .gx-rules h4{margin:12px 0 2px;font:900 12px var(--sans);letter-spacing:1.2px;text-transform:uppercase;color:var(--gx-acc)}
.gm-${id} .gx-rules kbd{background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:5px;padding:0 5px;font:800 12px var(--sans)}
@media (min-width:640px){.gm-${id} .gx-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 22px}.gm-${id} .gx-grid .gx-opt>span{flex-basis:38%}}
@media (max-width:520px){.gm-${id} .gx-opt{flex-direction:column;align-items:stretch;gap:4px}.gm-${id} .gx-opt>span{flex:none}.gm-${id} .gx-box{padding:14px 12px 12px}.gm-${id} .gx-box h3{font-size:21px}}
`;

  const dmTiles = n => { const t = []; for (let a = 0; a <= n; a++) for (let b = a; b <= n; b++) t.push([a, b]); return t; };
  const DM_T = { 6: dmTiles(6), 9: dmTiles(9) };
  const DM_HAND = {
    6: { draw: { 2: 7, 3: 5, 4: 5 }, block: { 2: 7, 3: 7, 4: 6 }, fives: { 2: 7, 3: 5, 4: 5 } },
    9: { draw: { 2: 11, 3: 9, 4: 8 }, block: { 2: 11, 3: 11, 4: 9 }, fives: { 2: 11, 3: 9, 4: 8 } }
  };
  const DM_MODES = { draw: 'Draw', block: 'Block', fives: 'All Fives' };
  const dmW = (s, id) => s.T[id][0] + s.T[id][1];
  const round5 = v => Math.round(v / 5) * 5;

  function dmCreate(o) {
    return {
      n: o.n, set: o.set, mode: o.mode, spin: !!o.spin, target: o.target || 0, T: DM_T[o.set],
      hands: [], yard: [], arms: [], placed: [], center: null, spinner: null, scores: Array(o.n).fill(0),
      turn: 0, phase: 'idle', round: 0, passes: 0, lack: Array(o.n).fill(0), last: -1, starter: 0, forced: -1, over: false, champ: -1
    };
  }

  function dmClone(s) {
    return {
      n: s.n, set: s.set, mode: s.mode, spin: s.spin, target: s.target, T: s.T,
      hands: s.hands.map(h => h.slice()), yard: s.yard.slice(), arms: s.arms.map(a => Object.assign({}, a)),
      placed: s.placed.slice(), center: s.center, spinner: s.spinner ? Object.assign({}, s.spinner) : null,
      scores: s.scores.slice(), turn: s.turn, phase: s.phase, round: s.round, passes: s.passes, lack: s.lack.slice(),
      last: s.last, starter: s.starter, forced: s.forced, over: s.over, champ: s.champ
    };
  }

  function dmLite(s) {
    return { T: s.T, spin: s.spin, arms: s.arms.map(a => Object.assign({}, a)), spinner: s.spinner ? Object.assign({}, s.spinner) : null, center: s.center, placed: { length: s.placed.length } };
  }

  function dmPut(s, id, arm) {
    const [a, b] = s.T[id], dbl = a === b;
    let inV, outV, sp = false;
    if (arm < 0) {
      inV = a; outV = b;
      s.arms = [{ end: a, n: 0, dbl, open: true, side: false }, { end: b, n: 0, dbl, open: true, side: false }];
      s.center = { id, a, b };
      if (s.spin && dbl) {
        s.spinner = { arm: -1, n0: 0 }; sp = true;
        s.arms.push({ end: a, n: 0, dbl: false, open: false, side: true }, { end: a, n: 0, dbl: false, open: false, side: true });
      }
    } else {
      const A = s.arms[arm];
      if (a === A.end) { inV = a; outV = b; } else { inV = b; outV = a; }
      A.end = outV; A.n++; A.dbl = dbl;
      if (s.spin && !s.spinner && dbl) {
        s.spinner = { arm, n0: A.n }; sp = true;
        s.arms.push({ end: a, n: 0, dbl: false, open: false, side: true }, { end: a, n: 0, dbl: false, open: false, side: true });
      }
    }
    if (s.spinner) {
      const sp0 = s.spinner, open = sp0.arm < 0 ? s.arms[0].n > 0 && s.arms[1].n > 0 : s.arms[sp0.arm].n > sp0.n0;
      s.arms[2].open = open; s.arms[3].open = open;
    }
    return { id, arm, inV, outV, dbl, sp };
  }

  function dmEndsSum(s) {
    if (s.placed.length === 1) return s.center.a + s.center.b;
    let t = 0;
    for (const A of s.arms) {
      if (!A.open) continue;
      t += A.side && A.n === 0 ? A.end : A.dbl ? 2 * A.end : A.end;
    }
    return t;
  }

  const dmEndMask = s => { let m = 0; for (const A of s.arms) if (A.open) m |= 1 << A.end; return m; };

  const dmMoves = (s, p) => dmMovesH(s, s.hands[p]);
  function dmMovesH(s, h) {
    const out = [];
    if (!s.placed.length) {
      for (const id of h) if (s.forced < 0 || id === s.forced) out.push({ id, arm: -1 });
      return out;
    }
    for (const id of h) {
      const [a, b] = s.T[id];
      for (let i = 0; i < s.arms.length; i++) {
        const A = s.arms[i];
        if (A.open && (a === A.end || b === A.end)) out.push({ id, arm: i });
      }
    }
    return out;
  }

  const dmCanDraw = s => s.mode !== 'block' && s.yard.length > 0;
  const P = (ev, e) => { if (ev) ev.push(e); };

  function dmDeal(s, R, ev) {
    const N = s.T.length, ids = shuffle(Array.from({ length: N }, (_, i) => i), R), per = DM_HAND[s.set][s.mode][s.n];
    s.hands = []; for (let p = 0; p < s.n; p++) s.hands.push(ids.splice(0, per));
    s.yard = ids; s.placed = []; s.arms = []; s.center = null; s.spinner = null; s.passes = 0; s.lack = Array(s.n).fill(0);
    s.round++; s.forced = -1; s.phase = 'play';
    let st = -1;
    if (s.round === 1) {
      for (let v = s.set; v >= 0 && st < 0; v--) {
        const id = s.T.findIndex(t => t[0] === v && t[1] === v);
        for (let p = 0; p < s.n; p++) if (s.hands[p].includes(id)) { st = p; s.forced = id; break; }
      }
      if (st < 0) {
        let best = -1, bp = 0, bid = -1;
        for (let p = 0; p < s.n; p++) for (const id of s.hands[p]) { const sc = dmW(s, id) * 100 + Math.max(...s.T[id]); if (sc > best) { best = sc; bp = p; bid = id; } }
        st = bp; s.forced = bid;
      }
    } else st = s.last >= 0 ? s.last : (s.starter + 1) % s.n;
    s.starter = st; s.turn = st;
    P(ev, { k: 'deal', round: s.round, starter: st, hands: s.hands.map(h => h.slice()), yardN: s.yard.length, forced: s.forced });
    dmSettle(s, ev);
  }

  function dmSettle(s, ev) {
    while (s.phase === 'play') {
      const p = s.turn;
      if (dmMoves(s, p).length) { P(ev, { k: 'turn', p, need: 'move' }); return; }
      s.lack[p] |= dmEndMask(s);
      if (dmCanDraw(s)) { P(ev, { k: 'turn', p, need: 'draw' }); return; }
      P(ev, { k: 'pass', p }); s.passes++;
      if (s.passes >= s.n) { dmEnd(s, -1, true, ev); return; }
      s.turn = (p + 1) % s.n;
    }
  }

  function dmDraw(s, p, ev) {
    if (s.phase !== 'play' || s.turn !== p || !dmCanDraw(s) || dmMoves(s, p).length) return false;
    const id = s.yard.pop();
    s.hands[p].push(id);
    P(ev, { k: 'draw', p, id, yardN: s.yard.length });
    dmSettle(s, ev);
    return true;
  }

  function dmPlay(s, p, id, arm, ev) {
    if (s.phase !== 'play' || s.turn !== p) return false;
    if (!dmMoves(s, p).some(m => m.id === id && m.arm === arm)) return false;
    const h = s.hands[p]; h.splice(h.indexOf(id), 1);
    const rec = dmPut(s, id, arm);
    rec.p = p;
    s.placed.push(rec);
    s.passes = 0; s.forced = -1;
    const e = { k: 'play', p, rec };
    P(ev, e);
    if (s.mode === 'fives') {
      const sum = dmEndsSum(s);
      if (sum > 0 && sum % 5 === 0) { s.scores[p] += sum; P(ev, { k: 'score', p, pts: sum, why: 'ends', scores: s.scores.slice() }); }
    }
    if (!h.length) { dmEnd(s, p, false, ev); return true; }
    s.turn = (p + 1) % s.n;
    dmSettle(s, ev);
    return true;
  }

  function dmEnd(s, w, blocked, ev) {
    const tot = s.hands.map(h => h.reduce((a, id) => a + dmW(s, id), 0)), sum = tot.reduce((a, b) => a + b, 0);
    let pts = 0, win = w;
    if (blocked) {
      const mn = Math.min(...tot), lows = tot.map((t, i) => t === mn ? i : -1).filter(i => i >= 0);
      if (lows.length === 1) { win = lows[0]; pts = Math.max(0, sum - tot[win] - tot[win]); } else win = -1;
    } else pts = sum;
    if (s.mode === 'fives') pts = round5(pts);
    if (win >= 0) s.scores[win] += pts;
    s.last = win >= 0 ? win : s.last;
    s.phase = 'end';
    if (s.target) {
      const mx = Math.max(...s.scores);
      if (mx >= s.target) { s.over = true; s.champ = s.scores.indexOf(mx); s.phase = 'over'; }
    }
    P(ev, { k: 'end', w: win, pts, blocked, hands: s.hands.map(h => h.slice()), tot, scores: s.scores.slice(), over: s.over, champ: s.champ, round: s.round });
  }

  function dmView(s, q) {
    return {
      n: s.n, set: s.set, mode: s.mode, spin: s.spin, target: s.target, round: s.round, turn: s.turn, phase: s.phase,
      hand: s.hands[q].slice(), counts: s.hands.map(h => h.length), yardN: s.yard.length, placed: s.placed.map(r => Object.assign({}, r)),
      arms: s.arms.map(a => Object.assign({}, a)), spinner: s.spinner ? Object.assign({}, s.spinner) : null, center: s.center,
      scores: s.scores.slice(), forced: s.forced, over: s.over, champ: s.champ, need: s.phase === 'play' ? (dmMoves(s, s.turn).length ? 'move' : 'draw') : '',
      last: s.last
    };
  }

  function dmFilter(e, q, s) {
    if (e.k === 'draw' && e.p !== q) return { k: 'draw', p: e.p, yardN: e.yardN };
    if (e.k === 'deal') return { k: 'deal', round: e.round, starter: e.starter, hand: e.hands[q], counts: e.hands.map(h => h.length), yardN: e.yardN, forced: e.forced };
    return e;
  }

  const DMW = {
    Easy: { pts: 2, heavy: .15, dbl: .5, mob: .2, hold: .1, opp: .3, lack: .3, risk: .3, noise: 5 },
    Normal: { pts: 3, heavy: .55, dbl: 2.2, mob: .9, hold: .45, opp: 1.8, lack: 2.2, risk: 1.5, noise: .6 },
    Hard: { pts: 3, heavy: .55, dbl: 2.2, mob: .9, hold: .45, opp: 1.8, lack: 2.2, risk: 1.5, noise: .05 }
  };

  function dmUnseen(s, p) {
    const seen = new Set(s.hands[p]);
    for (const r of s.placed) seen.add(r.id);
    const out = [];
    for (let i = 0; i < s.T.length; i++) if (!seen.has(i)) out.push(i);
    return out;
  }

  function dmPick(s, p, lvl, R = Math.random) {
    const moves = dmMoves(s, p);
    if (moves.length <= 1) return moves[0] || null;
    const w = DMW[lvl] || DMW.Normal, fives = s.mode === 'fives';
    const uns = dmUnseen(s, p), cnt = Array(s.set + 1).fill(0);
    for (const id of uns) { const [a, b] = s.T[id]; cnt[a]++; if (b !== a) cnt[b]++; }
    let oppLack = 0;
    for (let q = 0; q < s.n; q++) if (q !== p) oppLack |= s.lack[q];
    const scored = moves.map(m => {
      const ls = dmLite(s), [a, b] = s.T[m.id];
      dmPut(ls, m.id, m.arm); ls.placed.length++;
      const sum = dmEndsSum(ls);
      let v = 0;
      if (fives && sum > 0 && sum % 5 === 0) v += sum * w.pts;
      v += (a + b) * w.heavy * (s.mode === 'fives' ? .6 : 1);
      if (a === b) v += w.dbl + (s.spin && !s.spinner ? 2 : 0);
      const ends = [];
      for (const A of ls.arms) if (A.open) ends.push(A.end);
      const rest = s.hands[p].filter(x => x !== m.id);
      let mob = 0, hold = 0;
      for (const r of rest) {
        const [x, y] = s.T[r];
        let ok = false;
        for (const e of ends) if (x === e || y === e) { hold++; ok = true; }
        if (ok) mob++;
      }
      v += mob * w.mob + hold * w.hold;
      let blk = 0, risk = 0;
      const ut = Math.max(1, uns.length);
      for (const e of ends) {
        blk += cnt[e] / ut;
        if (oppLack & (1 << e)) v += w.lack;
        if (fives) {
          for (const id of uns) {
            const [x, y] = s.T[id];
            if (x !== e && y !== e) continue;
            const o = x === e ? y : x, ns = sum - e + o + (x === y ? e : 0);
            if (ns > 0 && ns % 5 === 0) risk += ns / ut;
          }
        }
      }
      v -= blk * w.opp * 3;
      v -= risk * w.risk * (s.n > 2 ? .6 : 1);
      if (!rest.length) v += 1000;
      v += (R() - .5) * w.noise * 4;
      return { m, v };
    });
    scored.sort((x, y) => y.v - x.v);
    if (lvl !== 'Hard' || scored.length < 2) return scored[0].m;
    return dmMC(s, p, scored.slice(0, 6).map(x => x.m), uns, R);
  }

  function dmQuick(s, p, R) {
    const moves = dmMoves(s, p);
    if (!moves.length) return null;
    if (moves.length === 1) return moves[0];
    const fives = s.mode === 'fives';
    let best = null, bv = -1e9;
    for (const m of moves) {
      let v = dmW(s, m.id) * .5 + (s.T[m.id][0] === s.T[m.id][1] ? 2 : 0) + R() * .4;
      if (fives) {
        const ls = dmLite(s); dmPut(ls, m.id, m.arm); ls.placed.length++;
        const sum = dmEndsSum(ls);
        if (sum > 0 && sum % 5 === 0) v += sum * 3;
      }
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  }

  function dmRoll(sim, R) {
    for (let guard = 0; guard < 120 && sim.phase === 'play'; guard++) {
      const p = sim.turn, m = dmQuick(sim, p, R);
      if (m) dmPlay(sim, p, m.id, m.arm, null);
      else if (!dmDraw(sim, p, null)) break;
    }
    return sim;
  }

  function dmMC(s, p, cands, uns, R) {
    const K = 64, opp = [];
    for (let q = 0; q < s.n; q++) if (q !== p) opp.push(q);
    const tot = cands.map(() => 0);
    for (let k = 0; k < K; k++) {
      const pool = shuffle(uns.slice(), R), hands = [];
      for (let q = 0; q < s.n; q++) hands[q] = q === p ? s.hands[p].slice() : [];
      for (const q of opp) {
        const need = s.hands[q].length, lk = s.lack[q];
        const okp = [], rest = [];
        for (const id of pool) { const [a, b] = s.T[id]; ((lk & (1 << a)) || (lk & (1 << b)) ? rest : okp).push(id); }
        const take = okp.splice(0, need);
        if (take.length < need) take.push(...rest.splice(0, need - take.length));
        hands[q] = take;
        pool.length = 0; pool.push(...okp, ...rest);
      }
      const yard = pool;
      cands.forEach((m, i) => {
        const sim = dmClone(s);
        sim.hands = hands.map(h => h.slice()); sim.yard = yard.slice();
        const base = sim.scores.slice();
        dmPlay(sim, p, m.id, m.arm, null);
        dmRoll(sim, R);
        let d = sim.scores[p] - base[p], o = 0;
        for (const q of opp) o += sim.scores[q] - base[q];
        tot[i] += d - o / opp.length;
      });
    }
    let bi = 0;
    for (let i = 1; i < cands.length; i++) if (tot[i] > tot[bi]) bi = i;
    return cands[bi];
  }

  const DM_PIPS = [
    [], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
    [[-1, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]],
    [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]],
    [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
  ];

  function dmPipHalf(c, v, cx, W) {
    const step = W * .27, rad = W * (v > 6 ? .082 : .1);
    for (const [u, w] of DM_PIPS[v]) {
      const px = cx + u * step, py = w * step;
      c.fillStyle = '#14161a'; c.beginPath(); c.arc(px, py, rad, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(px - rad * .3, py - rad * .3, rad * .45, 0, TAU); c.fill();
    }
  }

  function dmTile(c, x, y, ang, L, a, b, o) {
    o = o || {};
    const W = L / 2, r = W * .17;
    c.save(); c.translate(x, y); c.rotate(ang);
    if (o.alpha != null) c.globalAlpha = o.alpha;
    if (!o.noShadow) {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.roundRect(-L / 2 + W * .05, -W / 2 + W * .09, L, W, r); c.fill();
    }
    c.beginPath(); c.roundRect(-L / 2, -W / 2, L, W, r);
    const g = c.createLinearGradient(0, -W / 2, 0, W / 2);
    if (o.back) { g.addColorStop(0, '#3a4a4a'); g.addColorStop(.5, '#26332f'); g.addColorStop(1, '#161f1d'); }
    else if (o.dim) { g.addColorStop(0, '#cbc5b0'); g.addColorStop(1, '#a9a28a'); }
    else { g.addColorStop(0, '#fffdf3'); g.addColorStop(.5, '#f4edd4'); g.addColorStop(1, '#dccfa9'); }
    c.fillStyle = g; c.fill();
    c.lineWidth = Math.max(1, W * .05); c.strokeStyle = o.back ? '#0a0e0d' : '#9d8f68'; c.stroke();
    c.beginPath(); c.roundRect(-L / 2 + W * .07, -W / 2 + W * .07, L - W * .14, W - W * .14, r * .6);
    c.strokeStyle = o.back ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, W * .035); c.stroke();
    if (o.back) {
      c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(0, 0, W * .09, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-W * .02, -W * .025, W * .035, 0, TAU); c.fill();
    } else {
      c.strokeStyle = '#8c7d57'; c.lineWidth = Math.max(1, W * .045);
      c.beginPath(); c.moveTo(0, -W * .36); c.lineTo(0, W * .36); c.stroke();
      c.fillStyle = '#c9a24a'; c.beginPath(); c.arc(0, 0, W * .06, 0, TAU); c.fill();
      dmPipHalf(c, a, -L / 4, W); dmPipHalf(c, b, L / 4, W);
    }
    if (o.glow) {
      c.beginPath(); c.roundRect(-L / 2 - W * .04, -W / 2 - W * .04, L + W * .08, W + W * .08, r * 1.2);
      c.strokeStyle = o.glow; c.lineWidth = W * .1; c.stroke();
    }
    c.restore();
  }

  function dmTry(placed, R, L, force) {
    const Wd = L / 2, D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]], rects = [], tiles = [], arms = [];
    const cx = (R.x0 + R.x1) / 2, cy = (R.y0 + R.y1) / 2;
    const fits = (x, y, hw, hh, relax) => {
      const m = relax ? L * .6 : 0;
      if (x - hw < R.x0 - m || x + hw > R.x1 + m || y - hh < R.y0 - m || y + hh > R.y1 + m) return false;
      for (const r of rects) if (Math.abs(x - r.x) < hw + r.hw - 2 && Math.abs(y - r.y) < hh + r.hh - 2) return false;
      return true;
    };
    const cand = (st, dbl, turn) => {
      const d = D4[st.d], horiz = d[0] !== 0;
      if (dbl) return { x: st.x + d[0] * Wd / 2, y: st.y + d[1] * Wd / 2, hw: horiz ? Wd / 2 : Wd, hh: horiz ? Wd : Wd / 2, ang: horiz ? Math.PI / 2 : 0, nx: st.x + d[0] * Wd, ny: st.y + d[1] * Wd, nd: st.d };
      if (!turn) return { x: st.x + d[0] * Wd, y: st.y + d[1] * Wd, hw: horiz ? Wd : Wd / 2, hh: horiz ? Wd / 2 : Wd, ang: Math.atan2(d[1], d[0]), nx: st.x + d[0] * L, ny: st.y + d[1] * L, nd: st.d };
      const nd = (st.d + turn + 4) % 4, e = D4[nd], eh = e[0] !== 0;
      const nhx = st.x + d[0] * Wd / 2, nhy = st.y + d[1] * Wd / 2;
      return { x: nhx + e[0] * Wd / 2, y: nhy + e[1] * Wd / 2, hw: eh ? Wd : Wd / 2, hh: eh ? Wd / 2 : Wd, ang: Math.atan2(e[1], e[0]), nx: nhx + e[0] * 1.5 * Wd, ny: nhy + e[1] * 1.5 * Wd, nd };
    };
    const find = (st, dbl) => {
      let c = cand(st, dbl, 0);
      if (fits(c.x, c.y, c.hw, c.hh, false)) return c;
      if (dbl) return fits(c.x, c.y, c.hw, c.hh, true) ? c : null;
      for (const t of [1, -1]) { c = cand(st, false, t); if (fits(c.x, c.y, c.hw, c.hh, false)) return c; }
      return null;
    };
    for (const rec of placed) {
      let c;
      if (rec.arm < 0) {
        const dbl = rec.dbl;
        c = { x: cx, y: cy, hw: dbl ? Wd / 2 : Wd, hh: dbl ? Wd : Wd / 2, ang: dbl ? Math.PI / 2 : 0 };
        if (dbl) { arms[0] = { x: cx - Wd / 2, y: cy, d: 2 }; arms[1] = { x: cx + Wd / 2, y: cy, d: 0 }; }
        else { arms[0] = { x: cx - Wd, y: cy, d: 2 }; arms[1] = { x: cx + Wd, y: cy, d: 0 }; }
        if (rec.sp) { arms[2] = { x: cx, y: cy - Wd, d: 3 }; arms[3] = { x: cx, y: cy + Wd, d: 1 }; }
      } else {
        const st = arms[rec.arm];
        c = find(st, rec.dbl);
        if (!c) { if (!force) return null; c = cand(st, rec.dbl, 0); }
        const d0 = st.d;
        st.x = c.nx; st.y = c.ny; st.d = c.nd;
        if (rec.sp) {
          const e1 = D4[(d0 + 1) % 4], e3 = D4[(d0 + 3) % 4];
          arms[2] = { x: c.x + e1[0] * Wd, y: c.y + e1[1] * Wd, d: (d0 + 1) % 4 };
          arms[3] = { x: c.x + e3[0] * Wd, y: c.y + e3[1] * Wd, d: (d0 + 3) % 4 };
        }
      }
      rects.push({ x: c.x, y: c.y, hw: c.hw, hh: c.hh });
      tiles.push({ rec, x: c.x, y: c.y, ang: c.ang });
    }
    return { L, tiles, arms, ghost(i, dbl) { const st = arms[i]; if (!st) return null; return find(st, dbl) || cand(st, dbl, 0); } };
  }

  function dmLayout(placed, R, L) {
    for (const k of [1, .92, .84, .76, .68, .6, .53, .47, .42]) {
      const r = dmTry(placed, R, L * k, false);
      if (r) return r;
    }
    return dmTry(placed, R, L * .42, true);
  }

  const dmRules = mode => `<div class="gx-rules">
<h4>Goal</h4><p>Empty your hand first. ${mode === 'fives' ? 'You also score during play by making the open ends add up to a multiple of five.' : 'The winner of a round scores the pips left in the other hands.'} First to the target score wins the match.</p>
<h4>Playing</h4><p>Match a tile half to a number at an open end of the line. Doubles lie across the line. A tile that fits more than one end asks where it should go.</p>
<h4>Draw</h4><p>With no playable tile you must draw from the boneyard until you can play. When it is empty you pass.</p>
<h4>Block</h4><p>No boneyard: with no playable tile you pass. If everyone passes the game is blocked and the lowest hand wins the difference.</p>
<h4>All Fives (Muggins)</h4><p>After every tile (including the first), add the open ends. A double at the end of the line counts both halves. If the total is a multiple of 5 you score it. Going out also scores the other hands rounded to the nearest 5.</p>
<h4>Spinner</h4><p>With the spinner on, the first double played can be built on at its sides as well, once both of its ends are covered, giving up to four open ends.</p>
<h4>Starting</h4><p>The highest double (or heaviest tile) starts the first round, afterwards the previous winner starts.</p>
<h4>Controls</h4><p>Tap a tile, then the glowing spot to place it (a tile with one possible spot plays at once), or drag it. <kbd>&larr;</kbd><kbd>&rarr;</kbd> pick, <kbd>Enter</kbd> play, <kbd>D</kbd> draw, <kbd>H</kbd> hint.</p></div>`;

  const dmLogo = `<svg viewBox="0 0 220 84" width="190" height="73" style="display:block;margin:2px auto 6px"><g transform="translate(46 42) rotate(-12)"><rect x="-32" y="-16" width="64" height="32" rx="6" fill="#fffbe9" stroke="#9d8f68" stroke-width="2"/><path d="M0-12V12" stroke="#8c7d57" stroke-width="2"/><g fill="#14161a"><circle cx="-22" cy="-7" r="3.3"/><circle cx="-16" cy="0" r="3.3"/><circle cx="-10" cy="7" r="3.3"/><circle cx="10" cy="-7" r="3.3"/><circle cx="22" cy="-7" r="3.3"/><circle cx="10" cy="7" r="3.3"/><circle cx="22" cy="7" r="3.3"/><circle cx="16" cy="0" r="3.3"/></g></g><g transform="translate(112 44)"><rect x="-32" y="-16" width="64" height="32" rx="6" fill="#fffbe9" stroke="#9d8f68" stroke-width="2"/><path d="M0-12V12" stroke="#8c7d57" stroke-width="2"/><g fill="#14161a"><circle cx="-16" cy="0" r="3.3"/><circle cx="16" cy="-7" r="3.3"/><circle cx="16" cy="7" r="3.3"/><circle cx="22" cy="0" r="3.3"/><circle cx="10" cy="0" r="3.3"/></g></g><g transform="translate(176 40) rotate(14)"><rect x="-32" y="-16" width="64" height="32" rx="6" fill="#fffbe9" stroke="#9d8f68" stroke-width="2"/><path d="M0-12V12" stroke="#8c7d57" stroke-width="2"/><g fill="#14161a"><circle cx="-22" cy="-7" r="3.3"/><circle cx="-10" cy="7" r="3.3"/><circle cx="-16" cy="0" r="3.3"/><circle cx="22" cy="-7" r="3.3"/><circle cx="10" cy="7" r="3.3"/><circle cx="22" cy="7" r="3.3"/><circle cx="10" cy="-7" r="3.3"/></g></g></svg>`;

  Ameplay.register({
    id: 'dominoes', engine: { dmCreate, dmDeal, dmMoves, dmPick, dmPlay, dmDraw, dmView },
    title: 'Dominoes',
    category: 'Board',
    tint: '#2f9a5f',
    blurb: 'Classic ivory tiles with Draw, Block and All Fives scoring. Double-six or double-nine, spinner, smart bots, and online play.',
    help: 'Tap a tile then the glowing spot (or drag) · tap the boneyard to draw · <kbd>&larr;</kbd><kbd>&rarr;</kbd> + <kbd>Enter</kbd> · <kbd>D</kbd> draw · <kbd>H</kbd> hint',
    better: 'high',
    format: v => v + ' pts',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="14" width="22" height="40" rx="4" transform="rotate(-14 19 34)"/><path d="M10.5 32.5l17.6-4.4" transform="rotate(-14 19 34)"/><rect x="34" y="10" width="22" height="40" rx="4" transform="rotate(10 45 30)"/><path d="M34 30h22" transform="rotate(10 45 30)"/><circle cx="16" cy="22" r="1.6" fill="currentColor"/><circle cx="23" cy="43" r="1.6" fill="currentColor"/><circle cx="41" cy="20" r="1.6" fill="currentColor"/><circle cx="49" cy="20" r="1.6" fill="currentColor"/><circle cx="45" cy="40" r="1.6" fill="currentColor"/></svg>',
    css: baseCss('dominoes', '#f4c542') + `
.gm-dominoes .dm-wrap{position:relative;max-width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(8,40,22,.35);touch-action:none;background:#0d4429}
.gm-dominoes .dm-wrap>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gm-dominoes .dm-wrap .gx-box{background:linear-gradient(#1f4a35,#0f2a1f);border-color:rgba(255,255,255,.18)}
`,
    mount(root, api) {
      const opt = Object.assign({ mode: 'draw', set: 6, n: 2, diff: 'Normal', spin: 'auto', target: 100, assist: true, wins: 0 }, api.load() || {});
      if (!DMW[opt.diff]) opt.diff = 'Normal';
      const save = () => api.save(opt);
      const au = audioKit(api);
      const wrap = document.createElement('div'); wrap.className = 'gx-wrap dm-wrap';
      const cv = document.createElement('canvas');
      const ui = document.createElement('div'); ui.className = 'gx-ui';
      ui.innerHTML = `<div class="gx-top"><button class="gx-ico" data-u="menu" aria-label="Menu" hidden>${ICON.menu}</button><div style="flex:1"></div><button class="gx-ico" data-u="hint" aria-label="Hint" hidden>${ICON.hint}</button><button class="gx-ico" data-u="help" aria-label="Rules">${ICON.help}</button></div><div class="gx-net" hidden><i></i><span>Online</span></div>`;
      wrap.append(cv, ui); root.append(wrap);
      const ctx = cv.getContext('2d');
      const pane = Pane(ui);
      const bMenu = ui.querySelector('[data-u=menu]'), bHint = ui.querySelector('[data-u=hint]'), bHelp = ui.querySelector('[data-u=help]'), netEl = ui.querySelector('.gx-net');

      let W = 960, H = 640, PORT = null, DPR = 1, scene = 'title', feltC = null, G = null, LY = null, layKey = '', viewer = 0, busy = 0, killed = false;
      const M = { mode: 'cpu', role: 'local', n: 2, names: [], human: [], pids: [], players: [], bots: false, size: 2, tok: 0, hooked: false, awaiting: 0, pv: null, bot: 0 };
      let S = null;
      const D = { n: 2, mode: 'draw', set: 6, spin: false, target: 100, T: DM_T[6], round: 0, turn: -1, phase: '', need: '', hand: [], counts: [], yardN: 0, placed: [], arms: [], spinner: null, center: null, scores: [], reveal: null, forced: -1, ver: 0, endInfo: null, last: -1 };
      const Q = [], fly = [], fx = [], hv = new Map(), bt = new Map(), flying = new Set();
      const U = { sel: -1, opts: [], drag: null, hover: -1, kbd: -1, kbdArm: 0, hint: null, shake: new Map(), pulse: 0 };

      const useSpin = () => opt.spin === 'on' || (opt.spin === 'auto' && opt.mode === 'fives');
      const nameOf = p => p === viewer ? 'You' : (M.names[p] || 'Player ' + (p + 1));
      const fullName = p => M.names[p] || 'Player ' + (p + 1);
      const rel = p => (p - viewer + D.n) % D.n;

      function buildFelt() {
        feltC = document.createElement('canvas'); feltC.width = Math.round(W * DPR); feltC.height = Math.round(H * DPR);
        const c = feltC.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
        const wd = c.createLinearGradient(0, 0, W, H); wd.addColorStop(0, '#6b4528'); wd.addColorStop(.5, '#4e2f19'); wd.addColorStop(1, '#6a4327');
        c.fillStyle = wd; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(${i % 2 ? '255,220,170' : '30,12,2'},${.03 + Math.random() * .05})`; c.lineWidth = 1 + Math.random() * 2; const y = Math.random() * H; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + 12 * Math.random(), W * .6, y - 12 * Math.random(), W, y + 6); c.stroke(); }
        const m = PORT ? 7 : 14;
        const fg = c.createRadialGradient(W / 2, H * .45, 30, W / 2, H * .45, Math.max(W, H) * .7);
        fg.addColorStop(0, '#2f9a5f'); fg.addColorStop(.6, '#1c7444'); fg.addColorStop(1, '#0c3f26');
        c.fillStyle = fg; c.beginPath(); c.roundRect(m, m, W - 2 * m, H - 2 * m, PORT ? 14 : 22); c.fill();
        for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * .05})`; c.fillRect(m + Math.random() * (W - 2 * m), m + Math.random() * (H - 2 * m), 1.3, 1.3); }
        c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.roundRect(m, m, W - 2 * m, H - 2 * m, PORT ? 14 : 22); c.stroke();
        c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.roundRect(m + 6, m + 6, W - 2 * m - 12, H - 2 * m - 12, PORT ? 10 : 18); c.stroke();
        const hz = PORT ? 560 : 490;
        c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(m + 14, hz - 10); c.lineTo(W - m - 14, hz - 10); c.stroke(); c.setLineDash([]);
      }

      function geom() {
        const n = D.n, g = { seats: [] };
        if (!PORT) {
          g.board = n === 2 ? { x0: 44, y0: 116, x1: W - 44, y1: 448 } : n === 3 ? { x0: 160, y0: 36, x1: W - 160, y1: 448 } : { x0: 160, y0: 116, x1: W - 160, y1: 448 };
          g.tileL = D.set === 9 ? 56 : 68;
          g.me = { x: 14, y: H - 118, w: 150, h: 52 };
          g.yard = { x: W - 76, y: H - 90 };
          g.hand = { y: H - 14, zone: 510 };
          const top = { plate: { x: W / 2 - 95, y: 20, w: 190, h: 46 }, rx: W / 2, ry: 100, horiz: false, side: 'top' };
          const left = { plate: { x: 20, y: 140, w: 124, h: 46 }, rx: 60, ry: 300, horiz: true, side: 'left' };
          const right = { plate: { x: W - 144, y: 140, w: 124, h: 46 }, rx: W - 60, ry: 300, horiz: true, side: 'right' };
          g.seats = n === 2 ? [null, top] : n === 3 ? [null, left, right] : [null, left, top, right];
        } else {
          g.board = { x0: 12, y0: 108, x1: W - 12, y1: 452 };
          g.tileL = D.set === 9 ? 38 : 46;
          g.me = { x: 10, y: 488, w: 132, h: 44 };
          g.yard = { x: W - 64, y: 508 };
          g.hand = { y: H - 12, zone: 560 };
          const k = Math.max(1, n - 1);
          for (let i = 0; i < k; i++) {
            const cx = W * (i + .5) / k, cw = W / k;
            g.seats.push({ plate: { x: cx - Math.min(70, cw / 2 - 4), y: 10, w: Math.min(140, cw - 8), h: 40 }, rx: cx, ry: 78, horiz: false, side: 'top', cw });
          }
          g.seats.unshift(null);
        }
        return g;
      }

      function handSlots(cnt) {
        const out = [];
        if (!cnt) return { slots: out, ws: 40 };
        let rows = 1, per = cnt, ws;
        if (PORT) { rows = cnt > 7 ? 2 : 1; per = Math.ceil(cnt / rows); ws = clamp(Math.floor((W - 20) / per) - 6, 26, 50); }
        else ws = clamp(Math.floor((W - 330) / cnt) - 6, 28, 52);
        const gap = 6;
        for (let i = 0; i < cnt; i++) {
          const r = Math.floor(i / per), idx = i % per, inRow = Math.min(per, cnt - r * per);
          const total = inRow * (ws + gap) - gap;
          const x = (PORT ? W / 2 : W / 2 + 14) - total / 2 + idx * (ws + gap) + ws / 2;
          const y = G.hand.y - ws - (rows - 1 - r) * (2 * ws + 10);
          out.push({ x, y });
        }
        return { slots: out, ws };
      }

      function relayout(snap) {
        G = geom(); layKey = '';
        if (snap) { hv.forEach(h => { h.x = h.tx = W / 2; h.y = h.ty = H; }); bt.clear(); }
      }

      function fit(force) {
        const port = (root.clientWidth || 800) < 620;
        if (!force && port === PORT) return;
        PORT = port; W = port ? 430 : 960; H = port ? 720 : 640;
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        wrap.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px)) * ${(W / H).toFixed(4)}))`;
        wrap.style.aspectRatio = `${W} / ${H}`;
        wrap.classList.toggle('dm-port', port);
        buildFelt(); relayout(false);
      }
      api.on(window, 'resize', () => fit(false));

      const loc = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };

      function board() {
        const key = D.ver + '|' + W + '|' + D.n + '|' + D.set;
        if (key !== layKey) { LY = dmLayout(D.placed, G.board, G.tileL); layKey = key; }
        return LY;
      }
      const boardPos = id => { const t = board().tiles.find(x => x.rec.id === id); return t ? { x: t.x, y: t.y, ang: t.ang, L: LY.L } : { x: W / 2, y: H / 2, ang: 0, L: G.tileL }; };
      const anchor = p => { const s = G.seats[rel(p)]; return s ? { x: s.rx, y: s.ry } : { x: W / 2, y: H - 80 }; };
      const myMoves = () => dmMovesH(D, D.hand);
      const sortHand = () => D.hand.sort((x, y) => D.T[y][0] + D.T[y][1] - D.T[x][0] - D.T[x][1] || y - x);

      function resetD(v) {
        D.n = v.n; D.mode = v.mode; D.set = v.set; D.spin = v.spin; D.target = v.target; D.T = DM_T[v.set];
        D.round = v.round || 0; D.turn = v.turn == null ? -1 : v.turn; D.phase = v.phase || ''; D.need = v.need || '';
        D.hand = (v.hand || []).slice(); D.counts = (v.counts || Array(v.n).fill(0)).slice(); D.yardN = v.yardN || 0;
        D.placed = (v.placed || []).map(r => Object.assign({}, r)); D.arms = (v.arms || []).map(a => Object.assign({}, a));
        D.spinner = v.spinner ? Object.assign({}, v.spinner) : null; D.center = v.center || null; D.scores = (v.scores || Array(v.n).fill(0)).slice();
        D.forced = v.forced == null ? -1 : v.forced; D.reveal = null; D.endInfo = null; D.last = v.last == null ? -1 : v.last; D.ver++;
        sortHand();
        hv.clear(); bt.clear(); flying.clear(); U.sel = -1; U.opts = [];
        relayout(false);
        const sl = handSlots(D.hand.length).slots;
        D.hand.forEach((id, i) => hv.set(id, { x: sl[i].x, y: sl[i].y, tx: sl[i].x, ty: sl[i].y, L: 0, show: 0 }));
      }

      function applyEvent(e) {
        const t = now();
        switch (e.k) {
          case 'turn':
            D.turn = e.p; D.need = e.need; U.sel = -1; U.opts = []; U.kbdArm = 0; U.hint = null; busy = t + 40;
            if (e.p === viewer) { au.tick(); if (U.kbd < 0 || U.kbd >= D.hand.length) U.kbd = 0; }
            break;
          case 'deal': {
            fx.length = 0; fly.length = 0; flying.clear(); bt.clear(); hv.clear();
            D.round = e.round; D.placed = []; D.arms = []; D.center = null; D.spinner = null; D.ver++; D.phase = 'play'; D.endInfo = null; D.reveal = null;
            D.hand = e.hand.slice(); sortHand(); D.counts = e.counts.slice(); D.yardN = e.yardN; D.forced = e.forced; D.last = S ? S.last : D.last;
            const sl = handSlots(D.hand.length).slots, y0 = G.yard;
            D.hand.forEach((id, i) => hv.set(id, { x: y0.x, y: y0.y, tx: sl[i].x, ty: sl[i].y, L: 0, show: t + 80 + i * 70 }));
            for (let i = 0; i < D.hand.length; i++) api.timeout(() => au.clack(.5), 100 + i * 70);
            busy = t + 140 + D.hand.length * 70;
            U.kbd = 0; M.awaiting = 0;
            break;
          }
          case 'play': {
            const r = e.rec, p = e.p;
            let from;
            if (p === viewer) { const h = hv.get(r.id); from = h ? { x: h.x, y: h.y, ang: Math.PI / 2, L: h.L || 80 } : { x: W / 2, y: H - 70, ang: Math.PI / 2, L: 80 }; hv.delete(r.id); D.hand = D.hand.filter(x => x !== r.id); }
            else { const a = anchor(p), sd = G.seats[rel(p)]; from = { x: a.x, y: a.y, ang: sd && sd.horiz ? 0 : Math.PI / 2, L: 52, back: true }; D.counts[p] = Math.max(0, D.counts[p] - 1); }
            D.placed.push(r); dmPut(D, r.id, r.arm); D.ver++;
            flying.add(r.id);
            fly.push({ id: r.id, v1: r.inV, v2: r.outV, from, to: () => boardPos(r.id), t0: t, dur: p === viewer ? 420 : 520, flip: from.back, kind: 'board' });
            busy = t + (p === viewer ? 380 : 480);
            U.sel = -1; U.opts = []; U.hint = null; M.awaiting = 0;
            break;
          }
          case 'draw': {
            D.yardN = e.yardN;
            const y0 = G.yard;
            if (e.id != null) {
              D.hand.push(e.id); sortHand();
              const sl = handSlots(D.hand.length).slots;
              D.hand.forEach((id, i) => { const h = hv.get(id); if (h) { h.tx = sl[i].x; h.ty = sl[i].y; } else hv.set(id, { x: y0.x, y: y0.y, tx: sl[i].x, ty: sl[i].y, L: 0, show: t + 30 }); });
            } else {
              D.counts[e.p]++;
              const a = anchor(e.p);
              fly.push({ back: true, from: { x: y0.x, y: y0.y, ang: 0, L: 40 }, to: () => ({ x: a.x, y: a.y, ang: 0, L: 52 }), t0: t, dur: 420, kind: 'rack' });
            }
            au.slide(); busy = t + 420; M.awaiting = 0;
            break;
          }
          case 'pass':
            fx.push({ k: 'bubble', p: e.p, text: 'Pass', t0: t, dur: 1100 }); au.pass(); busy = t + 950;
            break;
          case 'score': {
            D.scores = e.scores.slice();
            fx.push({ k: 'pop', text: '+' + e.pts, x: W / 2, y: (G.board.y0 + G.board.y1) / 2, t0: t, dur: 1300, p: e.p }); au.score(e.pts / 5);
            if (e.p === viewer) api.score(D.scores[viewer]);
            busy = t + 800;
            break;
          }
          case 'end':
            D.phase = e.over ? 'over' : 'end'; D.reveal = e.hands; D.scores = e.scores.slice(); D.endInfo = e; D.counts = e.hands.map(h => h.length);
            api.score(D.scores[viewer]);
            busy = t + 1300;
            break;
        }
      }

      function syncD(v) {
        resetD(v); scene = 'game'; pane.hide(); busy = 0; M.awaiting = 0;
        hud();
        if (v.phase === 'end' || v.phase === 'over') showWait();
      }

      function pump() {
        const t = now();
        if (t < busy) return;
        if (Q.length) { applyEvent(Q.shift()); return; }
        if (M.pv) {
          const v = M.pv; M.pv = null;
          const same = v.hand.slice().sort().join() === D.hand.slice().sort().join() && v.placed.length === D.placed.length && v.yardN === D.yardN;
          if (!same) syncD(v); else { D.turn = v.turn; D.need = v.need; D.scores = v.scores.slice(); }
        }
        if (D.endInfo && !pane.open) { showEnd(); return; }
        if (M.role !== 'guest' && S && S.phase === 'play' && !M.human[S.turn] && scene === 'game' && !pane.open) botStep(t);
        if (M.awaiting && t - M.awaiting > 3000) M.awaiting = 0;
      }

      function botStep(t) {
        if (!M.bot) { M.bot = t + (opt.diff === 'Easy' ? 520 : 700) + Math.random() * 600; return; }
        if (t < M.bot) return;
        M.bot = 0;
        const p = S.turn;
        if (dmMoves(S, p).length) {
          const m = dmPick(S, p, M.mode === 'online' ? opt.diff : opt.diff);
          if (m) engineDo(p, { k: 'play', id: m.id, arm: m.arm });
        } else engineDo(p, { k: 'draw' });
      }

      function saveHost() {
        if (M.mode !== 'online' || M.role !== 'host' || !S) return;
        if (S.phase === 'over') svDel('dominoes'); else svPut('dominoes', api.net.code, { S: Object.assign({}, S, { T: null }), names: M.names, human: M.human });
      }
      function flush(ev) {
        if (!ev.length) return;
        saveHost();
        for (const e of ev) Q.push(dmFilter(e, 0, S));
        if (M.mode === 'online' && M.role === 'host') {
          M.pids.forEach((id, q) => {
            if (id && q !== 0 && M.human[q]) api.net.sendTo(id, { t: 'ev', es: ev.map(e => dmFilter(e, q, S)), v: dmView(S, q) });
          });
        }
      }

      function engineDo(q, a) {
        if (!S) return false;
        const ev = [];
        let ok = false;
        if (a.k === 'play') ok = dmPlay(S, q, a.id, a.arm, ev);
        else if (a.k === 'draw') ok = dmDraw(S, q, ev);
        if (ok) flush(ev);
        return ok;
      }

      function act(a) {
        if (M.role === 'guest') { M.awaiting = now(); api.net.send({ t: 'act', a }); return; }
        M.awaiting = now();
        if (!engineDo(0, a)) M.awaiting = 0;
      }

      function startRound() {
        pane.hide(); scene = 'game'; D.endInfo = null;
        const ev = []; dmDeal(S, Math.random, ev);
        Q.length = 0; M.bot = 0;
        flush(ev); hud();
      }

      function seatNames(n, humans) {
        const pool = shuffle(NAMES.slice()), out = [];
        for (let p = 0; p < n; p++) out[p] = humans[p] || pool.pop();
        return out;
      }

      function setupMsg(q) {
        return { t: 'setup', n: S.n, seat: q, names: M.names, human: M.human, set: S.set, mode: S.mode, spin: S.spin, target: S.target };
      }

      function newMatch() {
        M.tok++; M.bot = 0; Q.length = 0; fly.length = 0; fx.length = 0;
        const online = M.mode === 'online' && M.role === 'host';
        let n, humans = [];
        if (online) {
          const live = M.players.filter((x, i) => !i || api.net.players.some(q => q.id === x.id && !q.away));
          M.players = live;
          const k = Math.max(1, Math.min(4, live.length));
          n = clamp(M.bots ? Math.max(k, M.size || k) : k, 2, 4);
          M.pids = Array(n).fill(null);
          for (let i = 0; i < k; i++) { M.pids[i] = live[i].id; humans[i] = live[i].name; }
          M.human = Array.from({ length: n }, (_, i) => i < k);
        } else { M.mode = 'cpu'; M.role = 'local'; n = opt.n; M.human = Array.from({ length: n }, (_, i) => i === 0); humans[0] = 'You'; M.pids = []; }
        M.n = n; M.names = seatNames(n, humans);
        S = dmCreate({ n, set: opt.set, mode: opt.mode, spin: useSpin(), target: opt.target });
        viewer = 0;
        resetD({ n, mode: S.mode, set: S.set, spin: S.spin, target: S.target, scores: Array(n).fill(0), counts: Array(n).fill(0) });
        D.phase = '';
        api.score(0);
        if (online) M.pids.forEach((id, q) => { if (id && q !== 0) api.net.sendTo(id, setupMsg(q)); });
        startRound();
      }

      function nextRound() {
        if (M.role === 'guest') return;
        if (S.phase !== 'end') return;
        startRound();
      }

      function hud() {
        const inGame = scene === 'game';
        bMenu.hidden = !inGame; bHint.hidden = !(inGame && M.role !== 'guest' && M.mode !== 'online' && D.phase === 'play');
        netEl.hidden = !(inGame && M.mode === 'online');
        statusUpdate();
      }

      function statusUpdate() {
        let a = '', b = '';
        if (scene === 'game') {
          b = `${DM_MODES[D.mode]}${D.spin ? ' + spinner' : ''} · Round ${D.round} · first to ${D.target}`;
          if (D.mode === 'fives' && D.placed.length) b += ` · ends ${dmEndsSum(D)}`;
          if (D.phase === 'play') {
            if (D.turn === viewer) a = D.need === 'draw' ? 'Nothing fits: draw from the boneyard' : U.sel >= 0 ? 'Choose where to place it' : (D.forced >= 0 && !D.placed.length ? 'You start: play the highest double' : 'Your turn');
            else if (D.turn >= 0) a = `${fullName(D.turn)} ${D.need === 'draw' ? 'draws' : 'is thinking'}…`;
          } else if (D.phase === 'end') a = 'Round over';
          else if (D.phase === 'over') a = 'Match over';
        }
        U.st = { a, b };
      }

      function drawStatus(t) {
        if (!U.st || !U.st.a) return;
        const y = PORT ? 470 : 476;
        ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        const mine = D.turn === viewer && D.phase === 'play';
        ctx.font = `900 ${PORT ? 15 : 17}px ${FONT}`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(5,30,16,.85)'; ctx.strokeText(U.st.a, W / 2, y);
        ctx.fillStyle = mine ? '#ffe58a' : '#fff'; ctx.fillText(U.st.a, W / 2, y);
        ctx.font = `800 ${PORT ? 11 : 12}px ${FONT}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,30,16,.85)'; ctx.strokeText(U.st.b, W / 2, y + (PORT ? 16 : 18));
        ctx.fillStyle = 'rgba(255,255,255,.78)'; ctx.fillText(U.st.b, W / 2, y + (PORT ? 16 : 18));
        ctx.restore();
      }

      function canAct() { return scene === 'game' && !pane.open && D.phase === 'play' && D.turn === viewer && !Q.length && now() >= busy && !M.awaiting && !api.paused; }

      function tryTile(id) {
        if (!canAct()) return;
        const mv = myMoves().filter(m => m.id === id);
        if (!mv.length) { U.shake.set(id, now()); au.bad(); U.sel = -1; U.opts = []; return; }
        if (mv.length === 1) { au.clack(.8); act({ k: 'play', id, arm: mv[0].arm }); return; }
        U.sel = id; U.opts = mv; U.kbdArm = 0; au.pop();
      }
      function tryDraw() {
        if (!canAct()) return;
        if (D.need !== 'draw') { au.bad(); return; }
        act({ k: 'draw' });
      }

      function ghostFor(m) {
        const L = board();
        const dbl = D.T[m.id][0] === D.T[m.id][1];
        if (m.arm < 0) return { x: (G.board.x0 + G.board.x1) / 2, y: (G.board.y0 + G.board.y1) / 2, hw: dbl ? L.L / 4 : L.L / 2, hh: dbl ? L.L / 2 : L.L / 4, ang: dbl ? Math.PI / 2 : 0, m };
        const g = L.ghost(m.arm, dbl);
        return g ? Object.assign({ m }, g) : null;
      }

      function dropAt(x, y, id) {
        const mv = myMoves().filter(m => m.id === id);
        if (!mv.length) return false;
        let best = null, bd = 1e9;
        for (const m of mv) {
          const g = ghostFor(m); if (!g) continue;
          const d = Math.hypot(g.x - x, g.y - y);
          if (d < bd) { bd = d; best = m; }
        }
        if (!best) return false;
        if (mv.length > 1 && bd > board().L * 1.6) return false;
        au.clack(.8); act({ k: 'play', id, arm: best.arm });
        return true;
      }

      let hs = null;
      function handHit(x, y) {
        if (!hs) return -1;
        let hit = -1;
        D.hand.forEach((id, i) => {
          const h = hv.get(id); if (!h) return;
          const ws = hs.ws;
          if (Math.abs(x - h.x) <= ws / 2 + 2 && Math.abs(y - h.y + (h.lift || 0)) <= ws + 2) hit = i;
        });
        return hit;
      }
      const yardHit = (x, y) => G && Math.hypot(x - G.yard.x, y - G.yard.y) < 44 && D.yardN > 0 && D.mode !== 'block';

      api.on(cv, 'pointerdown', e => {
        au.tick();
        if (pane.open || scene !== 'game') return;
        const p = loc(e);
        if (U.sel >= 0) {
          let best = null, bd = 1e9;
          for (const m of U.opts) { const g = ghostFor(m); if (!g) continue; const d = Math.hypot(g.x - p.x, g.y - p.y); if (d < bd) { bd = d; best = m; } }
          if (best && bd < board().L * 1.3) { au.clack(.8); act({ k: 'play', id: best.id, arm: best.arm }); return; }
        }
        const hi = handHit(p.x, p.y);
        if (hi >= 0) {
          const id = D.hand[hi];
          U.drag = { id, x0: p.x, y0: p.y, x: p.x, y: p.y, moved: false, pid: e.pointerId };
          try { cv.setPointerCapture(e.pointerId); } catch (x) {}
          return;
        }
        if (yardHit(p.x, p.y)) { tryDraw(); return; }
        U.sel = -1; U.opts = [];
      });
      api.on(cv, 'pointermove', e => {
        const p = loc(e);
        if (!U.drag) {
          if (e.pointerType === 'mouse' && scene === 'game' && !pane.open) { const hi = handHit(p.x, p.y); U.hover = hi >= 0 ? D.hand[hi] : -1; cv.style.cursor = hi >= 0 || yardHit(p.x, p.y) ? 'pointer' : ''; }
          return;
        }
        if (e.pointerId !== U.drag.pid) return;
        U.drag.x = p.x; U.drag.y = p.y;
        if (Math.hypot(p.x - U.drag.x0, p.y - U.drag.y0) > 12 && canAct()) {
          if (!U.drag.moved) { U.drag.moved = true; const mv = myMoves().filter(m => m.id === U.drag.id); if (mv.length) { U.sel = U.drag.id; U.opts = mv; } }
        }
      });
      const upDrag = e => {
        const d = U.drag; if (!d || e.pointerId !== d.pid) return;
        U.drag = null;
        const p = loc(e);
        if (d.moved) {
          const ok = p.y < G.hand.zone - 30 && dropAt(p.x, p.y, d.id);
          if (!ok) { U.sel = -1; U.opts = []; }
        } else {
          if (!canAct()) return;
          if (U.sel === d.id) { U.sel = -1; U.opts = []; } else tryTile(d.id);
        }
      };
      api.on(cv, 'pointerup', upDrag);
      api.on(cv, 'pointercancel', () => { U.drag = null; });

      api.on(window, 'keydown', e => {
        if (!api.alive || pane.open || scene !== 'game') return;
        const k = e.key;
        if (k === 'ArrowLeft' || k === 'ArrowRight') {
          e.preventDefault();
          const d = k === 'ArrowLeft' ? -1 : 1;
          if (U.sel >= 0 && U.opts.length > 1) U.kbdArm = (U.kbdArm + d + U.opts.length) % U.opts.length;
          else if (D.hand.length) { U.kbd = (U.kbd + d + D.hand.length) % D.hand.length; U.sel = -1; U.opts = []; }
        } else if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          if (U.sel >= 0 && U.opts.length) { const m = U.opts[U.kbdArm % U.opts.length]; act({ k: 'play', id: m.id, arm: m.arm }); }
          else if (D.need === 'draw') tryDraw();
          else if (D.hand[U.kbd] != null) tryTile(D.hand[U.kbd]);
        } else if (k === 'd' || k === 'D') tryDraw();
        else if (k === 'h' || k === 'H') showHint();
      });

      function showHint() {
        if (!canAct() || !S || M.mode === 'online') return;
        const m = dmPick(S, 0, 'Normal');
        if (m) { U.hint = m.id; U.sel = m.id; U.opts = myMoves().filter(x => x.id === m.id); U.kbdArm = Math.max(0, U.opts.findIndex(x => x.arm === m.arm)); }
      }

      function drawBackRack(sd, n, p) {
        if (n <= 0) return;
        const seatShow = D.reveal && D.reveal[p] && D.phase !== 'play';
        const list = seatShow ? D.reveal[p] : null;
        if (!sd.horiz) {
          const tw = PORT ? 17 : 24, step = Math.min(tw + 5, ((sd.cw || 560) - 20) / Math.max(1, n));
          const total = (n - 1) * step;
          for (let i = 0; i < n; i++) {
            const x = sd.rx - total / 2 + i * step;
            if (list) dmTile(ctx, x, sd.ry, Math.PI / 2, tw * 2.1, D.T[list[i]][0], D.T[list[i]][1], { noShadow: false });
            else dmTile(ctx, x, sd.ry, Math.PI / 2, tw * 2.1, 0, 0, { back: true });
          }
        } else {
          const tw = 24, step = Math.min(tw + 5, 330 / Math.max(1, n));
          const total = (n - 1) * step;
          for (let i = 0; i < n; i++) {
            const y = sd.ry - total / 2 + i * step;
            if (list) dmTile(ctx, sd.rx, y, 0, tw * 2.1, D.T[list[i]][0], D.T[list[i]][1], {});
            else dmTile(ctx, sd.rx, y, 0, tw * 2.1, 0, 0, { back: true });
          }
        }
      }

      function plate(x, y, w, h, p, t) {
        const act = scene === 'game' && D.phase === 'play' && D.turn === p;
        ctx.save();
        ctx.fillStyle = 'rgba(8,20,14,.62)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
        ctx.lineWidth = act ? 3 : 1.5; ctx.strokeStyle = act ? SEAT[p % 6] : 'rgba(255,255,255,.18)';
        if (act) { ctx.shadowColor = SEAT[p % 6]; ctx.shadowBlur = 10 + Math.sin(t * .006) * 5; }
        ctx.stroke(); ctx.shadowBlur = 0;
        ctx.fillStyle = SEAT[p % 6]; ctx.beginPath(); ctx.arc(x + h / 2, y + h / 2, h * .32, 0, TAU); ctx.fill();
        ctx.fillStyle = '#16140a'; ctx.font = `900 ${h * .34}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText((nameOf(p)[0] || '?').toUpperCase(), x + h / 2, y + h / 2 + 1);
        ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.min(14, h * .3)}px ${FONT}`;
        let nm = nameOf(p); if (nm.length > 11) nm = nm.slice(0, 10) + '…';
        ctx.fillText(nm, x + h + 2, y + h * .34);
        ctx.fillStyle = '#ffe58a'; ctx.font = `900 ${h * .36}px ${FONT}`;
        ctx.fillText(String(D.scores[p] || 0), x + h + 2, y + h * .74);
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = `800 ${h * .24}px ${FONT}`; ctx.textAlign = 'right';
        ctx.fillText((D.counts[p] != null ? D.counts[p] : 0) + ' tiles', x + w - 8, y + h * .74);
        ctx.restore();
      }

      function drawYard(t) {
        if (D.mode === 'block') return;
        const y = G.yard, n = Math.min(5, Math.ceil(D.yardN / 4));
        const need = D.phase === 'play' && D.turn === viewer && D.need === 'draw' && !Q.length;
        for (let i = 0; i < n; i++) dmTile(ctx, y.x + (i % 2 ? 4 : -3), y.y - i * 4, (i * 37 % 11 - 5) * .03, PORT ? 40 : 52, 0, 0, { back: true, glow: need && i === n - 1 ? `rgba(255,229,138,${.55 + .4 * Math.sin(t * .008)})` : null });
        ctx.fillStyle = 'rgba(8,20,14,.72)'; ctx.beginPath(); ctx.roundRect(y.x - 30, y.y + 22, 60, 22, 11); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(D.yardN ? D.yardN + ' left' : 'empty', y.x, y.y + 33);
      }

      function drawGhosts(t) {
        if (U.sel < 0) return;
        U.opts.forEach((m, i) => {
          const g = ghostFor(m); if (!g) return;
          const pulse = .6 + .4 * Math.sin(t * .007 + i), sel = U.opts.length > 1 && i === U.kbdArm % U.opts.length;
          ctx.save(); ctx.translate(g.x, g.y);
          ctx.fillStyle = `rgba(255,229,138,${.14 * pulse + (sel ? .12 : 0)})`; ctx.strokeStyle = `rgba(255,229,138,${.55 + .4 * pulse})`; ctx.lineWidth = sel ? 4 : 2.5;
          ctx.setLineDash([7, 5]);
          ctx.beginPath(); ctx.roundRect(-g.hw - 2, -g.hh - 2, g.hw * 2 + 4, g.hh * 2 + 4, 8); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
          const val = m.arm < 0 ? '' : D.arms[m.arm].end;
          if (val !== '') {
            ctx.fillStyle = '#ffe58a'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill();
            ctx.fillStyle = '#2a2108'; ctx.font = `900 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(val, 0, 1);
          }
          ctx.restore();
        });
      }

      function drawBoard(t, dt) {
        if (!D.placed.length) return;
        const L = board(), k = Math.min(1, dt * 12);
        for (const tl of L.tiles) {
          const id = tl.rec.id;
          let b = bt.get(id);
          if (!b) { b = { x: tl.x, y: tl.y, ang: tl.ang, L: L.L }; bt.set(id, b); }
          else { b.x += (tl.x - b.x) * k; b.y += (tl.y - b.y) * k; b.L += (L.L - b.L) * k; let da = tl.ang - b.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); b.ang += da * k; }
          if (flying.has(id)) continue;
          const last = D.placed[D.placed.length - 1].id === id;
          dmTile(ctx, b.x, b.y, b.ang, b.L, tl.rec.inV, tl.rec.outV, { glow: last && D.phase === 'play' ? 'rgba(255,229,138,.5)' : null });
        }
        if (D.spinner && D.spin) {
          const sp = D.placed.find(r => r.sp), tl = sp && L.tiles.find(x => x.rec === sp);
          if (tl) { const b = bt.get(tl.rec.id); if (b && !flying.has(tl.rec.id)) { ctx.fillStyle = '#c9a24a'; ctx.beginPath(); ctx.arc(b.x, b.y, b.L * .075, 0, TAU); ctx.fill(); } }
        }
      }

      function drawHand(t, dt) {
        const hsn = handSlots(D.hand.length);
        hs = hsn;
        const k = Math.min(1, dt * 14);
        const moves = canAct() || (D.turn === viewer && D.phase === 'play' && !Q.length) ? myMoves() : [];
        const playable = new Set(moves.map(m => m.id));
        const myTurn = D.turn === viewer && D.phase === 'play' && !Q.length && now() >= busy;
        D.hand.forEach((id, i) => {
          let h = hv.get(id);
          if (!h) { h = { x: G.yard.x, y: G.yard.y, tx: hsn.slots[i].x, ty: hsn.slots[i].y, L: 0, show: 0 }; hv.set(id, h); }
          h.tx = hsn.slots[i].x; h.ty = hsn.slots[i].y;
          if (U.drag && U.drag.id === id && U.drag.moved) { h.x += (U.drag.x - h.x) * Math.min(1, dt * 30); h.y += (U.drag.y - h.y) * Math.min(1, dt * 30); }
          else { h.x += (h.tx - h.x) * k; h.y += (h.ty - h.y) * k; }
          h.L += (hsn.ws * 2 - h.L) * k;
          const want = (U.hover === id && myTurn ? -10 : 0) + (U.sel === id ? -18 : 0) + (U.kbd === i && myTurn && !U.drag ? -6 : 0) + (opt.assist && myTurn && playable.has(id) ? -4 : 0);
          h.lift = (h.lift || 0) + (-want - (h.lift || 0)) * Math.min(1, dt * 16);
        });
        const order = D.hand.slice();
        order.forEach((id, i) => {
          const h = hv.get(id);
          if (!h || now() < h.show) return;
          let sx = 0;
          const sk = U.shake.get(id);
          if (sk) { const a = (now() - sk) / 350; if (a >= 1) U.shake.delete(id); else sx = Math.sin(a * 26) * 6 * (1 - a); }
          const dim = opt.assist && myTurn && !playable.has(id);
          const glow = U.sel === id ? 'rgba(255,229,138,.95)' : U.hint === id ? 'rgba(120,255,170,.95)' : null;
          dmTile(ctx, h.x + sx, h.y - h.lift, Math.PI / 2, h.L, D.T[id][0], D.T[id][1], { dim, glow });
        });
        if (U.drag && U.drag.moved) drawGhosts(t);
      }

      function drawFly(t) {
        for (let i = fly.length - 1; i >= 0; i--) {
          const f = fly[i], a = (t - f.t0) / f.dur;
          const to = f.to();
          if (a >= 1) {
            fly.splice(i, 1);
            if (f.id != null) { flying.delete(f.id); bt.set(f.id, { x: to.x, y: to.y, ang: to.ang, L: to.L }); au.clack(); fx.push({ k: 'ring', x: to.x, y: to.y, t0: t, dur: 380 }); }
            continue;
          }
          const e = easeIO(a), x = lerp(f.from.x, to.x, e), y = lerp(f.from.y, to.y, e) - Math.sin(e * Math.PI) * 22;
          let da = to.ang - f.from.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
          const ang = f.from.ang + da * e, L = lerp(f.from.L, to.L, e) * (1 + Math.sin(e * Math.PI) * .12);
          dmTile(ctx, x, y, ang, L, f.v1 || 0, f.v2 || 0, { back: f.back && (f.flip ? e < .55 : true) });
        }
      }

      function drawFx(t) {
        for (let i = fx.length - 1; i >= 0; i--) {
          const f = fx[i], a = (t - f.t0) / f.dur;
          if (a >= 1) { fx.splice(i, 1); continue; }
          if (f.k === 'ring') { ctx.strokeStyle = `rgba(255,255,255,${.5 * (1 - a)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 10 + a * 34, 0, TAU); ctx.stroke(); }
          else if (f.k === 'pop') {
            ctx.save(); ctx.globalAlpha = a < .7 ? 1 : 1 - (a - .7) / .3; ctx.translate(f.x, f.y - a * 46);
            const s = .6 + easeOut(a * 3) * .6; ctx.scale(s, s);
            ctx.font = `900 56px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 8; ctx.strokeStyle = '#1b3a28'; ctx.lineJoin = 'round'; ctx.strokeText(f.text, 0, 0);
            ctx.fillStyle = SEAT[f.p % 6]; ctx.fillText(f.text, 0, 0);
            ctx.font = `800 15px ${FONT}`; ctx.fillStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeText(nameOf(f.p), 0, 36); ctx.fillText(nameOf(f.p), 0, 36);
            ctx.restore();
          } else if (f.k === 'bubble') {
            const s = G.seats[rel(f.p)], pos = s ? { x: s.rx, y: s.ry + (PORT ? 40 : 30) } : { x: W / 2, y: H - 150 };
            ctx.save(); ctx.globalAlpha = a < .8 ? 1 : 1 - (a - .8) / .2;
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(pos.x - 36, pos.y - 17 - a * 8, 72, 34, 17); ctx.fill();
            ctx.fillStyle = '#222'; ctx.font = `900 16px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.text, pos.x, pos.y - a * 8);
            ctx.restore();
          }
        }
      }

      function drawTitleBg(t) {
        const ids = [[6, 6], [5, 3], [4, 4], [2, 1], [3, 0]];
        ids.forEach((v, i) => {
          const x = W / 2 + (i - 2) * (PORT ? 70 : 130), y = H * .78 + Math.sin(t * .0016 + i) * 5 + Math.abs(i - 2) * 6;
          dmTile(ctx, x, y, (i - 2) * .22 + Math.PI / 2, PORT ? 70 : 96, v[0], v[1], {});
        });
      }

      api.loop((dtc, t) => {
        const dt = Math.min(.05, dtc);
        pump();
        ctx.drawImage(feltC, 0, 0, W, H);
        if (scene === 'title') { drawTitleBg(t); return; }
        statusUpdate();
        for (let p = 0; p < D.n; p++) {
          if (p === viewer) { const m = G.me; plate(m.x, m.y, m.w, m.h, p, t); continue; }
          const sd = G.seats[rel(p)]; if (!sd) continue;
          plate(sd.plate.x, sd.plate.y, sd.plate.w, sd.plate.h, p, t);
          drawBackRack(sd, D.counts[p], p);
        }
        drawBoard(t, dt);
        if (!(U.drag && U.drag.moved)) drawGhosts(t);
        drawYard(t);
        drawHand(t, dt);
        drawFly(t);
        drawFx(t);
        drawStatus(t);
        if (scene === 'game' && D.phase === 'play' && D.turn === viewer && D.need === 'draw' && !Q.length && now() >= busy) {
          ctx.fillStyle = `rgba(255,229,138,${.7 + .3 * Math.sin(t * .008)})`; ctx.font = `900 15px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('DRAW', G.yard.x, G.yard.y - 40);
        }
        if (M.mode === 'online' && scene === 'game') {
          const on = api.net.connected || M.role === 'host';
          netEl.classList.toggle('bad', !on);
          netEl.lastChild.textContent = !on ? 'Reconnecting…' : M.role === 'host' ? 'Online · hosting' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        }
      });

      function settingsHtml(online) {
        return `${row('Variant', 'Scoring rules', seg('mode', [['draw', 'Draw'], ['block', 'Block'], ['fives', 'All Fives']], opt.mode))}
${row('Tiles', '', seg('set', [[6, 'Double six'], [9, 'Double nine']], opt.set))}
${online ? '' : row('Players', 'You and bots', seg('n', [[2, '2'], [3, '3'], [4, '4']], opt.n))}
${online ? '' : row('Bots', '', seg('diff', [['Easy', 'Easy'], ['Normal', 'Normal'], ['Hard', 'Hardest']], opt.diff))}
${row('Spinner', 'First double opens its sides', seg('spin', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']], opt.spin))}
${row('Game to', 'Points', seg('target', [[50, '50'], [100, '100'], [150, '150'], [200, '200'], [250, '250']], opt.target))}
${row('Highlight', 'Playable tiles', seg('assist', [[true, 'On'], [false, 'Off']], opt.assist))}`;
      }

      function showTitle() {
        scene = 'title'; M.mode = 'cpu'; M.role = 'local'; S = null; D.endInfo = null; Q.length = 0; fly.length = 0; fx.length = 0;
        hud();
        const render = () => pane.show('title', `<div class="gx-box wide"><p class="gx-kick">Board game</p><h3>Dominoes</h3>${dmLogo}<div class="gx-grid">${settingsHtml(false)}</div><button class="gx-big" data-a="play">Play vs bots</button><button class="gx-big alt" data-a="online">Play online<small>2-4 players, bots can fill seats</small></button><div class="gx-row"><button class="gx-sm" data-a="rules">How to play</button></div></div>`, onTitle, 'clear');
        const onTitle = a => {
          if (a.startsWith('set:')) { const [, k, v] = a.split(':'); opt[k] = parseV(v); save(); render(); return; }
          if (a === 'play') { M.mode = 'cpu'; M.role = 'local'; opt.online = false; save(); newMatch(); }
          else if (a === 'online') startOnline();
          else if (a === 'rules') showRules(() => render());
        };
        render();
      }

      function showRules(back) {
        pane.show('rules', `<div class="gx-box wide"><p class="gx-kick">How to play</p><h3>Dominoes</h3>${dmRules(opt.mode)}<button class="gx-big" data-a="x">Got it</button></div>`, () => { if (back) back(); else pane.hide(); });
      }

      function showMenu() {
        const online = M.mode === 'online';
        pane.show('menu', `<div class="gx-box"><h3>Paused</h3><button class="gx-big" data-a="resume">Resume</button>${online && M.role === 'host' ? '<button class="gx-big alt" data-a="lobby">Back to lobby</button>' : ''}${online ? '' : '<button class="gx-big alt" data-a="restart">New match</button>'}<button class="gx-big alt" data-a="rules">How to play</button><button class="gx-big red" data-a="quit">${online ? 'Leave game' : 'Main menu'}</button></div>`, a => {
          if (a === 'resume') pane.hide();
          else if (a === 'restart') newMatch();
          else if (a === 'rules') showRules(() => showMenu());
          else if (a === 'lobby') { pane.hide(); svDel('dominoes'); startOnline(); }
          else if (a === 'quit') { if (M.mode === 'online') leaveOnline(); else showTitle(); }
        });
      }

      function showWait() {
        pane.show('wait', `<div class="gx-box"><p class="gx-kick">Online</p><h3>${D.phase === 'over' ? 'Match over' : 'Round over'}</h3><p>Waiting for the host…</p><div class="gx-row"><button class="gx-sm" data-a="leave">Leave</button></div></div>`, a => { if (a === 'leave') leaveOnline(); }, 'clear');
      }

      function showEnd() {
        const e = D.endInfo; if (!e) return;
        D.endInfo = null;
        const over = e.over, win = e.w, host = M.role !== 'guest';
        let head, sub;
        if (over) { head = e.champ === viewer ? 'You win the match!' : `${E(fullName(e.champ))} wins the match`; sub = `First to ${D.target} points.`; }
        else if (win < 0) { head = 'Blocked: a tie'; sub = 'No one scores this round.'; }
        else { head = win === viewer ? 'You win the round!' : `${E(fullName(win))} wins the round`; sub = e.blocked ? 'The game is blocked: lowest hand wins.' : 'Out of tiles.'; }
        if (e.pts > 0 && win >= 0) sub += ` +${e.pts} points.`;
        const rows = D.scores.map((s, p) => ({ p, s, pips: e.tot[p] })).sort((a, b) => b.s - a.s).map(r => `<tr class="${r.p === (over ? e.champ : win) ? 'win' : ''}"><td><i style="background:${SEAT[r.p % 6]}"></i>${E(nameOf(r.p))}</td><td>${r.pips} pips</td><td>${r.s}</td></tr>`).join('');
        const youWin = over && e.champ === viewer;
        if (over) {
          if (youWin) { au.win(); opt.wins = (opt.wins || 0) + 1; save(); api.submit(D.scores[viewer]); } else au.lose();
        } else if (win === viewer) au.win(); else if (win >= 0) au.good();
        const btns = host ? (over ? `<button class="gx-big" data-a="again">${M.mode === 'online' ? 'Rematch' : 'Play again'}</button>${M.mode === 'online' ? '<button class="gx-big alt" data-a="lobby">Back to lobby</button>' : ''}<button class="gx-big alt" data-a="menu">${M.mode === 'online' ? 'Leave' : 'Main menu'}</button>` : `<button class="gx-big" data-a="next">Next round</button>`) : `<p>Waiting for the host…</p><button class="gx-sm" data-a="menu">Leave</button>`;
        pane.show('end', `<div class="gx-box"><p class="gx-kick">${over ? 'Match over' : 'Round ' + e.round}</p><h3>${head}</h3><p>${sub}</p><table class="gx-tbl"><tr><th>Player</th><th>Hand</th><th>Score</th></tr>${rows}</table>${btns}</div>`, a => {
          if (a === 'next') { pane.hide(); nextRound(); }
          else if (a === 'again') newMatch();
          else if (a === 'lobby') { pane.hide(); svDel('dominoes'); startOnline(); }
          else if (a === 'menu') { if (M.mode === 'online') leaveOnline(); else showTitle(); }
        }, 'clear');
      }

      bMenu.addEventListener('click', () => { au.tick(); if (pane.open && pane.kind === 'menu') pane.hide(); else showMenu(); });
      bHelp.addEventListener('click', () => { au.tick(); showRules(() => { if (scene === 'title') showTitle(); else pane.hide(); }); });
      bHint.addEventListener('click', () => { au.tick(); showHint(); });

      function leaveOnline() {
        M.tok++; M.mode = 'cpu'; M.role = 'local'; S = null; M.pids = []; M.players = [];
        svDel('dominoes'); api.net.close(); showTitle();
      }

      function hookOnline() {
        if (M.hooked) return;
        M.hooked = true;
        hookNet(api, {
          data: onData,
          leave: p => { if (M.mode === 'online' && M.role === 'host' && p) seatToBot(p.id); },
          rejoin: p => { if (M.mode === 'online' && M.role === 'host' && p) sendSync(p.id); },
          lobby: () => { if (M.mode === 'online' && M.role === 'guest') startOnline(); },
          close: reason => {
            if (M.mode !== 'online' || !M.role || M.role === 'local') return;
            M.tok++; M.role = 'local'; S = null; Q.length = 0;
            au.lose();
            const hh = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
            const tt = reason === 'kicked' ? 'The host removed you from the game.' : reason === 'host-left' ? 'The host ended the game.' : 'The connection to the host was lost.';
            pane.show('left', `<div class="gx-box"><p class="gx-kick">Online</p><h3>${hh}</h3><p>${tt}</p><button class="gx-big" data-a="room">Online lobby</button><button class="gx-big alt" data-a="menu">Main menu</button></div>`, a => { if (a === 'room') startOnline(); else { api.net.close(); showTitle(); } });
          }
        });
      }

      function seatToBot(id) {
        const q = M.pids.indexOf(id);
        if (q < 0 || !S) return;
        const who = M.names[q];
        M.pids[q] = null; M.human[q] = false; M.names[q] = who + ' (bot)';
        M.pids.forEach((pid, s2) => { if (pid && s2 !== 0 && M.human[s2]) api.net.sendTo(pid, { t: 'seats', names: M.names, human: M.human }); });
        api.toast(who + ' left. A bot takes the seat.');
      }

      function sendSync(id) {
        if (!S) return;
        const q = M.pids.indexOf(id);
        if (q < 0 || !M.human[q]) return;
        api.net.sendTo(id, setupMsg(q));
        api.net.sendTo(id, { t: 'ev', es: [], v: dmView(S, q), sync: 1 });
      }

      async function startOnline() {
        M.tok++; const tok = M.tok;
        hookOnline();
        pane.hide(); scene = 'title'; hud();
        Q.length = 0; fly.length = 0; fx.length = 0; S = null;
        M.mode = 'online'; M.role = null;
        const r = await api.net.room({ title: 'Dominoes', sizes: [2, 3, 4], defaultSize: 4, min: 2, max: 4, bots: true });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { M.mode = 'cpu'; M.role = 'local'; return showTitle(); }
        M.role = r.role; M.players = r.players.slice(0, 4); M.bots = !!r.bots; M.size = +r.size || r.players.length;
        if (r.role === 'host') hostStart();
        else { pane.show('wait', `<div class="gx-box"><p class="gx-kick">Online</p><h3>Connected</h3><p>Waiting for the host to deal…</p><div class="gx-row"><button class="gx-sm" data-a="leave">Leave</button></div></div>`, a => { if (a === 'leave') leaveOnline(); }); }
      }

      function hostStart() {
        const sv = svGet('dominoes', api.net.code), map = sv && sv.S.phase !== 'over' && svMap(sv, M.players);
        if (!map) return newMatch();
        const left = sv.human.filter((h, i) => i > 0 && h).length - Object.keys(map).length;
        svAsk(pane, `Saved game: round ${sv.S.round}.${left ? ` ${left} missing player${left > 1 ? 's' : ''} will be replaced by bots.` : ''}`, a => {
          if (a === 'go') resumeMatch(sv, map); else if (a === 'new') newMatch(); else leaveOnline();
        });
      }

      function resumeMatch(sv, map) {
        M.tok++; M.bot = 0; Q.length = 0; fly.length = 0; fx.length = 0;
        S = sv.S; S.T = DM_T[S.set];
        const n = S.n;
        M.n = n; M.names = sv.names.slice(); M.human = Array(n).fill(false); M.pids = Array(n).fill(null);
        M.human[0] = true; M.pids[0] = M.players[0].id;
        for (let q = 1; q < n; q++) {
          if (!sv.human[q]) continue;
          if (map[q]) { M.pids[q] = map[q].id; M.human[q] = true; } else M.names[q] += ' (bot)';
        }
        viewer = 0; M.mode = 'online'; M.role = 'host';
        resetD(Object.assign(dmView(S, 0), { counts: S.hands.map(h => h.length) }));
        scene = 'game'; pane.hide(); busy = 0; api.score(0); hud();
        M.pids.forEach((id, q) => { if (id && q !== 0) sendSync(id); });
        if (S.phase === 'end') startRound();
      }

      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (api.net.role === 'host') {
          if (M.role !== 'host' || !S || d.t !== 'act' || !d.a) return;
          const q = M.pids.indexOf(from);
          if (q < 0 || q === 0 || !M.human[q] || typeof d.a !== 'object') return;
          const a = d.a;
          if (!engineDo(q, a)) api.net.sendTo(from, { t: 'ev', es: [], v: dmView(S, q), sync: 1 });
        } else {
          if (d.t === 'setup') {
            M.tok++; M.mode = 'online'; M.role = 'guest'; viewer = d.seat; M.names = d.names; M.human = d.human; M.n = d.n;
            Q.length = 0; fly.length = 0; fx.length = 0; M.pv = null;
            resetD({ n: d.n, mode: d.mode, set: d.set, spin: d.spin, target: d.target, scores: Array(d.n).fill(0), counts: Array(d.n).fill(0) });
            scene = 'game'; pane.hide(); busy = 0; M.awaiting = 0; hud(); api.score(0);
          } else if (M.role !== 'guest') return;
          else if (d.t === 'ev') {
            if (d.sync) syncD(d.v);
            else { for (const e of d.es) Q.push(e); M.pv = d.v; M.awaiting = 0; }
          } else if (d.t === 'seats') { M.names = d.names; M.human = d.human; }
        }
      }

      fit(true);
      root._dm = { M, D, Q, opt, get S() { return S; }, get viewer() { return viewer; }, pane, hv, act, canAct, myMoves, board, G: () => G, handSlots, ghostFor, dmPick, busy: () => busy - now() };
      if (api.net.invite) startOnline(); else showTitle();
      return { destroy() { killed = true; M.tok++; au.close(); } };
    }
  });

  Ameplay.covers.dominoes = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="dmc-g" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#2f9a5f"/><stop offset=".65" stop-color="#1c7444"/><stop offset="1" stop-color="#0c3f26"/></radialGradient><linearGradient id="dmc-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf3"/><stop offset="1" stop-color="#dccfa9"/></linearGradient></defs><rect width="400" height="300" fill="url(#dmc-g)"/><g stroke="#9d8f68" stroke-width="3"><g transform="translate(110 150) rotate(-8)"><rect x="-70" y="-35" width="140" height="70" rx="12" fill="#000" opacity=".25" transform="translate(5 8)" stroke="none"/><rect x="-70" y="-35" width="140" height="70" rx="12" fill="url(#dmc-t)"/><path d="M0-26V26" stroke="#8c7d57"/><g fill="#14161a" stroke="none"><circle cx="-48" cy="-16" r="7"/><circle cx="-35" cy="0" r="7"/><circle cx="-22" cy="16" r="7"/><circle cx="22" cy="-16" r="7"/><circle cx="48" cy="-16" r="7"/><circle cx="22" cy="16" r="7"/><circle cx="48" cy="16" r="7"/><circle cx="35" cy="0" r="7"/></g></g><g transform="translate(228 138) rotate(6)"><rect x="-70" y="-35" width="140" height="70" rx="12" fill="#000" opacity=".25" transform="translate(5 8)" stroke="none"/><rect x="-70" y="-35" width="140" height="70" rx="12" fill="url(#dmc-t)"/><path d="M0-26V26" stroke="#8c7d57"/><g fill="#14161a" stroke="none"><circle cx="-35" cy="0" r="7"/><circle cx="-48" cy="-16" r="7"/><circle cx="-22" cy="16" r="7"/><circle cx="22" cy="-16" r="7"/><circle cx="48" cy="16" r="7"/><circle cx="35" cy="0" r="7"/><circle cx="22" cy="16" r="7"/><circle cx="48" cy="-16" r="7"/></g></g><g transform="translate(290 200) rotate(80)"><rect x="-70" y="-35" width="140" height="70" rx="12" fill="#000" opacity=".25" transform="translate(5 8)" stroke="none"/><rect x="-70" y="-35" width="140" height="70" rx="12" fill="url(#dmc-t)"/><path d="M0-26V26" stroke="#8c7d57"/><g fill="#14161a" stroke="none"><circle cx="-35" cy="0" r="7"/><circle cx="35" cy="0" r="7"/><circle cx="22" cy="-16" r="7"/><circle cx="48" cy="16" r="7"/><circle cx="22" cy="16" r="7"/><circle cx="48" cy="-16" r="7"/></g></g></g></svg>`;
})();
