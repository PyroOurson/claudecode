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
  const YZ_SHORT = ['Aces', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', '3 of a Kind', '4 of a Kind', 'Full House', 'Sm. Straight', 'Lg. Straight', 'YAHTZEE', 'Chance'];
  const YZ_HINT = ['Total of 1s', 'Total of 2s', 'Total of 3s', 'Total of 4s', 'Total of 5s', 'Total of 6s', 'Sum of all dice', 'Sum of all dice', '25', '30', '40', '50', 'Sum of all dice'];
  const YZ_PAR = [2.1, 5.3, 8.6, 12.1, 15.7, 19.2, 21.7, 13.1, 22.6, 29.5, 32.7, 16.9, 22];

  const yzCnt = d => { const k = [0, 0, 0, 0, 0, 0, 0]; for (const v of d) k[v]++; return k; };
  const yzSum = d => d[0] + d[1] + d[2] + d[3] + d[4];

  function yzBase(c, d) {
    const k = yzCnt(d);
    if (c < 6) return k[c + 1] * (c + 1);
    const mx = Math.max(k[1], k[2], k[3], k[4], k[5], k[6]);
    if (c === 6) return mx >= 3 ? yzSum(d) : 0;
    if (c === 7) return mx >= 4 ? yzSum(d) : 0;
    if (c === 8) return k.includes(3) && k.includes(2) ? 25 : 0;
    if (c === 9) return (k[1] && k[2] && k[3] && k[4]) || (k[2] && k[3] && k[4] && k[5]) || (k[3] && k[4] && k[5] && k[6]) ? 30 : 0;
    if (c === 10) return (k[1] && k[2] && k[3] && k[4] && k[5]) || (k[2] && k[3] && k[4] && k[5] && k[6]) ? 40 : 0;
    if (c === 11) return mx === 5 ? 50 : 0;
    return yzSum(d);
  }

  function yzNew(n) {
    return { n, turn: 0, round: 1, rolls: 0, dice: [1, 1, 1, 1, 1], held: [false, false, false, false, false], sh: Array.from({ length: n }, () => ({ s: Array(13).fill(null), yb: 0 })), over: false };
  }

  function yzOptions(sh, d) {
    const yz = d[0] === d[1] && d[1] === d[2] && d[2] === d[3] && d[3] === d[4];
    const out = [];
    if (yz && sh.s[11] !== null) {
      const b = sh.s[11] === 50 ? 1 : 0, f = d[0] - 1, sum = yzSum(d);
      if (sh.s[f] === null) return [{ c: f, pts: 5 * d[0], j: 1, b }];
      for (let c = 6; c < 13; c++) if (c !== 11 && sh.s[c] === null) out.push({ c, pts: c === 8 ? 25 : c === 9 ? 30 : c === 10 ? 40 : sum, j: 1, b });
      if (out.length) return out;
      for (let c = 0; c < 6; c++) if (sh.s[c] === null) out.push({ c, pts: 0, j: 1, b });
      return out;
    }
    for (let c = 0; c < 13; c++) if (sh.s[c] === null) out.push({ c, pts: yzBase(c, d), j: 0, b: 0 });
    return out;
  }

  function yzTot(sh) {
    let up = 0, lo = 0, open = 0, room = 0;
    for (let c = 0; c < 6; c++) { if (sh.s[c] === null) { open++; room += 5 * (c + 1); } else up += sh.s[c]; }
    for (let c = 6; c < 13; c++) lo += sh.s[c] || 0;
    const bonus = up >= 63 ? 35 : 0, yb = sh.yb * 100;
    return { up, bonus, lo, yb, total: up + bonus + lo + yb, dead: up < 63 && up + room < 63, need: Math.max(0, 63 - up) };
  }

  function yzApply(S, a, R, fx) {
    if (S.over) return false;
    if (a.k === 'roll') {
      if (S.rolls >= 3) return false;
      if (S.rolls === 0) S.held = [false, false, false, false, false];
      const idx = [];
      for (let i = 0; i < 5; i++) if (!S.held[i]) { S.dice[i] = 1 + rint(6, R); idx.push(i); }
      if (!idx.length) return false;
      S.rolls++;
      fx.push({ k: 'roll', idx, vals: S.dice.slice(), by: S.turn, first: S.rolls === 1 });
      return true;
    }
    if (a.k === 'hold') {
      if (S.rolls < 1 || S.rolls > 2 || !(a.i >= 0 && a.i < 5)) return false;
      S.held[a.i] = !S.held[a.i];
      fx.push({ k: 'hold', held: S.held.slice() });
      return true;
    }
    if (a.k === 'holds') {
      if (S.rolls < 1 || S.rolls > 2 || !Array.isArray(a.flags) || a.flags.length !== 5) return false;
      const nf = a.flags.map(Boolean);
      if (nf.every((v, i) => v === S.held[i])) return true;
      S.held = nf;
      fx.push({ k: 'hold', held: nf.slice() });
      return true;
    }
    if (a.k === 'score') {
      if (S.rolls < 1) return false;
      const sh = S.sh[S.turn], o = yzOptions(sh, S.dice).find(x => x.c === a.c);
      if (!o) return false;
      sh.s[o.c] = o.pts;
      if (o.b) sh.yb++;
      const p = S.turn;
      S.turn = (S.turn + 1) % S.n;
      if (S.turn === 0) S.round++;
      S.rolls = 0; S.held = [false, false, false, false, false];
      if (S.round > 13) S.over = true;
      fx.push({ k: 'score', p, c: o.c, pts: o.pts, j: o.j, b: o.b, over: S.over });
      return true;
    }
    return false;
  }

  let YZ_MS = null, YZ_IDX = null, YZ_HO = null;
  const YZ_TR = new Map();

  function yzInit() {
    if (YZ_MS) return;
    YZ_MS = []; YZ_IDX = new Map();
    for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) for (let c = b; c <= 6; c++) for (let d = c; d <= 6; d++) for (let e = d; e <= 6; e++) {
      const dice = [a, b, c, d, e], cnt = yzCnt(dice).slice(1);
      YZ_IDX.set(cnt.join(''), YZ_MS.length); YZ_MS.push({ dice, cnt });
    }
    YZ_HO = YZ_MS.map(m => {
      const out = [];
      const rec = (i, cur, tot) => {
        if (i === 6) { if (tot < 5) out.push(cur.slice()); return; }
        for (let n = 0; n <= m.cnt[i]; n++) { cur[i] = n; rec(i + 1, cur, tot + n); }
        cur[i] = 0;
      };
      rec(0, [0, 0, 0, 0, 0, 0], 0);
      return out;
    });
  }

  function yzTrans(h) {
    const key = h.join('');
    let t = YZ_TR.get(key);
    if (t) return t;
    const r = 5 - h.reduce((a, b) => a + b, 0), idx = [], pr = [];
    const fact = [1, 1, 2, 6, 24, 120];
    const rec = (i, left, cur, w) => {
      if (i === 5) {
        const add = cur.concat([left]);
        const prob = fact[r] / (w * fact[left]) / Math.pow(6, r);
        idx.push(YZ_IDX.get(h.map((x, j) => x + add[j]).join(''))); pr.push(prob);
        return;
      }
      for (let n = 0; n <= left; n++) rec(i + 1, left - n, cur.concat([n]), w * fact[n]);
    };
    rec(0, r, [], 1);
    t = { idx, pr }; YZ_TR.set(key, t);
    return t;
  }

  function yzBonusP(delta, nOpen) {
    if (!nOpen) return delta >= 0 ? 1 : 0;
    return 1 / (1 + Math.exp(-1.7 * delta / (3.4 * Math.sqrt(nOpen) + .8)));
  }

  function yzBot(S, lvl, R = Math.random) {
    yzInit();
    const sh = S.sh[S.turn], left = 3 - S.rolls;
    let delta = 0, nOpen = 0;
    for (let c = 0; c < 6; c++) { if (sh.s[c] === null) nOpen++; else delta += sh.s[c] - 3 * (c + 1); }
    const pB = yzBonusP(delta, nOpen);
    const val = o => {
      let v = o.pts + (o.b ? 100 : 0);
      if (lvl === 'Easy') return v;
      v -= YZ_PAR[o.c];
      if (lvl === 'Hard' && o.c < 6) v += 35 * (yzBonusP(delta + o.pts - 3 * (o.c + 1), nOpen - 1) - pB);
      return v;
    };
    const best = ms => {
      let bo = null, bv = -1e9;
      for (const o of yzOptions(sh, ms.dice)) { const v = val(o); if (v > bv) { bv = v; bo = o; } }
      return { o: bo, v: bv };
    };
    const V = [new Float64Array(YZ_MS.length)];
    YZ_MS.forEach((m, i) => { V[0][i] = best(m).v; });
    const depth = lvl === 'Hard' ? left : Math.min(1, left);
    for (let k = 1; k < depth; k++) {
      const Vk = new Float64Array(YZ_MS.length), Vp = V[k - 1];
      for (let i = 0; i < YZ_MS.length; i++) {
        let bv = V[0][i];
        for (const h of YZ_HO[i]) { const t = yzTrans(h); let e = 0; for (let j = 0; j < t.idx.length; j++) e += t.pr[j] * Vp[t.idx[j]]; if (e > bv) bv = e; }
        Vk[i] = bv;
      }
      V.push(Vk);
    }
    const di = YZ_IDX.get(yzCnt(S.dice).slice(1).join(''));
    const stop = best(YZ_MS[di]);
    let bh = null, bv = -1e9;
    if (depth > 0) {
      const Vp = V[depth - 1], hs = YZ_HO[di];
      for (const h of hs) { const t = yzTrans(h); let e = 0; for (let j = 0; j < t.idx.length; j++) e += t.pr[j] * Vp[t.idx[j]]; if (e > bv) { bv = e; bh = h; } }
    }
    if (lvl !== 'Hard' && depth > 0 && R() < (lvl === 'Easy' ? .4 : .05)) bh = YZ_HO[di][rint(YZ_HO[di].length, R)], bv = 1e9;
    if (!bh || stop.v >= bv) {
      let c = stop.o.c;
      if (lvl !== 'Hard' && R() < (lvl === 'Easy' ? .3 : .05)) { const os = yzOptions(sh, S.dice); c = os[rint(os.length, R)].c; }
      return { stop: true, c, ev: stop.v };
    }
    const rem = bh.slice(), flags = S.dice.map(v => { if (rem[v - 1] > 0) { rem[v - 1]--; return true; } return false; });
    return { stop: false, hold: flags, ev: bv };
  }

  const m3 = {
    mul(a, b) {
      return [
        a[0] * b[0] + a[1] * b[3] + a[2] * b[6], a[0] * b[1] + a[1] * b[4] + a[2] * b[7], a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
        a[3] * b[0] + a[4] * b[3] + a[5] * b[6], a[3] * b[1] + a[4] * b[4] + a[5] * b[7], a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
        a[6] * b[0] + a[7] * b[3] + a[8] * b[6], a[6] * b[1] + a[7] * b[4] + a[8] * b[7], a[6] * b[2] + a[7] * b[5] + a[8] * b[8]
      ];
    },
    ax(x, y, z, ang) {
      const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
      return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c];
    },
    v(m, p) { return [m[0] * p[0] + m[1] * p[1] + m[2] * p[2], m[3] * p[0] + m[4] * p[1] + m[5] * p[2], m[6] * p[0] + m[7] * p[1] + m[8] * p[2]]; }
  };

  const YZ_ID = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const YZ_UP = [
    null,
    YZ_ID,
    m3.ax(1, 0, 0, -Math.PI / 2),
    m3.ax(0, 1, 0, -Math.PI / 2),
    m3.ax(0, 1, 0, Math.PI / 2),
    m3.ax(1, 0, 0, Math.PI / 2),
    m3.ax(1, 0, 0, Math.PI)
  ];

  const YZ_FACES = [
    { v: 1, n: [0, 0, 1], u: [1, 0, 0], w: [0, 1, 0] },
    { v: 6, n: [0, 0, -1], u: [1, 0, 0], w: [0, -1, 0] },
    { v: 2, n: [0, -1, 0], u: [1, 0, 0], w: [0, 0, 1] },
    { v: 5, n: [0, 1, 0], u: [1, 0, 0], w: [0, 0, -1] },
    { v: 3, n: [1, 0, 0], u: [0, 1, 0], w: [0, 0, 1] },
    { v: 4, n: [-1, 0, 0], u: [0, 1, 0], w: [0, 0, -1] }
  ];

  const YZ_PIP = [
    [], [[0, 0]], [[-.5, -.5], [.5, .5]], [[-.5, -.5], [0, 0], [.5, .5]], [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]],
    [[-.5, -.5], [.5, -.5], [0, 0], [-.5, .5], [.5, .5]], [[-.5, -.5], [.5, -.5], [-.5, 0], [.5, 0], [-.5, .5], [.5, .5]]
  ];

  const YZ_LIGHT = (() => { const l = [-.38, -.5, .78], n = Math.hypot(l[0], l[1], l[2]); return l.map(x => x / n); })();

  function yzRest(v, yaw) { return m3.mul(m3.ax(0, 0, 1, yaw), YZ_UP[v]); }

  function yzDie(c, G, x, y, z, R, v, h, o) {
    const cp = G.cp, sp = G.sp;
    const P = (X, Y, Z) => [G.ox + X, G.oy - (Y * cp + Z * sp)];
    const lift = z * sp;
    const hs = h * (1 + Math.max(0, z - h) * .0022);
    const faces = [];
    for (const f of YZ_FACES) {
      const nw = m3.v(R, f.n);
      if (-nw[1] * sp + nw[2] * cp <= .02) continue;
      const U = m3.v(R, f.u), W = m3.v(R, f.w);
      const c0 = [x + nw[0] * hs, y + nw[1] * hs, z + nw[2] * hs];
      const pc = P(c0[0], c0[1], c0[2]), pu = P(c0[0] + U[0] * hs, c0[1] + U[1] * hs, c0[2] + U[2] * hs), pw = P(c0[0] + W[0] * hs, c0[1] + W[1] * hs, c0[2] + W[2] * hs);
      faces.push({ f, nw, pc, ux: pu[0] - pc[0], uy: pu[1] - pc[1], wx: pw[0] - pc[0], wy: pw[1] - pc[1] });
    }
    c.save();
    if (o.alpha != null) c.globalAlpha = o.alpha;
    const sc = P(x, y, 0), sr = hs * 1.22, sa = clamp(.34 - (z - h) * .0022, .08, .34);
    c.fillStyle = `rgba(0,0,0,${sa})`; c.beginPath(); c.ellipse(sc[0] + hs * .14 + (z - h) * .07, sc[1] + hs * .1, sr, sr * cp * .92, 0, 0, TAU); c.fill();
    if (o.ring) {
      c.strokeStyle = o.ring; c.lineWidth = Math.max(2, hs * .12); c.globalAlpha = (o.alpha == null ? 1 : o.alpha) * (o.ringA == null ? 1 : o.ringA);
      c.beginPath(); c.ellipse(sc[0], sc[1] + hs * .06, hs * 1.48, hs * 1.48 * cp, 0, 0, TAU); c.stroke();
      c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    }
    c.fillStyle = '#b7aa86'; c.strokeStyle = '#b7aa86'; c.lineJoin = 'round'; c.lineWidth = hs * .16;
    for (const q of faces) {
      c.beginPath();
      const k = .93;
      c.moveTo(q.pc[0] + (-q.ux - q.wx) * k, q.pc[1] + (-q.uy - q.wy) * k);
      c.lineTo(q.pc[0] + (q.ux - q.wx) * k, q.pc[1] + (q.uy - q.wy) * k);
      c.lineTo(q.pc[0] + (q.ux + q.wx) * k, q.pc[1] + (q.uy + q.wy) * k);
      c.lineTo(q.pc[0] + (-q.ux + q.wx) * k, q.pc[1] + (-q.uy + q.wy) * k);
      c.closePath(); c.fill(); c.stroke();
    }
    for (const q of faces) {
      const lit = Math.max(0, q.nw[0] * YZ_LIGHT[0] + q.nw[1] * YZ_LIGHT[1] + q.nw[2] * YZ_LIGHT[2]);
      c.save();
      c.transform(q.ux, q.uy, q.wx, q.wy, q.pc[0], q.pc[1]);
      c.beginPath(); c.roundRect(-.9, -.9, 1.8, 1.8, .26);
      const g = c.createLinearGradient(-.9, -.9, .9, .9);
      if (o.tint) { g.addColorStop(0, '#fff3c4'); g.addColorStop(1, '#f3d27a'); }
      else { g.addColorStop(0, '#fffef6'); g.addColorStop(1, '#efe6cb'); }
      c.fillStyle = g; c.fill();
      c.fillStyle = `rgba(70,45,10,${(1 - lit) * .42 + .03})`; c.fill();
      c.lineWidth = .05; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
      const pr = q.f.v === 1 ? .27 : .165, col = q.f.v === 1 ? '#c3281f' : '#17181c';
      for (const [px, py] of YZ_PIP[q.f.v]) {
        c.fillStyle = col; c.beginPath(); c.arc(px, py, pr, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(px - pr * .3, py - pr * .3, pr * .4, 0, TAU); c.fill();
      }
      c.restore();
    }
    c.restore();
    return P(x, y, z);
  }

  function yzCup(c, x, y, rot, sc, glow) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(sc, sc);
    if (glow > 0) {
      const g = c.createRadialGradient(0, -56, 10, 0, -56, 120);
      g.addColorStop(0, `rgba(255,214,90,${.5 * glow})`); g.addColorStop(1, 'rgba(255,214,90,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, -56, 120, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(5, 6, 46, 11, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(-50, 0, 50, 0);
    g.addColorStop(0, '#4e170d'); g.addColorStop(.3, '#b8472c'); g.addColorStop(.55, '#a43a22'); g.addColorStop(1, '#40130a');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-36, 0); c.bezierCurveTo(-39, -40, -45, -80, -50, -112); c.lineTo(50, -112); c.bezierCurveTo(45, -80, 39, -40, 36, 0);
    c.quadraticCurveTo(0, 20, -36, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,225,170,.5)'; c.lineWidth = 1.6; c.setLineDash([5, 4]);
    c.beginPath(); c.moveTo(-40, -22); c.quadraticCurveTo(0, -2, 40, -22); c.stroke();
    c.beginPath(); c.moveTo(-47, -92); c.quadraticCurveTo(0, -78, 47, -92); c.stroke();
    c.setLineDash([]);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(-26, -100); c.bezierCurveTo(-30, -70, -28, -40, -24, -14); c.lineTo(-16, -14); c.bezierCurveTo(-20, -40, -22, -70, -18, -100); c.fill();
    c.fillStyle = '#d6aa4f'; c.beginPath(); c.ellipse(0, -112, 53, 15, 0, 0, TAU); c.fill();
    c.fillStyle = '#1c0a06'; c.beginPath(); c.ellipse(0, -112, 46, 11.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#4a1d12'; c.beginPath(); c.ellipse(0, -110, 40, 7, 0, 0, TAU); c.fill();
    c.restore();
  }

  const yzRules = `<div class="gx-rules">
<h4>Goal</h4><p>Score the most points over 13 rounds. Each round you fill exactly one box of your score sheet.</p>
<h4>Your turn</h4><p>Roll five dice up to three times. After the first and second roll tap the dice you want to keep, the others are rolled again. You may score after any roll, then pick one open box. If a roll fits nothing you must put a zero in a box.</p>
<h4>Upper section</h4><p>Aces to Sixes score the total of the matching dice. Reach 63 or more in the upper section (three of each number) for a 35 point bonus.</p>
<h4>Lower section</h4><p>Three of a Kind and Four of a Kind score the total of all dice. Full House (three and two) 25. Small Straight (four in a row) 30. Large Straight (five in a row) 40. YAHTZEE (five alike) 50. Chance scores the total of all dice.</p>
<h4>Yahtzee bonus and Joker</h4><p>Another YAHTZEE after you scored 50 in the YAHTZEE box earns 100 bonus points. It is also a Joker and must be placed: first in the matching upper box if open. Otherwise in any open lower box (Full House, Small and Large Straight then score their full value). With none open, put a zero in any open upper box. After a zero in the YAHTZEE box the Joker still applies but there is no bonus.</p>
<h4>Controls</h4><p>Tap the cup or <kbd>Space</kbd> to roll. Tap a die or press <kbd>1</kbd>-<kbd>5</kbd> to hold it. Tap a box on your sheet (or <kbd>&uarr;</kbd><kbd>&darr;</kbd>), then tap it again, press <kbd>Enter</kbd> or the Score button. <kbd>H</kbd> shows a hint.</p></div>`;

  const yzLogo = `<svg viewBox="0 0 220 74" width="180" height="61" style="display:block;margin:2px auto 6px"><g transform="translate(46 40) rotate(-14)"><rect x="-22" y="-22" width="44" height="44" rx="9" fill="#fffbe9" stroke="#b7aa86" stroke-width="3"/><g fill="#17181c"><circle cx="-10" cy="-10" r="4.6"/><circle cx="10" cy="-10" r="4.6"/><circle cx="-10" cy="0" r="4.6"/><circle cx="10" cy="0" r="4.6"/><circle cx="-10" cy="10" r="4.6"/><circle cx="10" cy="10" r="4.6"/></g></g><g transform="translate(110 36) rotate(8)"><rect x="-22" y="-22" width="44" height="44" rx="9" fill="#fffbe9" stroke="#b7aa86" stroke-width="3"/><circle cx="0" cy="0" r="7.5" fill="#c3281f"/></g><g transform="translate(174 40) rotate(-6)"><rect x="-22" y="-22" width="44" height="44" rx="9" fill="#fffbe9" stroke="#b7aa86" stroke-width="3"/><g fill="#17181c"><circle cx="-10" cy="-10" r="4.6"/><circle cx="10" cy="-10" r="4.6"/><circle cx="0" cy="0" r="4.6"/><circle cx="-10" cy="10" r="4.6"/><circle cx="10" cy="10" r="4.6"/></g></g></svg>`;

  const yzGeom = port => {
    const g = port ? {
      W: 430, H: 726, floor: { x0: 22, x1: 408, y0: 68, y1: 288 }, tray: { x: 8, y: 52, w: 414, h: 246 }, h: 21, railH: 64,
      cup: { x: 54, y: 372 }, cs: .62, shake: { x: 215, y: 214 }, sheet: { x: 8, y: 384, w: 414, h: 334 },
      roll: { x: 100, y: 314, w: 158, h: 58 }, score: { x: 266, y: 314, w: 156, h: 58 }, top: { x: 6, y: 6, w: 418, h: 42 }
    } : {
      W: 960, H: 640, floor: { x0: 30, x1: 494, y0: 92, y1: 428 }, tray: { x: 14, y: 56, w: 496, h: 388 }, h: 28, railH: 84,
      cup: { x: 86, y: 606 }, cs: 1, shake: { x: 262, y: 236 }, sheet: { x: 526, y: 12, w: 422, h: 616 },
      roll: { x: 160, y: 500, w: 176, h: 76 }, score: { x: 344, y: 500, w: 164, h: 76 }, top: { x: 8, y: 8, w: 504, h: 44 }
    };
    g.sp = Math.sin(.42); g.cp = Math.cos(.42);
    const f = g.floor;
    g.ox = (f.x0 + f.x1) / 2; g.oy = (f.y0 + f.y1) / 2; g.wh = (f.x1 - f.x0) / 2; g.dh = (f.y1 - f.y0) / 2 / g.cp;
    g.yr = -g.dh + g.railH / 2 / g.cp;
    g.zy0 = -g.dh + (g.railH + 8) / g.cp;
    g.slot = i => -g.wh + (i + .5) * (2 * g.wh / 5);
    return g;
  };

  Ameplay.register({
    id: 'yahtzee', engine: { yzNew, yzApply, yzBot, yzTot },
    title: 'Yahtzee',
    category: 'Board',
    tint: '#c8342a',
    blurb: 'The classic dice game: shake the cup, hold your keepers, fill the official score sheet. Joker rules, smart bots, 1 to 6 players, and online play.',
    help: 'Tap the cup or <kbd>Space</kbd> to roll · tap dice (or <kbd>1</kbd>-<kbd>5</kbd>) to hold · tap a box twice, or <kbd>&uarr;</kbd><kbd>&darr;</kbd> + <kbd>Enter</kbd> to score · <kbd>H</kbd> hint',
    better: 'high',
    format: v => v + ' pts',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="26" width="24" height="24" rx="5" transform="rotate(-10 20 38)"/><rect x="34" y="12" width="22" height="22" rx="5" transform="rotate(12 45 23)"/><circle cx="14" cy="32" r="1.8" fill="currentColor"/><circle cx="26" cy="32" r="1.8" fill="currentColor"/><circle cx="20" cy="38" r="1.8" fill="currentColor"/><circle cx="14" cy="44" r="1.8" fill="currentColor"/><circle cx="26" cy="44" r="1.8" fill="currentColor"/><circle cx="45" cy="23" r="2.2" fill="currentColor"/></svg>',
    css: baseCss('yahtzee', '#f4c542') + `
.gm-yahtzee .yz-wrap{position:relative;max-width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(30,12,4,.4);touch-action:manipulation;background:#4b2d18;--u:1px}
.gm-yahtzee .yz-wrap>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gm-yahtzee .yz-wrap .gx-box{background:linear-gradient(#4a2f1d,#2a190e);border-color:rgba(255,255,255,.18)}
.gm-yahtzee .gx-stat{font-size:calc(var(--u)*15);line-height:1.2}
.gm-yahtzee .yz-btn{position:absolute;pointer-events:auto;border:0;border-radius:calc(var(--u)*16);font:900 calc(var(--u)*24)/1.05 var(--sans);color:#1b130a;background:linear-gradient(#ffd75a,#f0a91f);box-shadow:inset 0 calc(var(--u)*-5) 0 rgba(0,0,0,.2),0 calc(var(--u)*6) calc(var(--u)*14) rgba(0,0,0,.35);transition:transform .12s,filter .2s,opacity .2s;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 calc(var(--u)*6)}
.gm-yahtzee .yz-btn small{font:800 calc(var(--u)*13) var(--sans);opacity:.75;margin-top:calc(var(--u)*2)}
.gm-yahtzee .yz-btn:hover{filter:brightness(1.08)}
.gm-yahtzee .yz-btn:active{transform:translateY(calc(var(--u)*2))}
.gm-yahtzee .yz-btn.go{background:linear-gradient(#7be08a,#2f9d49);color:#0c2a14}
.gm-yahtzee .yz-btn.zero{background:linear-gradient(#ff9a8a,#d4412e);color:#fff}
.gm-yahtzee .yz-btn[hidden]{display:none}
.gm-yahtzee .yz-btn:disabled{opacity:.35;pointer-events:none;filter:grayscale(.5)}
.gm-yahtzee .gx-net{right:auto;left:8px}
.gm-yahtzee .yz-sheet{position:absolute;pointer-events:auto;background:#fbf5e4;border-radius:calc(var(--u)*12);box-shadow:0 calc(var(--u)*6) calc(var(--u)*18) rgba(0,0,0,.45),inset 0 0 0 calc(var(--u)*3) #c8342a;overflow:hidden;color:#2a2218;font-family:var(--sans);padding:calc(var(--u)*5)}
.gm-yahtzee .yz-sheet table{width:100%;height:100%;border-collapse:collapse;table-layout:fixed}
.gm-yahtzee .yz-sheet td,.gm-yahtzee .yz-sheet th{padding:0 calc(var(--u)*2);text-align:center;font:800 calc(var(--u)*13)/1 var(--sans);border-bottom:calc(var(--u)*1) solid rgba(90,60,20,.22);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.gm-yahtzee .yz-sheet .lab{width:32%;text-align:left;padding-left:calc(var(--u)*6);font-weight:900;color:#3a2b14}
.gm-yahtzee .yz-sheet .lab small{font:700 calc(var(--u)*10) var(--sans);color:#9a8a68;margin-left:calc(var(--u)*5)}
.gm-yahtzee .yz-sheet th{font:900 calc(var(--u)*12) var(--sans);color:#3a2b14;border-bottom:calc(var(--u)*2) solid #c8342a}
.gm-yahtzee .yz-sheet th.lab{color:#c8342a;font-size:calc(var(--u)*17);letter-spacing:.5px}
.gm-yahtzee .yz-sheet th i{display:inline-block;width:calc(var(--u)*9);height:calc(var(--u)*9);border-radius:50%;margin-right:calc(var(--u)*4);border:calc(var(--u)*1.5) solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25);vertical-align:calc(var(--u)*-1)}
.gm-yahtzee .yz-sheet tr.sum td,.gm-yahtzee .yz-sheet tr.sum th{background:#efe4c4;font-weight:900}
.gm-yahtzee .yz-sheet tr.sum .lab{color:#6a5430}
.gm-yahtzee .yz-sheet tr.tot td,.gm-yahtzee .yz-sheet tr.tot th{background:#3a2b14;color:#ffe58a;font-size:calc(var(--u)*15);border-bottom:0}
.gm-yahtzee .yz-sheet tr.tot .lab{color:#ffe58a;font-size:calc(var(--u)*13)}
.gm-yahtzee .yz-sheet tr.gap td{border-bottom:calc(var(--u)*2) solid #c8342a}
.gm-yahtzee .yz-sheet td.me,.gm-yahtzee .yz-sheet th.me{background-image:linear-gradient(rgba(200,52,42,.07),rgba(200,52,42,.07))}
.gm-yahtzee .yz-sheet td.cur,.gm-yahtzee .yz-sheet th.cur{background-color:#fff0b8}
.gm-yahtzee .yz-sheet tr.sum td.cur,.gm-yahtzee .yz-sheet tr.tot td.cur{filter:brightness(1.1)}
.gm-yahtzee .yz-sheet td.pv{color:#9b8f77;font-style:italic;font-weight:700}
.gm-yahtzee .yz-sheet td.ok{cursor:pointer;color:#2a7a3b;font-style:normal;font-weight:900;background:rgba(80,190,100,.14)}
.gm-yahtzee .yz-sheet td.ok.zero{color:#b3392b;background:rgba(220,90,70,.1)}
.gm-yahtzee .yz-sheet td.ok:hover{background:rgba(80,190,100,.34)}
.gm-yahtzee .yz-sheet td.ok.zero:hover{background:rgba(220,90,70,.28)}
.gm-yahtzee .yz-sheet td.sel{background:#4caf5c!important;color:#fff!important;font-style:normal;box-shadow:inset 0 0 0 calc(var(--u)*2) #1f7a32}
.gm-yahtzee .yz-sheet td.sel.zero{background:#d4412e!important;box-shadow:inset 0 0 0 calc(var(--u)*2) #8f2416}
.gm-yahtzee .yz-sheet td.flash{animation:yz-fl 1.3s ease-out}
.gm-yahtzee .yz-sheet td.dim{color:#bbb09a}
.gm-yahtzee .yz-sheet td.hint{box-shadow:inset 0 0 0 calc(var(--u)*2.5) #4a8fe8}
@keyframes yz-fl{0%{background:#ffd75a;transform:scale(1.12)}100%{transform:none}}
.gm-yahtzee .yz-wrap.yz-port .gx-opt>span{flex:none}
.gm-yahtzee .yz-port .yz-sheet td{font-size:calc(var(--u)*15.5)}
.gm-yahtzee .yz-port .yz-sheet th{font-size:calc(var(--u)*13)}
.gm-yahtzee .yz-port .yz-sheet th.lab{font-size:calc(var(--u)*19)}
.gm-yahtzee .yz-port .yz-sheet th i{width:calc(var(--u)*8);height:calc(var(--u)*8);margin-right:calc(var(--u)*3)}
.gm-yahtzee .yz-port .yz-sheet .lab small{display:none}
.gm-yahtzee .yz-port .yz-sheet tr.tot td{font-size:calc(var(--u)*17)}
.gm-yahtzee .yz-port .yz-sheet tr.tot .lab{font-size:calc(var(--u)*15)}
`,
    mount(root, api) {
      const opt = Object.assign({ n: 2, diff: 'Normal', fast: false, prev: true, best: 0 }, api.load() || {});
      if (!['Easy', 'Normal', 'Hard'].includes(opt.diff)) opt.diff = 'Normal';
      const save = () => api.save(opt);
      const au = audioKit(api);
      const wrap = document.createElement('div'); wrap.className = 'gx-wrap yz-wrap';
      const cv = document.createElement('canvas');
      const ui = document.createElement('div'); ui.className = 'gx-ui';
      ui.innerHTML = `<div class="gx-top"><button class="gx-ico" data-u="menu" aria-label="Menu" hidden>${ICON.menu}</button><div class="gx-stat"></div><button class="gx-ico" data-u="hint" aria-label="Hint" hidden>${ICON.hint}</button><button class="gx-ico" data-u="help" aria-label="Rules">${ICON.help}</button></div><div class="yz-sheet" hidden></div><button class="yz-btn" data-u="roll" hidden></button><button class="yz-btn go" data-u="score" hidden></button><div class="gx-net" hidden><i></i><span>Online</span></div>`;
      wrap.append(cv, ui); root.append(wrap);
      const ctx = cv.getContext('2d');
      const pane = Pane(ui);
      const q = s => ui.querySelector(s);
      const bMenu = q('[data-u=menu]'), bHint = q('[data-u=hint]'), bHelp = q('[data-u=help]'), bRoll = q('[data-u=roll]'), bScore = q('[data-u=score]'), sheetEl = q('.yz-sheet'), statEl = q('.gx-stat'), netEl = q('.gx-net');

      let PORT = null, G = null, W = 960, H = 640, DPR = 1, bgC = null, scene = 'title', S = null, V = null, viewer = 0, busy = 0, uScale = 0;
      const M = { mode: 'cpu', role: 'local', n: 1, names: [], human: [], pids: [], players: [], bots: false, size: 2, tok: 0, hooked: false, bstage: 0, botAt: 0, plan: null, awaiting: 0 };
      const Q = [], fxs = [], die = [], U = { sel: -1, hover: -1, hint: null, hintDice: null, flash: null, banner: null, key: '' };
      let roll = null, cupSt = { x: 0, y: 0, rot: 0, sc: 1 }, overT = 0;
      const K = () => opt.fast ? .62 : 1;

      const nameOf = p => p === viewer ? 'You' : (M.names[p] || 'Player ' + (p + 1));
      const fullName = p => M.names[p] || 'Player ' + (p + 1);
      const toWorld = (sx, sy, z) => ({ x: sx - G.ox, y: ((G.oy - sy) - z * G.sp) / G.cp });
      const proj = (x, y, z) => [G.ox + x, G.oy - (y * G.cp + z * G.sp)];

      function mkDie() { return { v: 1, x: 0, y: 0, yaw: 0, st: 'hid', fl: null, mv: null, held: false, a: 0, R: null }; }
      for (let i = 0; i < 5; i++) die.push(mkDie());

      function buildBg() {
        bgC = document.createElement('canvas'); bgC.width = Math.round(W * DPR); bgC.height = Math.round(H * DPR);
        const c = bgC.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
        const wd = c.createLinearGradient(0, 0, W, H); wd.addColorStop(0, '#6a4326'); wd.addColorStop(.5, '#4a2d18'); wd.addColorStop(1, '#69421f');
        c.fillStyle = wd; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 110; i++) { c.strokeStyle = `rgba(${i % 2 ? '255,215,160' : '25,10,2'},${.03 + Math.random() * .05})`; c.lineWidth = 1 + Math.random() * 2; const y = Math.random() * H; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + 12 * Math.random(), W * .6, y - 12 * Math.random(), W, y + 6); c.stroke(); }
        const t = G.tray, f = G.floor;
        c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect(t.x + 4, t.y + 8, t.w, t.h, 22); c.fill();
        const fr = c.createLinearGradient(t.x, t.y, t.x, t.y + t.h); fr.addColorStop(0, '#8a5a32'); fr.addColorStop(.5, '#6b4223'); fr.addColorStop(1, '#4c2d16');
        c.fillStyle = fr; c.beginPath(); c.roundRect(t.x, t.y, t.w, t.h, 22); c.fill();
        c.strokeStyle = 'rgba(255,225,170,.28)'; c.lineWidth = 2; c.beginPath(); c.roundRect(t.x + 2, t.y + 2, t.w - 4, t.h - 4, 20); c.stroke();
        const wallH = 22;
        const bw = c.createLinearGradient(0, f.y0 - wallH, 0, f.y0); bw.addColorStop(0, '#3c2312'); bw.addColorStop(1, '#5b3a1f');
        c.fillStyle = bw; c.beginPath(); c.moveTo(f.x0 - 8, f.y0 - wallH); c.lineTo(f.x1 + 8, f.y0 - wallH); c.lineTo(f.x1, f.y0); c.lineTo(f.x0, f.y0); c.closePath(); c.fill();
        const fg = c.createRadialGradient((f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, 20, (f.x0 + f.x1) / 2, (f.y0 + f.y1) / 2, (f.x1 - f.x0) * .62);
        fg.addColorStop(0, '#2f8a58'); fg.addColorStop(.7, '#1c6a3f'); fg.addColorStop(1, '#0e472a');
        c.save(); c.beginPath(); c.rect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0); c.clip();
        c.fillStyle = fg; c.fillRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
        for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * .05})`; c.fillRect(f.x0 + Math.random() * (f.x1 - f.x0), f.y0 + Math.random() * (f.y1 - f.y0), 1.3, 1.3); }
        const sh = c.createLinearGradient(0, f.y0, 0, f.y0 + 26); sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = sh; c.fillRect(f.x0, f.y0, f.x1 - f.x0, 26);
        const sl = c.createLinearGradient(f.x0, 0, f.x0 + 22, 0); sl.addColorStop(0, 'rgba(0,0,0,.35)'); sl.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = sl; c.fillRect(f.x0, f.y0, 22, f.y1 - f.y0);
        const sr = c.createLinearGradient(f.x1, 0, f.x1 - 22, 0); sr.addColorStop(0, 'rgba(0,0,0,.35)'); sr.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = sr; c.fillRect(f.x1 - 22, f.y0, 22, f.y1 - f.y0);
        const ry = f.y1 - G.railH;
        c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(f.x0, ry, f.x1 - f.x0, G.railH);
        c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(f.x0, ry, f.x1 - f.x0, 2);
        c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(f.x0, ry + 2, f.x1 - f.x0, 3);
        c.restore();
        c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 3; c.strokeRect(f.x0, f.y0, f.x1 - f.x0, f.y1 - f.y0);
        for (let i = 0; i < 5; i++) {
          const p = proj(G.slot(i), G.yr, 0), sz = G.h * 1.22;
          c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 2; c.setLineDash([5, 5]);
          c.beginPath(); c.roundRect(p[0] - sz, p[1] - sz * G.cp - 1, sz * 2, sz * 2 * G.cp + 2, 8); c.stroke(); c.setLineDash([]);
        }
        c.fillStyle = 'rgba(255,255,255,.3)'; c.font = `900 ${PORT ? 10 : 12}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('HELD DICE', (f.x0 + f.x1) / 2, f.y1 - 8);
      }

      function place(el, r) {
        el.style.left = (r.x / W * 100) + '%'; el.style.top = (r.y / H * 100) + '%'; el.style.width = (r.w / W * 100) + '%'; el.style.height = (r.h / H * 100) + '%';
      }

      function fit(force) {
        const port = (root.clientWidth || 800) < 620;
        if (!force && port === PORT) return;
        PORT = port; G = yzGeom(port); W = G.W; H = G.H;
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        wrap.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px)) * ${(W / H).toFixed(4)}))`;
        wrap.style.aspectRatio = `${W} / ${H}`;
        wrap.classList.toggle('yz-port', port);
        const top = q('.gx-top'); top.style.top = (G.top.y / H * 100) + '%'; top.style.height = (G.top.h / H * 100) + '%';
        top.style.left = (G.top.x / W * 100) + '%'; top.style.width = (G.top.w / W * 100) + '%'; top.style.right = 'auto';
        place(sheetEl, G.sheet); place(bRoll, G.roll); place(bScore, G.score);
        buildBg(); uScale = 0; U.key = '';
        cupSt = { x: G.cup.x, y: G.cup.y, rot: 0, sc: G.cs };
        if (V && scene === 'game') syncDice();
      }
      api.on(window, 'resize', () => fit(false));
      const loc = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };

      const dieSpots = (cnt, keep) => {
        const out = [], h = G.h, x0 = -G.wh + 1.7 * h, x1 = G.wh - 1.7 * h, y0 = G.zy0 + 1.35 * h, y1 = G.dh - 1.7 * h;
        const all = keep.slice();
        for (let n = 0; n < cnt; n++) {
          let best = null, bd = -1;
          for (let t = 0; t < 60; t++) {
            const p = { x: lerp(x0, x1, Math.random()), y: lerp(y0, y1, Math.random()) };
            let md = 1e9; for (const o of all) md = Math.min(md, Math.hypot(o.x - p.x, (o.y - p.y) * 1.05));
            if (md > bd) { bd = md; best = p; }
            if (md > 2.7 * h) break;
          }
          all.push(best); out.push(best);
        }
        return out;
      };
      const restSpots = () => die.filter(d => d.st !== 'hid' && !d.held).map(d => ({ x: d.mv ? d.mv.x1 : d.x, y: d.mv ? d.mv.y1 : d.y }));

      function syncDice() {
        Q.length = 0; roll = null; busy = 0;
        const v = V; if (!v) return;
        const vis = v.rolls > 0, free = [];
        for (let i = 0; i < 5; i++) {
          const d = die[i]; d.fl = null; d.mv = null; d.held = !!v.held[i]; d.v = v.dice[i];
          if (!vis) { d.st = 'hid'; continue; }
          d.st = 'rest';
          if (d.held) { d.x = G.slot(i); d.y = G.yr; d.yaw = 0; } else free.push(i);
        }
        const sp = dieSpots(free.length, []);
        free.forEach((i, k) => { die[i].x = sp[k].x; die[i].y = sp[k].y; die[i].yaw = (Math.random() - .5) * 1.6; });
      }

      function resetV() { V = S; }

      function startRoll(e) {
        const k = K(), t0 = now();
        const idx = e.idx.slice();
        roll = { t0, k, idx, done: false, thrown: 0, vals: e.vals.slice(), by: e.by };
        const sp = dieSpots(idx.length, []);
        idx.forEach((i, n) => {
          const d = die[i]; d.st = 'hid'; d.held = false; d.mv = null; d.v = e.vals[i];
          const T = (950 + Math.random() * 120) * k, rel = (790 + n * 38) * k;
          const z0 = 62 + Math.random() * 40, ee = .42 + Math.random() * .12;
          const g = 1800 / (k * k), arcs = [];
          let tt = 0;
          const fall = Math.sqrt(2 * z0 / g) * 1000;
          arcs.push({ a: 0, b: fall, fall: 1, H: z0 }); tt = fall;
          let hh = z0 * ee * ee;
          while (hh > 1.2 && tt < T - 40) { const dd = 2 * Math.sqrt(2 * hh / g) * 1000; arcs.push({ a: tt, b: tt + dd, H: hh }); tt += dd; hh *= ee * ee; }
          const ax = Math.random() * 2 - 1, ay = Math.random() * 2 - 1, az = Math.random() * 1.4 - .7, nn = Math.hypot(ax, ay, az) || 1;
          d.fl = { rel, T, z0, arcs, ax: ax / nn, ay: ay / nn, az: az / nn, A0: (7 + Math.random() * 5) * (Math.random() < .5 ? -1 : 1), tx: sp[n].x, ty: sp[n].y, yaw: (Math.random() - .5) * 1.7, hits: arcs.slice(1).map(a => ({ t: a.a, v: clamp(a.H / 30, .25, 1), done: false })), x0: 0, y0: 0, started: false };
        });
        busy = t0 + (790 + (idx.length - 1) * 38 + 1060) * k + 80;
        au.rattle(7);
      }

      function mouthPos(tr) {
        const c = cupAt(tr), s = c.sc;
        return { x: c.x + 112 * Math.sin(c.rot) * s, y: c.y - 112 * Math.cos(c.rot) * s };
      }

      function cupAt(tr) {
        const k = roll ? roll.k : 1, t = tr / k, hm = G.cup, sh = G.shake, cs = G.cs, big = cs * (PORT ? 1.15 : 1.05);
        let x = hm.x, y = hm.y, rot = 0, sc = cs;
        if (t < 220) { const p = easeIO(t / 220); x = lerp(hm.x, sh.x, p); y = lerp(hm.y, sh.y, p); sc = lerp(cs, big, p); }
        else if (t < 620) { x = sh.x + Math.sin(t * .05) * 7; y = sh.y + Math.cos(t * .063) * 5; rot = Math.sin(t * .045) * .1; sc = big; }
        else if (t < 860) { const p = easeIO((t - 620) / 240); x = sh.x; y = sh.y; rot = p * 2.0; sc = big; }
        else if (t < 1010) { x = sh.x; y = sh.y; rot = 2.0 + Math.sin((t - 860) * .06) * .05; sc = big; }
        else if (t < 1330) { const p = easeIO((t - 1010) / 320); x = lerp(sh.x, hm.x, p); y = lerp(sh.y, hm.y, p); rot = 2.0 * (1 - p); sc = lerp(big, cs, p); }
        return { x, y, rot, sc };
      }

      function updateDice(tm) {
        for (let i = 0; i < 5; i++) {
          const d = die[i], f = d.fl;
          if (d.st === 'hid' && f && roll) {
            const tr = tm - roll.t0;
            if (tr >= f.rel) {
              const mp = mouthPos(f.rel), w = toWorld(mp.x + (Math.random() - .5) * 18, mp.y + (Math.random() - .5) * 10, f.z0);
              f.x0 = w.x; f.y0 = w.y; f.t0 = roll.t0 + f.rel; d.st = 'fly'; d.x = w.x; d.y = w.y;
              au.die(.5);
            }
          }
          if (d.st === 'fly') {
            const el = tm - f.t0, s = clamp(el / f.T, 0, 1), hp = 1 - Math.pow(1 - s, 2.2);
            d.x = lerp(f.x0, f.tx, hp); d.y = lerp(f.y0, f.ty, hp);
            for (const h of f.hits) if (!h.done && el >= h.t) { h.done = true; au.die(h.v); }
            if (el >= f.T) { d.st = 'rest'; d.x = f.tx; d.y = f.ty; d.yaw = f.yaw; d.fl = null; }
          } else if (d.st === 'mv') {
            const m = d.mv, s = clamp((tm - m.t0) / m.d, 0, 1), p = easeIO(s);
            d.x = lerp(m.x0, m.x1, p); d.y = lerp(m.y0, m.y1, p); d.yaw = lerp(m.yaw0, m.yaw1, p);
            if (s >= 1) { d.st = 'rest'; d.mv = null; }
          } else if (d.st === 'out' && tm - d.a > 460 * K()) { d.st = 'hid'; }
        }
        if (roll && !roll.done && die.every((d, i) => !roll.idx.includes(i) || d.st === 'rest')) { roll.done = true; afterRoll(); }
        if (roll && roll.done && tm - roll.t0 > 1400 * roll.k) roll = null;
      }

      function afterRoll() {
        const v = roll.vals;
        if (v.every(x => x === v[0])) {
          au.win(); U.banner = { t0: now(), text: 'YAHTZEE!' };
          const f = G.floor;
          for (let i = 0; i < 46; i++) fxs.push({ x: G.ox, y: G.oy - 30, vx: (Math.random() - .5) * 420, vy: -120 - Math.random() * 300, c: ['#ffd75a', '#ff6a5a', '#49c9bd', '#9d8cff', '#fff'][i % 5], r: 3 + Math.random() * 3, t0: now(), life: 1400 + Math.random() * 600 });
        }
        U.key = '';
      }

      function dieDims(d, tm) {
        const h = G.h;
        if (d.st === 'rest') return { x: d.x, y: d.y, z: h, R: yzRest(d.v, d.yaw), h };
        if (d.st === 'mv') { const s = clamp((tm - d.mv.t0) / d.mv.d, 0, 1); return { x: d.x, y: d.y, z: h + Math.sin(s * Math.PI) * h * .9, R: yzRest(d.v, d.yaw), h }; }
        if (d.st === 'fly') {
          const f = d.fl, el = tm - f.t0, s = clamp(el / f.T, 0, 1);
          const A = f.A0 * Math.pow(1 - s, 2), R = m3.mul(m3.ax(f.ax, f.ay, f.az, A), yzRest(d.v, f.yaw));
          const ext = h * (Math.abs(R[6]) + Math.abs(R[7]) + Math.abs(R[8]));
          let up = 0;
          for (const a of f.arcs) { if (el < a.b) { const u = clamp((el - a.a) / (a.b - a.a), 0, 1); up = a.fall ? a.H * (1 - u * u) : 4 * a.H * u * (1 - u); break; } }
          return { x: d.x, y: d.y, z: ext + up, R, h };
        }
        if (d.st === 'out') {
          const s = clamp((tm - d.a) / (460 * K()), 0, 1), p = easeIO(s), c = toWorld(G.cup.x, G.cup.y - 40 * G.cs, 0);
          return { x: lerp(d.x, c.x, p), y: lerp(d.y, c.y, p), z: h + Math.sin(s * Math.PI) * 24, R: yzRest(d.v, d.yaw), h: h * (1 - .55 * p), alpha: 1 - Math.pow(p, 2) };
        }
        return null;
      }

      function runFx(e) {
        const k = K(), t = now();
        if (e.k === 'roll') { U.sel = -1; U.hint = null; U.hintDice = null; startRoll(e); }
        else if (e.k === 'hold') {
          const mv = [];
          e.held.forEach((hd, i) => { if (hd !== die[i].held) mv.push(i); });
          const free = restSpots();
          const sp = dieSpots(mv.filter(i => !e.held[i]).length, free);
          let n = 0;
          for (const i of mv) {
            const d = die[i], to = e.held[i] ? { x: G.slot(i), y: G.yr, yaw: 0 } : Object.assign({}, sp[n++], { yaw: (Math.random() - .5) * 1.4 });
            d.held = e.held[i]; d.st = 'mv'; d.mv = { t0: t, d: 300 * k, x0: d.x, y0: d.y, x1: to.x, y1: to.y, yaw0: d.yaw, yaw1: to.yaw };
            au.pop();
          }
          busy = t + (mv.length ? 300 * k : 0);
          U.hintDice = null; U.key = '';
        } else if (e.k === 'score') {
          U.sel = -1; U.hint = null; U.hintDice = null; U.flash = { p: e.p, c: e.c, t };
          die.forEach(d => { if (d.st !== 'hid') { d.st = 'out'; d.a = t; d.held = false; d.fl = null; d.mv = null; } });
          if (e.pts >= 40 || e.b) au.win(); else au.score(e.pts > 0 ? 2 : 1);
          if (e.pts === 0 && !e.b) au.bad();
          if (e.b) U.banner = { t0: t, text: 'BONUS +100' };
          busy = t + 520 * k; U.key = '';
          if (e.over) overT = t + 900;
        }
        statusUpdate();
      }

      function pump() {
        while (Q.length && now() >= busy) runFx(Q.shift());
      }

      function commit(fx) {
        for (const e of fx) Q.push(e);
        if (M.mode === 'online' && M.role === 'host') { api.net.send({ t: 'st', s: S, fx }); if (S.over) svDel('yahtzee'); else svPut('yahtzee', api.net.code, { S, names: M.names, human: M.human }); }
        U.key = '';
      }

      function doEngine(p, a) {
        if (!S || S.over || S.turn !== p) return false;
        const fx = [];
        if (!yzApply(S, a, Math.random, fx)) return false;
        commit(fx);
        return true;
      }

      function act(a) {
        if (M.role === 'guest') { api.net.send({ t: 'act', a }); M.awaiting = now(); return; }
        doEngine(viewer, a);
      }

      const settled = () => !Q.length && now() >= busy && (!roll || roll.done);
      const myTurn = () => scene === 'game' && V && !V.over && V.turn === viewer && M.human[viewer];
      const canAct = () => myTurn() && settled() && !pane.open && !api.paused && !(M.role === 'guest' && M.awaiting && now() - M.awaiting < 600);
      const canRoll = () => canAct() && V.rolls < 3;
      const myOpts = () => (V && myTurn() && V.rolls > 0 && settled()) ? yzOptions(V.sh[viewer], V.dice) : [];

      function doRoll() { if (canRoll()) { au.tick(); act({ k: 'roll' }); } }
      function doHold(i) {
        if (!canAct() || V.rolls < 1 || V.rolls > 2 || die[i].st !== 'rest') return;
        act({ k: 'hold', i });
      }
      function doScore() {
        if (!canAct() || U.sel < 0) return;
        const o = myOpts().find(x => x.c === U.sel); if (!o) return;
        act({ k: 'score', c: o.c });
      }

      function statusUpdate() {
        let t = '';
        if (scene === 'game' && V) {
          const p = V.turn;
          if (V.over) t = 'Game over';
          else if (roll || Q.length || now() < busy) t = p === viewer ? 'Rolling…' : `${fullName(p)} rolls…`;
          else if (p === viewer) {
            const dice = V.dice, yzr = V.rolls > 0 && dice.every(x => x === dice[0]);
            if (V.rolls === 0) t = V.round === 1 && V.n === 1 ? 'Roll the dice' : `Round ${V.round} of 13 · your turn`;
            else if (yzr && V.sh[p].s[11] !== null) t = 'Joker! Pick where to score';
            else if (V.rolls < 3) t = `Roll ${V.rolls} of 3 · hold dice or score`;
            else t = 'Pick a box to score';
          } else t = `${fullName(p)}${M.human[p] ? '' : ''} · round ${V.round} of 13`;
        }
        statEl.textContent = t;
      }

      function hud() {
        const inGame = scene === 'game';
        bMenu.hidden = !inGame;
        bHint.hidden = !(inGame && M.mode !== 'online');
        netEl.hidden = !(inGame && M.mode === 'online');
        sheetEl.hidden = !inGame; if (!inGame) { bRoll.hidden = true; bScore.hidden = true; }
        statusUpdate();
      }

      function sheetHtml() {
        const v = V, n = v.n, tots = v.sh.map(yzTot), opts = myOpts(), cur = v.turn;
        const compact = n >= 5 || (PORT && n >= 4);
        const nm = p => { const s = p === viewer ? 'You' : fullName(p).replace(/ \(bot\)$/, ''); return E(compact ? s.slice(0, 5) : s.slice(0, 8)); };
        const pcls = (p, extra) => `${p === viewer ? 'me ' : ''}${p === cur && !v.over ? 'cur ' : ''}${extra || ''}`;
        let h = '<table><colgroup><col style="width:32%">' + `<col span="${n}" style="width:${68 / n}%">` + '</colgroup><tr><th class="lab">YAHTZEE</th>';
        for (let p = 0; p < n; p++) h += `<th class="${pcls(p)}"><i style="background:${SEAT[p % 6]}"></i>${nm(p)}</th>`;
        h += '</tr>';
        const cell = (p, c) => {
          const sc = v.sh[p].s[c];
          const fl = U.flash && U.flash.p === p && U.flash.c === c && now() - U.flash.t < 1200 ? ' flash' : '';
          if (sc !== null) return `<td class="${pcls(p)}${fl}">${sc}</td>`;
          if (p === viewer && p === cur) {
            const o = opts.find(x => x.c === c);
            if (o) {
              const sel = U.sel === c, z = o.pts === 0 && !o.b ? ' zero' : '', hint = U.hint === c ? ' hint' : '';
              return `<td class="${pcls(p)}ok${z}${sel ? ' sel' : ''}${hint}" data-c="${c}">${opt.prev ? o.pts : ''}</td>`;
            }
            if (opts.length) return `<td class="${pcls(p)}dim"></td>`;
          }
          return `<td class="${pcls(p)}"></td>`;
        };
        const catRow = c => { let r = `<tr${c === 5 ? ' class="gap"' : ''}><td class="lab" title="${YZ_HINT[c]}">${YZ_SHORT[c]}</td>`; for (let p = 0; p < n; p++) r += cell(p, c); return r + '</tr>'; };
        for (let c = 0; c < 6; c++) h += catRow(c);
        h += '<tr class="sum"><td class="lab">Upper total</td>' + tots.map((t, p) => `<td class="${pcls(p)}">${t.up || (v.sh[p].s.slice(0, 6).some(x => x !== null) ? 0 : '')}</td>`).join('') + '</tr>';
        h += '<tr class="sum gap"><td class="lab">Bonus<small>63+ = 35</small></td>' + tots.map((t, p) => {
          const filled = v.sh[p].s.slice(0, 6).some(x => x !== null);
          const s = t.bonus ? '+35' : t.dead ? '0' : filled ? '-' + t.need : '';
          return `<td class="${pcls(p)}"${t.bonus ? ' style="color:#1f7a32"' : t.dead ? ' style="color:#b3392b"' : ' style="color:#8a7a58"'}>${s}</td>`;
        }).join('') + '</tr>';
        for (let c = 6; c < 13; c++) h += catRow(c);
        h += '<tr class="sum"><td class="lab">Yahtzee bonus<small>x100</small></td>' + tots.map((t, p) => `<td class="${pcls(p)}">${t.yb ? '+' + t.yb : ''}</td>`).join('') + '</tr>';
        h += '<tr class="tot"><td class="lab">TOTAL</td>' + tots.map((t, p) => `<td class="${pcls(p)}">${t.total}</td>`).join('') + '</tr></table>';
        return h;
      }

      function renderSheet() {
        if (!V || scene !== 'game') return;
        sheetEl.innerHTML = sheetHtml();
        const tot = yzTot(V.sh[viewer]).total;
        if (M.lastTot !== tot) { M.lastTot = tot; api.score(tot); }
      }

      function renderButtons() {
        const cr = canRoll(), mine = myTurn() && settled() && !pane.open;
        const rl = V ? 3 - V.rolls : 0;
        bRoll.hidden = !(scene === 'game' && V && !V.over && mine && V.rolls < 3);
        if (!bRoll.hidden) bRoll.innerHTML = `Roll<small>${rl} left</small>`;
        bRoll.disabled = !cr;
        const o = U.sel >= 0 ? myOpts().find(x => x.c === U.sel) : null;
        bScore.hidden = !(o && mine);
        if (o) { bScore.innerHTML = `Score ${opt.prev ? o.pts : ''}<small>${YZ_SHORT[o.c]}</small>`; bScore.classList.toggle('zero', o.pts === 0 && !o.b); bScore.classList.toggle('go', !(o.pts === 0 && !o.b)); }
      }

      function refreshUi() {
        const key = [scene, V && V.turn, V && V.rolls, V && V.round, V && V.over, U.sel, settled() ? 1 : 0, pane.open ? 1 : 0, V && V.held.join(''), V && V.dice.join(''), V && JSON.stringify(V.sh), U.hint, M.role, api.paused ? 1 : 0].join('|');
        if (key === U.key) return;
        U.key = key;
        if (V && scene === 'game') { if (V.rolls === 0 || V.turn !== viewer) U.sel = -1; renderSheet(); renderButtons(); statusUpdate(); }
      }

      function showHint() {
        if (!canAct() || M.mode === 'online' || V.rolls < 1) return;
        const pl = yzBot(V, 'Hard');
        if (pl.stop) { U.hint = pl.c; U.hintDice = null; U.sel = pl.c; }
        else { U.hintDice = pl.hold; U.hint = null; }
        U.key = '';
        api.toast(pl.stop ? 'Best: ' + YZ_SHORT[pl.c] : 'Keep the highlighted dice');
      }

      function selectCat(c) {
        if (!canAct()) return;
        const o = myOpts().find(x => x.c === c); if (!o) return;
        if (U.sel === c) { doScore(); return; }
        U.sel = c; au.pop(); U.key = '';
      }

      sheetEl.addEventListener('click', ev => {
        const td = ev.target.closest('td[data-c]'); if (!td) return;
        au.tick(); selectCat(+td.dataset.c);
      });
      bRoll.addEventListener('click', () => doRoll());
      bScore.addEventListener('click', () => { au.tick(); doScore(); });
      bMenu.addEventListener('click', () => { au.tick(); if (pane.open && pane.kind === 'menu') pane.hide(); else showMenu(); });
      bHelp.addEventListener('click', () => { au.tick(); showRules(() => { if (scene === 'title') showTitle(); else pane.hide(); }); });
      bHint.addEventListener('click', () => { au.tick(); showHint(); });

      function dieAt(x, y, tm) {
        let best = -1, bd = 1e9;
        for (let i = 0; i < 5; i++) {
          const d = die[i]; if (d.st !== 'rest') continue;
          const p = proj(d.x, d.y, G.h), r = Math.hypot(x - p[0], y - p[1]);
          if (r < G.h * 1.35 && r < bd) { bd = r; best = i; }
        }
        return best;
      }
      const cupHit = (x, y) => Math.hypot(x - G.cup.x, y - (G.cup.y - 52 * G.cs)) < 66 * G.cs;

      api.on(cv, 'pointerdown', e => {
        if (pane.open || scene !== 'game') return;
        au.tick();
        const p = loc(e);
        const i = dieAt(p.x, p.y);
        if (i >= 0) { doHold(i); return; }
        if (cupHit(p.x, p.y)) doRoll();
      });
      api.on(cv, 'pointermove', e => {
        if (scene !== 'game' || pane.open || e.pointerType !== 'mouse') return;
        const p = loc(e), i = dieAt(p.x, p.y);
        U.hover = i >= 0 && canAct() && V.rolls >= 1 && V.rolls <= 2 ? i : -1;
        cv.style.cursor = U.hover >= 0 || (cupHit(p.x, p.y) && canRoll()) ? 'pointer' : '';
      });

      api.on(window, 'keydown', e => {
        if (!api.alive || pane.open || scene !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key;
        if (k === ' ' || k === 'Enter') {
          e.preventDefault();
          if (U.sel >= 0 && canAct()) doScore();
          else if (canAct() && !canRoll()) { const os = myOpts(); if (os.length) { U.sel = os.reduce((a, o) => o.pts > a.pts ? o : a, os[0]).c; au.pop(); U.key = ''; } }
          else doRoll();
        } else if (k >= '1' && k <= '5') doHold(+k - 1);
        else if (k === 'ArrowUp' || k === 'ArrowDown') {
          e.preventDefault();
          const os = myOpts().map(o => o.c).sort((a, b) => a - b); if (!os.length || !canAct()) return;
          const d = k === 'ArrowUp' ? -1 : 1, at = os.indexOf(U.sel);
          U.sel = os[at < 0 ? (d > 0 ? 0 : os.length - 1) : (at + d + os.length) % os.length]; au.pop(); U.key = '';
        } else if (k === 'h' || k === 'H') showHint();
      });

      function seatNames(n, humans) {
        const pool = shuffle(NAMES.slice()), out = [];
        for (let p = 0; p < n; p++) out[p] = humans[p] || pool.pop();
        return out;
      }

      function setupMsg(p) { return { t: 'setup', n: S.n, seat: p, names: M.names, human: M.human }; }

      function beginGame() {
        pane.hide(); scene = 'game'; V = S; Q.length = 0; roll = null; busy = 0; M.bstage = 0; M.plan = null; M.botAt = now() + 800; M.lastTot = -1;
        U.sel = -1; U.hint = null; U.hintDice = null; U.key = ''; overT = 0; U.banner = null; fxs.length = 0;
        die.forEach(d => { d.st = 'hid'; d.fl = null; d.mv = null; d.held = false; });
        api.score(0); hud();
      }

      function newMatch() {
        M.tok++;
        const online = M.mode === 'online' && M.role === 'host';
        let n, humans = [];
        if (online) {
          const live = M.players.filter((x, i) => !i || api.net.players.some(z => z.id === x.id && !z.away));
          M.players = live;
          const k = Math.max(1, Math.min(6, live.length));
          n = clamp(M.bots ? Math.max(k, M.size || k) : k, 1, 6);
          M.pids = Array(n).fill(null);
          for (let i = 0; i < k; i++) { M.pids[i] = live[i].id; humans[i] = live[i].name; }
          M.human = Array.from({ length: n }, (_, i) => i < k);
        } else { M.mode = 'cpu'; M.role = 'local'; n = opt.n; M.human = Array.from({ length: n }, (_, i) => i === 0); humans[0] = 'You'; M.pids = []; }
        M.n = n; M.names = seatNames(n, humans); viewer = 0;
        S = yzNew(n);
        if (online) M.pids.forEach((id, p) => { if (id && p !== 0) api.net.sendTo(id, setupMsg(p)); });
        beginGame();
        if (online) svPut('yahtzee', api.net.code, { S, names: M.names, human: M.human });
      }

      function botTick() {
        if (M.role === 'guest' || !S || S.over || scene !== 'game') return;
        const p = S.turn;
        if (M.human[p] || Q.length || roll || now() < busy || now() < M.botAt || pane.open || api.paused) return;
        const k = K();
        if (M.bstage === 0) {
          if (S.rolls === 0) { doEngine(p, { k: 'roll' }); M.botAt = now() + 250; return; }
          M.plan = yzBot(S, opt.diff); M.bstage = 1; M.botAt = now() + 650 * k; return;
        }
        const pl = M.plan;
        if (M.bstage === 1) {
          if (pl.stop) { M.bstage = 0; doEngine(p, { k: 'score', c: pl.c }); M.botAt = now() + 300; return; }
          M.bstage = 2; doEngine(p, { k: 'holds', flags: pl.hold }); M.botAt = now() + 550 * k; return;
        }
        M.bstage = 0; doEngine(p, { k: 'roll' }); M.botAt = now() + 250;
      }

      function drawBanner(tm) {
        const b = U.banner; if (!b) return;
        const el = tm - b.t0; if (el > 1800) { U.banner = null; return; }
        const s = el < 220 ? easeOut(el / 220) * 1.15 : 1.15 - Math.min(.15, (el - 220) / 1000 * .15), a = el > 1400 ? 1 - (el - 1400) / 400 : 1;
        const f = G.floor;
        ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(G.ox, (f.y0 + f.y1) / 2 - 20); ctx.scale(s, s); ctx.rotate(-.06);
        ctx.font = `900 ${PORT ? 46 : 62}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 12; ctx.strokeStyle = '#7a1710'; ctx.strokeText(b.text, 0, 0);
        const g = ctx.createLinearGradient(0, -30, 0, 30); g.addColorStop(0, '#fff2a8'); g.addColorStop(1, '#f5a623');
        ctx.fillStyle = g; ctx.fillText(b.text, 0, 0);
        ctx.restore();
      }

      function drawFx(dt) {
        const tm = now();
        for (let i = fxs.length - 1; i >= 0; i--) {
          const p = fxs[i], el = tm - p.t0;
          if (el > p.life) { fxs.splice(i, 1); continue; }
          p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          ctx.globalAlpha = clamp(1 - el / p.life, 0, 1); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.r * 1.6, p.r);
        }
        ctx.globalAlpha = 1;
      }

      function drawDice(tm) {
        const items = [];
        for (let i = 0; i < 5; i++) {
          const d = die[i], dm = dieAtDims(d, tm); if (dm) items.push({ i, d, dm });
        }
        items.sort((a, b) => ((a.dm.z > G.h + 3) - (b.dm.z > G.h + 3)) || (b.dm.y - a.dm.y));
        for (const it of items) {
          const { i, d, dm } = it;
          const hi = U.hintDice && U.hintDice[i];
          const ring = d.held ? 'rgba(255,205,70,.95)' : hi ? 'rgba(90,170,255,.95)' : (U.hover === i ? 'rgba(255,255,255,.7)' : null);
          yzDie(ctx, G, dm.x, dm.y, dm.z, dm.R, d.v, dm.h, { alpha: dm.alpha, ring, tint: d.held });
        }
      }
      const dieAtDims = (d, tm) => dieDims(d, tm);

      function drawCup(tm) {
        let c;
        if (roll && tm - roll.t0 < 1340 * roll.k) c = cupAt(tm - roll.t0);
        else c = { x: G.cup.x, y: G.cup.y, rot: 0, sc: G.cs };
        const glow = canRoll() ? .55 + .45 * Math.sin(tm * .006) : 0;
        yzCup(ctx, c.x, c.y, c.rot, c.sc, glow);
      }

      function drawTitleBg(tm) {
        for (let i = 0; i < 5; i++) {
          const x = (i - 2) * (G.h * 3.2), y = Math.sin(tm * .0014 + i) * 8 - 10;
          const R = m3.mul(m3.ax(.3 + i * .2, .8, .4, tm * .0008 + i * 1.3), YZ_UP[1 + i % 6]);
          yzDie(ctx, G, x, y, G.h * 1.2, R, 1 + i, G.h, {});
        }
      }

      let wasW = 0;
      api.loop((dtc, t) => {
        const dt = Math.min(.05, dtc), tm = now();
        const w = wrap.clientWidth;
        if (w && w !== wasW) { wasW = w; wrap.style.setProperty('--u', (w / W) + 'px'); }
        pump(); botTick();
        updateDice(tm);
        ctx.drawImage(bgC, 0, 0, W, H);
        if (scene === 'title') { drawTitleBg(tm); return; }
        drawDice(tm);
        drawCup(tm);
        drawBanner(tm); drawFx(dt);
        refreshUi();
        if (overT && tm > overT && settled()) { overT = 0; showEnd(); }
        if (M.mode === 'online' && scene === 'game') {
          const on = api.net.connected || M.role === 'host';
          netEl.classList.toggle('bad', !on);
          netEl.lastChild.textContent = !on ? 'Reconnecting…' : M.role === 'host' ? 'Online · hosting' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        }
      });

      function settingsHtml(online) {
        return `${online ? '' : row('Players', 'You and bots', seg('n', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6']], opt.n))}
${row('Bots', online ? 'Empty seats' : '', seg('diff', [['Easy', 'Easy'], ['Normal', 'Normal'], ['Hard', 'Hardest']], opt.diff))}
${row('Dice speed', '', seg('fast', [[false, 'Normal'], [true, 'Fast']], opt.fast))}
${row('Score preview', 'Show points per box', seg('prev', [[true, 'On'], [false, 'Off']], opt.prev))}`;
      }

      function showTitle() {
        scene = 'title'; M.mode = 'cpu'; M.role = 'local'; S = null; V = null; Q.length = 0; roll = null; hud();
        const render = () => pane.show('title', `<div class="gx-box"><p class="gx-kick">Dice game</p><h3>Yahtzee</h3>${yzLogo}${settingsHtml(false)}${opt.best ? `<p>Best score: <b>${opt.best}</b></p>` : ''}<button class="gx-big" data-a="play">${opt.n === 1 ? 'Play solo' : 'Play vs bots'}</button><button class="gx-big alt" data-a="online">Play online<small>2-6 players, bots can fill seats</small></button><div class="gx-row"><button class="gx-sm" data-a="rules">How to play</button></div></div>`, onTitle, 'clear');
        const onTitle = a => {
          if (a.startsWith('set:')) { const [, k, v] = a.split(':'); opt[k] = parseV(v); save(); render(); return; }
          if (a === 'play') { M.mode = 'cpu'; M.role = 'local'; newMatch(); }
          else if (a === 'online') startOnline();
          else if (a === 'rules') showRules(() => render());
        };
        render();
      }

      function showRules(back) {
        pane.show('rules', `<div class="gx-box wide"><p class="gx-kick">How to play</p><h3>Yahtzee</h3>${yzRules}<button class="gx-big" data-a="x">Got it</button></div>`, () => { if (back) back(); else pane.hide(); });
      }

      function showMenu() {
        const online = M.mode === 'online';
        pane.show('menu', `<div class="gx-box"><h3>Paused</h3><button class="gx-big" data-a="resume">Resume</button>${online && M.role === 'host' ? '<button class="gx-big alt" data-a="lobby">Back to lobby</button>' : ''}${online ? '' : '<button class="gx-big alt" data-a="restart">New game</button>'}<button class="gx-big alt" data-a="rules">How to play</button><button class="gx-big red" data-a="quit">${online ? 'Leave game' : 'Main menu'}</button></div>`, a => {
          if (a === 'resume') pane.hide();
          else if (a === 'restart') newMatch();
          else if (a === 'rules') showRules(() => showMenu());
          else if (a === 'lobby') { pane.hide(); svDel('yahtzee'); startOnline(); }
          else if (a === 'quit') { if (M.mode === 'online') leaveOnline(); else showTitle(); }
        });
      }

      function showEnd() {
        if (!V || !V.over) return;
        const tots = V.sh.map(yzTot), order = tots.map((t, p) => ({ p, t })).sort((a, b) => b.t.total - a.t.total);
        const top = order[0].t.total, winners = order.filter(r => r.t.total === top).map(r => r.p);
        const win = winners.includes(viewer), host = M.role !== 'guest', online = M.mode === 'online';
        const mine = tots[viewer].total;
        if (V.n === 1) { au.win(); } else if (win) au.win(); else au.lose();
        if (M.human[viewer]) { api.submit(mine); if (mine > (opt.best || 0)) { opt.best = mine; save(); } }
        const head = V.n === 1 ? `You scored ${mine}` : winners.length > 1 ? 'A tie at the top' : winners[0] === viewer ? 'You win!' : `${E(fullName(winners[0]))} wins`;
        const rows = order.map(r => `<tr class="${winners.includes(r.p) ? 'win' : ''}"><td><i style="background:${SEAT[r.p % 6]}"></i>${E(nameOf(r.p))}</td><td>${r.t.up + r.t.bonus}</td><td>${r.t.lo + r.t.yb}</td><td>${r.t.total}</td></tr>`).join('');
        const btns = host ? `<button class="gx-big" data-a="again">${online ? 'Rematch' : 'Play again'}</button>${online ? '<button class="gx-big alt" data-a="lobby">Back to lobby</button>' : ''}<button class="gx-big alt" data-a="menu">${online ? 'Leave' : 'Main menu'}</button>` : '<p>Waiting for the host…</p><button class="gx-sm" data-a="menu">Leave</button>';
        pane.show('end', `<div class="gx-box"><p class="gx-kick">Game over</p><h3>${head}</h3><table class="gx-tbl"><tr><th>Player</th><th>Upper</th><th>Lower</th><th>Total</th></tr>${rows}</table>${btns}</div>`, a => {
          if (a === 'again') newMatch();
          else if (a === 'lobby') { pane.hide(); svDel('yahtzee'); startOnline(); }
          else if (a === 'menu') { if (online) leaveOnline(); else showTitle(); }
        }, 'clear');
      }

      function leaveOnline() {
        M.tok++; M.mode = 'cpu'; M.role = 'local'; S = null; V = null; M.pids = []; M.players = [];
        svDel('yahtzee'); api.net.close(); showTitle();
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
        const p = M.pids.indexOf(id);
        if (p < 0 || !S) return;
        const who = M.names[p];
        M.pids[p] = null; M.human[p] = false; M.names[p] = who + ' (bot)';
        M.pids.forEach((pid, s2) => { if (pid && s2 !== 0 && M.human[s2]) api.net.sendTo(pid, { t: 'seats', names: M.names, human: M.human }); });
        M.bstage = 0; M.botAt = now() + 800;
        api.toast(who + ' left. A bot takes the seat.');
        U.key = '';
      }

      function sendSync(id) {
        if (!S) return;
        const p = M.pids.indexOf(id);
        if (p < 0 || !M.human[p]) return;
        api.net.sendTo(id, setupMsg(p));
        api.net.sendTo(id, { t: 'st', s: S, fx: null, sync: 1 });
      }

      async function startOnline() {
        M.tok++; const tok = M.tok;
        hookOnline();
        pane.hide(); scene = 'title'; V = null; hud();
        Q.length = 0; roll = null; S = null;
        M.mode = 'online'; M.role = null;
        const r = await api.net.room({ title: 'Yahtzee', sizes: [2, 3, 4, 5, 6], defaultSize: 4, min: 2, max: 6, bots: true });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { M.mode = 'cpu'; M.role = 'local'; return showTitle(); }
        M.role = r.role; M.players = r.players.slice(0, 6); M.bots = !!r.bots; M.size = +r.size || r.players.length;
        if (r.role === 'host') hostStart();
        else pane.show('wait', `<div class="gx-box"><p class="gx-kick">Online</p><h3>Connected</h3><p>Waiting for the host to start…</p><div class="gx-row"><button class="gx-sm" data-a="leave">Leave</button></div></div>`, a => { if (a === 'leave') leaveOnline(); });
      }

      function hostStart() {
        const sv = svGet('yahtzee', api.net.code), map = sv && !sv.S.over && svMap(sv, M.players);
        if (!map) return newMatch();
        const left = sv.human.filter((h, i) => i > 0 && h).length - Object.keys(map).length;
        svAsk(pane, `Saved game: round ${sv.S.round} of 13.${left ? ` ${left} missing player${left > 1 ? 's' : ''} will be replaced by bots.` : ''}`, a => {
          if (a === 'go') resumeMatch(sv, map); else if (a === 'new') newMatch(); else leaveOnline();
        });
      }

      function resumeMatch(sv, map) {
        M.tok++;
        S = sv.S;
        const n = S.n;
        M.n = n; M.names = sv.names.slice(); M.human = Array(n).fill(false); M.pids = Array(n).fill(null);
        M.human[0] = true; M.pids[0] = M.players[0].id;
        for (let p = 1; p < n; p++) {
          if (!sv.human[p]) continue;
          if (map[p]) { M.pids[p] = map[p].id; M.human[p] = true; } else M.names[p] += ' (bot)';
        }
        viewer = 0; M.mode = 'online'; M.role = 'host';
        beginGame(); syncDice();
        M.pids.forEach((id, p) => { if (id && p !== 0) sendSync(id); });
      }

      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (api.net.role === 'host') {
          if (M.role !== 'host' || !S || d.t !== 'act' || !d.a || typeof d.a !== 'object') return;
          const p = M.pids.indexOf(from);
          if (p < 0 || p === 0 || !M.human[p]) return;
          if (!Q.length && now() >= busy && !roll && (d.a.k === 'roll' || d.a.k === 'hold' || d.a.k === 'score') && doEngine(p, d.a)) return;
          api.net.sendTo(from, { t: 'st', s: S, fx: null, sync: 1 });
        } else if (d.t === 'setup') {
          M.tok++; M.mode = 'online'; M.role = 'guest'; viewer = d.seat; M.names = d.names; M.human = d.human; M.n = d.n;
          S = null; V = null; scene = 'game'; pane.hide(); Q.length = 0; roll = null; busy = 0; M.awaiting = 0; overT = 0; U.banner = null; fxs.length = 0; M.lastTot = -1;
          die.forEach(x => { x.st = 'hid'; x.fl = null; x.mv = null; x.held = false; });
          hud(); api.score(0);
        } else if (M.role !== 'guest') return;
        else if (d.t === 'st' && d.s) {
          M.awaiting = 0;
          const first = !V;
          V = d.s;
          if (d.sync || first || !d.fx) { syncDice(); overT = V.over ? now() + 300 : 0; }
          else for (const e of d.fx) Q.push(e);
          U.key = '';
        } else if (d.t === 'seats') { M.names = d.names; M.human = d.human; U.key = ''; }
      }

      fit(true);
      root._yz = { proj, bot: l => yzBot(V, l), M, Q, opt, U, die, pane, get S() { return S; }, get V() { return V; }, get viewer() { return viewer; }, act, canAct, canRoll, myOpts, G: () => G, busy: () => busy - now(), roll: () => roll };
      if (api.net.invite) startOnline(); else showTitle();
      return { destroy() { M.tok++; au.close(); } };
    }
  });

  Ameplay.covers.yahtzee = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="yzc-g" cx="50%" cy="45%" r="70%"><stop offset="0" stop-color="#2f8a58"/><stop offset=".7" stop-color="#1c6a3f"/><stop offset="1" stop-color="#0e472a"/></radialGradient><linearGradient id="yzc-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a4d2a"/><stop offset="1" stop-color="#4a2d18"/></linearGradient><linearGradient id="yzc-d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffef6"/><stop offset="1" stop-color="#e3d8b8"/></linearGradient><linearGradient id="yzc-c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4e170d"/><stop offset=".4" stop-color="#b8472c"/><stop offset="1" stop-color="#40130a"/></linearGradient></defs><rect width="400" height="300" fill="url(#yzc-w)"/><rect x="26" y="30" width="348" height="240" rx="22" fill="#6b4223" stroke="#3a2210" stroke-width="4"/><rect x="42" y="46" width="316" height="208" rx="8" fill="url(#yzc-g)"/><g stroke="#b7aa86" stroke-width="3"><g transform="translate(120 140) rotate(-14)"><rect x="-34" y="-34" width="68" height="68" rx="12" fill="#000" opacity=".25" transform="translate(5 7)" stroke="none"/><rect x="-34" y="-34" width="68" height="68" rx="12" fill="url(#yzc-d)"/><g fill="#17181c" stroke="none"><circle cx="-16" cy="-16" r="6.5"/><circle cx="16" cy="-16" r="6.5"/><circle cx="-16" cy="0" r="6.5"/><circle cx="16" cy="0" r="6.5"/><circle cx="-16" cy="16" r="6.5"/><circle cx="16" cy="16" r="6.5"/></g></g><g transform="translate(212 118) rotate(9)"><rect x="-34" y="-34" width="68" height="68" rx="12" fill="#000" opacity=".25" transform="translate(5 7)" stroke="none"/><rect x="-34" y="-34" width="68" height="68" rx="12" fill="url(#yzc-d)"/><circle cx="0" cy="0" r="10" fill="#c3281f" stroke="none"/></g><g transform="translate(180 196) rotate(-5)"><rect x="-34" y="-34" width="68" height="68" rx="12" fill="#000" opacity=".25" transform="translate(5 7)" stroke="none"/><rect x="-34" y="-34" width="68" height="68" rx="12" fill="url(#yzc-d)"/><g fill="#17181c" stroke="none"><circle cx="-16" cy="-16" r="6.5"/><circle cx="16" cy="-16" r="6.5"/><circle cx="0" cy="0" r="6.5"/><circle cx="-16" cy="16" r="6.5"/><circle cx="16" cy="16" r="6.5"/></g></g></g><g transform="translate(306 214)"><ellipse cx="4" cy="4" rx="38" ry="9" fill="#000" opacity=".3"/><path d="M-30 0C-33-34-38-68-42-96H42C38-68 33-34 30 0Q0 16-30 0Z" fill="url(#yzc-c)"/><ellipse cx="0" cy="-96" rx="44" ry="13" fill="#d6aa4f"/><ellipse cx="0" cy="-96" rx="38" ry="9.5" fill="#1c0a06"/></g></svg>`;
})();
