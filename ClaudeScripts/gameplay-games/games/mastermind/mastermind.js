(() => {
  'use strict';
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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

  const MM_COL = ['#e8372c', '#f58a1f', '#f7d02b', '#2fb457', '#2f6fe8', '#9b4fe0', '#ee6fb6', '#18bdb5'];
  const MM_NAME = ['Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Pink', 'Teal'];

  function mmFb(code, g) {
    const cc = [0, 0, 0, 0, 0, 0, 0, 0], gc = [0, 0, 0, 0, 0, 0, 0, 0];
    let b = 0;
    for (let i = 0; i < code.length; i++) { if (code[i] === g[i]) b++; else { cc[code[i]]++; gc[g[i]]++; } }
    let w = 0;
    for (let c = 0; c < 8; c++) w += cc[c] < gc[c] ? cc[c] : gc[c];
    return b * 10 + w;
  }

  const MM_ALL = new Map();
  function mmAll(cfg) {
    const key = cfg.pegs + '/' + cfg.colors + '/' + (cfg.dup ? 1 : 0);
    let all = MM_ALL.get(key);
    if (all) return all;
    all = [];
    const cur = [];
    const rec = i => {
      if (i === cfg.pegs) { all.push(cur.slice()); return; }
      for (let c = 0; c < cfg.colors; c++) { if (!cfg.dup && cur.includes(c)) continue; cur[i] = c; rec(i + 1); }
      cur.length = i;
    };
    rec(0);
    MM_ALL.set(key, all);
    return all;
  }

  function mmValid(cfg, code) {
    if (!Array.isArray(code) || code.length !== cfg.pegs) return false;
    for (let i = 0; i < code.length; i++) { const c = code[i]; if (!Number.isInteger(c) || c < 0 || c >= cfg.colors) return false; }
    return cfg.dup || new Set(code).size === code.length;
  }

  function mmRand(cfg, R = Math.random) {
    if (cfg.dup) return Array.from({ length: cfg.pegs }, () => rint(cfg.colors, R));
    return shuffle(Array.from({ length: cfg.colors }, (_, i) => i), R).slice(0, cfg.pegs);
  }

  const mmCands = (cfg, rows) => mmAll(cfg).filter(c => rows.every(r => mmFb(c, r.g) === r.fb));

  function mmFirst(cfg) {
    if (!cfg.dup) return Array.from({ length: cfg.pegs }, (_, i) => i);
    return cfg.pegs === 4 ? [0, 0, 1, 1] : cfg.pegs === 5 ? [0, 0, 1, 1, 2] : [0, 0, 1, 1, 2, 2].slice(0, cfg.pegs);
  }

  function mmPick(cfg, rows, lvl, R = Math.random) {
    if (!rows.length) return lvl === 'Hard' || lvl === 'Normal' ? mmFirst(cfg) : mmRand(cfg, R);
    const cands = mmCands(cfg, rows);
    if (!cands.length) return mmRand(cfg, R);
    if (lvl === 'Easy') return R() < .3 ? mmRand(cfg, R) : cands[rint(cands.length, R)];
    if (lvl === 'Normal' || cands.length <= 2) return cands[rint(cands.length, R)];
    const all = mmAll(cfg);
    const targets = cands.length > 500 ? shuffle(cands.slice(), R).slice(0, 500) : cands;
    let pool;
    if (all.length <= 1400) pool = all;
    else pool = shuffle(cands.slice(), R).slice(0, 140).concat(Array.from({ length: 50 }, () => all[rint(all.length, R)]));
    const isC = new Set(cands.map(c => c.join('')));
    let best = null, bm = 1e9, bs = 1e9, bc = 0;
    const cnt = new Int32Array(64);
    for (const g of pool) {
      cnt.fill(0);
      let mx = 0, sq = 0;
      for (const t of targets) { const f = mmFb(t, g); const k = f - ((f / 10) | 0) * 4; const v = ++cnt[k]; if (v > mx) mx = v; }
      for (let i = 0; i < 64; i++) sq += cnt[i] * cnt[i];
      const c = isC.has(g.join('')) ? 1 : 0;
      if (mx < bm || (mx === bm && (c > bc || (c === bc && sq < bs)))) { bm = mx; bs = sq; bc = c; best = g; }
    }
    return best;
  }

  const mmBrk = S => S.mode === 'solo' ? [0] : S.mode === 'race' ? [0, 1] : [1 - S.maker];
  const mmMak = S => S.mode === 'solo' ? [] : S.mode === 'race' ? [0, 1] : [S.maker];
  const mmTgt = (S, s) => S.mode === 'solo' ? 0 : S.mode === 'race' ? 1 - s : S.maker;

  function mmRound(S, R) {
    S.rows = [[], []]; S.done = [false, false]; S.won = [false, false]; S.codes = [null, null]; S.locked = [false, false]; S.rEnd = null;
    if (S.mode === 'solo') { S.codes[0] = mmRand(S.cfg, R); S.locked[0] = true; S.phase = 'play'; }
    else { S.maker = (S.round - 1) % 2; S.phase = 'set'; }
  }

  function mmNew(mode, cfg, rounds, R = Math.random) {
    const S = { mode, cfg, rounds: mode === 'turns' ? rounds : 1, n: mode === 'solo' ? 1 : 2, round: 1, maker: 0, phase: 'set', codes: [null, null], locked: [false, false], rows: [[], []], done: [false, false], won: [false, false], pts: [0, 0], winner: -1, rEnd: null };
    mmRound(S, R);
    return S;
  }

  function mmSet(S, s, code) {
    if (S.phase !== 'set' || !mmMak(S).includes(s) || S.locked[s] || !mmValid(S.cfg, code)) return false;
    S.codes[s] = code.slice(); S.locked[s] = true;
    if (mmMak(S).every(x => S.locked[x])) S.phase = 'play';
    return true;
  }

  function mmGuess(S, s, g, t) {
    if (S.phase !== 'play' || !mmBrk(S).includes(s) || S.done[s] || !mmValid(S.cfg, g)) return -1;
    const rows = S.rows[s], fb = mmFb(S.codes[mmTgt(S, s)], g);
    rows.push({ g: g.slice(), fb, t: t || 0 });
    if (((fb / 10) | 0) === S.cfg.pegs) { S.done[s] = true; S.won[s] = true; }
    else if (rows.length >= S.cfg.rows) S.done[s] = true;
    if (S.mode === 'solo') { if (S.done[0]) { S.phase = 'over'; S.winner = S.won[0] ? 0 : -1; } }
    else if (S.mode === 'race') {
      if (S.won[s]) { S.phase = 'over'; S.winner = s; }
      else if (S.done[0] && S.done[1]) { S.phase = 'over'; S.winner = -1; }
    } else if (S.done[s]) {
      const mk = S.maker, pts = rows.length + (S.won[s] ? 0 : 1);
      S.pts[mk] += pts; S.rEnd = { maker: mk, brk: s, won: S.won[s], n: rows.length, pts };
      if (S.round >= S.rounds) { S.phase = 'over'; S.winner = S.pts[0] === S.pts[1] ? -1 : S.pts[0] > S.pts[1] ? 0 : 1; }
      else S.phase = 'between';
    }
    return rows.length - 1;
  }

  function mmNext(S, R) {
    if (S.phase !== 'between') return false;
    S.round++; mmRound(S, R);
    return true;
  }

  function mmView(S, s) {
    const end = S.phase === 'over' || S.phase === 'between';
    let reveal = null;
    if (end) reveal = S.mode === 'solo' ? [S.codes[0], null] : S.mode === 'race' ? S.codes.slice() : S.codes.slice();
    return {
      mode: S.mode, cfg: S.cfg, rounds: S.rounds, n: S.n, round: S.round, maker: S.maker, phase: S.phase, rows: S.rows, done: S.done, won: S.won, pts: S.pts, winner: S.winner, locked: S.locked, rEnd: S.rEnd,
      mine: S.mode === 'solo' ? null : S.codes[s], reveal
    };
  }

  function mmMult(cfg) {
    return (cfg.pegs === 5 ? 1.6 : 1) * (cfg.colors === 8 ? 1.5 : 1) * (cfg.dup ? 1 : .7) * (cfg.rows === 12 ? .85 : 1);
  }

  const mmShade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };

  const mmRules = `<div class="gx-rules">
<h4>Goal</h4><p>Break the hidden colour code. After each guess the code maker answers with key pegs: a <b>black</b> peg means one peg has the right colour in the right place, a <b>white</b> peg means a right colour in the wrong place. The key pegs do not say which peg is which.</p>
<h4>Solo</h4><p>The game picks a secret code. You have a limited number of rows. Fewer guesses means a higher score, and harder boards (5 pegs, 8 colours, no repeats) pay more.</p>
<h4>Duel (race)</h4><p>Both players set a secret code, then both race to break the other one at the same time. The first to crack the code wins. If both run out of rows it is a draw.</p>
<h4>Turns</h4><p>Players alternate being code maker and code breaker. The maker scores one point for every guess the breaker needed, plus one extra point if the code was never broken. After all rounds the highest score wins.</p>
<h4>Options</h4><p>4 or 5 pegs, 6 or 8 colours, 10 or 12 rows, and repeated colours on or off. The hint button suggests the best next guess using Knuth's minimax method and lowers your solo score.</p>
<h4>Controls</h4><p>Tap or drag a colour into the active row, tap a peg to remove it, then Submit. Keys: <kbd>1</kbd>-<kbd>8</kbd> place a colour, <kbd>Backspace</kbd> remove, <kbd>Enter</kbd> submit, <kbd>H</kbd> hint.</p></div>`;

  const mmLogo = `<svg viewBox="0 0 220 74" width="180" height="61" style="display:block;margin:2px auto 6px"><rect x="8" y="6" width="204" height="62" rx="12" fill="#24262d" stroke="#e8e4d4" stroke-width="3"/>${[0, 1, 2, 3].map(i => `<circle cx="${42 + i * 38}" cy="30" r="13" fill="${MM_COL[[0, 4, 3, 2][i]]}" stroke="rgba(0,0,0,.35)" stroke-width="2"/><circle cx="${38 + i * 38}" cy="25" r="4" fill="rgba(255,255,255,.55)"/>`).join('')}<circle cx="174" cy="22" r="5" fill="#16161a" stroke="#777"/><circle cx="190" cy="22" r="5" fill="#f4f4f0"/><circle cx="174" cy="38" r="5" fill="#f4f4f0"/><circle cx="190" cy="38" r="5" fill="#2a2c33" stroke="#555"/><text x="110" y="60" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="11" fill="#e8e4d4" text-anchor="middle" letter-spacing="3">MASTERMIND</text></svg>`;

  Ameplay.register({
    id: 'mastermind', engine: { mmAll, mmFb, mmPick, mmView, mmNew },
    title: 'Mastermind',
    category: 'Board',
    tint: '#2f6fe8',
    blurb: 'The classic code-breaking game with black and white key pegs. Break a secret code solo, race a friend, or take turns as code maker. Smart solver hints and bots.',
    help: 'Tap or drag colours into the row · tap a peg to remove it · <kbd>1</kbd>-<kbd>8</kbd> colour · <kbd>Enter</kbd> submit · <kbd>H</kbd> hint',
    better: 'high',
    format: v => v + ' pts',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="6" width="48" height="52" rx="7"/><circle cx="20" cy="18" r="4.5"/><circle cx="32" cy="18" r="4.5" fill="currentColor"/><circle cx="20" cy="32" r="4.5" fill="currentColor"/><circle cx="32" cy="32" r="4.5"/><circle cx="20" cy="46" r="4.5"/><circle cx="32" cy="46" r="4.5"/><circle cx="45" cy="15" r="2" fill="currentColor"/><circle cx="45" cy="22" r="2"/><circle cx="45" cy="29" r="2" fill="currentColor"/><circle cx="45" cy="36" r="2"/></svg>',
    css: baseCss('mastermind', '#7fb2ff') + `
.gm-mastermind .mm-wrap{position:relative;max-width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(6,10,30,.45);background:radial-gradient(120% 90% at 50% 40%,#2d3a52,#161c2a);--u:1px;color:#f4f1e6;font-family:var(--sans);user-select:none;-webkit-user-select:none}
.gm-mastermind .mm-main{position:absolute;inset:0;display:flex;padding:calc(var(--u)*12);gap:calc(var(--u)*14)}
.gm-mastermind .mm-left{width:calc(var(--u)*250);display:flex;flex-direction:column;gap:calc(var(--u)*10);min-width:0}
.gm-mastermind .mm-right{flex:1;display:flex;flex-direction:column;gap:calc(var(--u)*12);min-width:0;justify-content:center}
.gm-mastermind .mm-top{display:flex;align-items:center;gap:calc(var(--u)*8)}
.gm-mastermind .mm-top .gx-ico{width:calc(var(--u)*42);height:calc(var(--u)*42);border-radius:calc(var(--u)*14)}
.gm-mastermind .mm-top .gx-ico svg{width:calc(var(--u)*22);height:calc(var(--u)*22)}
.gm-mastermind .mm-ttl{font:900 calc(var(--u)*18)/1.1 var(--sans);letter-spacing:.3px;flex:1;min-width:0}
.gm-mastermind .mm-st{font:800 calc(var(--u)*16)/1.3 var(--sans);color:#fff;min-height:calc(var(--u)*42)}
.gm-mastermind .mm-st b{color:var(--gx-acc)}
.gm-mastermind .mm-info{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*6)}
.gm-mastermind .mm-info div{background:rgba(255,255,255,.07);border-radius:calc(var(--u)*10);padding:calc(var(--u)*6) calc(var(--u)*9);font:800 calc(var(--u)*11) var(--sans);color:rgba(255,255,255,.6);text-transform:uppercase;letter-spacing:.6px}
.gm-mastermind .mm-info div b{display:block;font:900 calc(var(--u)*20) var(--sans);color:#fff;letter-spacing:0;text-transform:none;margin-top:calc(var(--u)*1)}
.gm-mastermind .mm-board{position:relative;width:calc(var(--u)*336);flex:none;background:linear-gradient(#e9e6da,#cfcab8);border-radius:calc(var(--u)*18);padding:calc(var(--u)*10);box-shadow:0 calc(var(--u)*8) calc(var(--u)*20) rgba(0,0,0,.5),inset 0 0 0 calc(var(--u)*3) #fff8;display:flex;flex-direction:column;gap:calc(var(--u)*8)}
.gm-mastermind .mm-shield{height:calc(var(--u)*var(--sh));border-radius:calc(var(--u)*12);background:linear-gradient(#3a3d48,#1f2128);box-shadow:inset 0 calc(var(--u)*-4) 0 rgba(0,0,0,.35),0 calc(var(--u)*2) calc(var(--u)*4) rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;gap:calc(var(--u)*8);position:relative;overflow:hidden}
.gm-mastermind .mm-shield .lg{position:absolute;left:0;right:0;bottom:calc(var(--u)*3);text-align:center;font:900 calc(var(--u)*9) var(--sans);letter-spacing:calc(var(--u)*3);color:rgba(232,228,212,.45)}
.gm-mastermind .mm-shield.cover .q{width:calc(var(--u)*var(--pd));height:calc(var(--u)*var(--pd));border-radius:50%;background:linear-gradient(#4a4e5c,#2c2f38);box-shadow:inset 0 calc(var(--u)*2) calc(var(--u)*3) rgba(0,0,0,.5);display:grid;place-items:center;font:900 calc(var(--u)*var(--pd)*.5) var(--sans);color:rgba(255,255,255,.35)}
.gm-mastermind .mm-shield.open{background:linear-gradient(#d9d5c4,#bdb8a4);box-shadow:inset 0 calc(var(--u)*2) calc(var(--u)*5) rgba(0,0,0,.35)}
.gm-mastermind .mm-shield.open .lg{color:rgba(60,55,40,.55)}
.gm-mastermind .mm-shield.edit{background:linear-gradient(#f0ecd9,#d6d1bb);box-shadow:inset 0 calc(var(--u)*2) calc(var(--u)*5) rgba(0,0,0,.3),0 0 0 calc(var(--u)*3) #7fb2ff}
.gm-mastermind .mm-shield.edit .lg,.gm-mastermind .mm-shield.open .lg{color:rgba(60,55,40,.6)}
.gm-mastermind .mm-rows{flex:1;display:flex;flex-direction:column;justify-content:flex-end;background:#2a2d36;border-radius:calc(var(--u)*12);padding:calc(var(--u)*5) calc(var(--u)*6);box-shadow:inset 0 calc(var(--u)*3) calc(var(--u)*8) rgba(0,0,0,.55)}
.gm-mastermind .mm-row{height:calc(var(--u)*var(--rh));display:flex;align-items:center;gap:calc(var(--u)*6);border-radius:calc(var(--u)*9);padding:0 calc(var(--u)*4);position:relative}
.gm-mastermind .mm-row.cur{background:rgba(127,178,255,.16);box-shadow:inset 0 0 0 calc(var(--u)*2) rgba(127,178,255,.8)}
.gm-mastermind .mm-row.dim{opacity:.55}
.gm-mastermind .mm-n{width:calc(var(--u)*18);text-align:center;font:900 calc(var(--u)*11) var(--sans);color:rgba(255,255,255,.35);flex:none}
.gm-mastermind .mm-row.cur .mm-n{color:#7fb2ff}
.gm-mastermind .mm-pegs{flex:1;display:flex;justify-content:space-around;align-items:center}
.gm-mastermind .mm-keys{display:grid;grid-template-columns:repeat(var(--kc),calc(var(--u)*var(--kd)));gap:calc(var(--u)*3);justify-content:center;flex:none;width:calc(var(--u)*var(--kw))}
.gm-mastermind .pg{display:block;position:relative;flex:none;width:calc(var(--u)*var(--pd));height:calc(var(--u)*var(--pd));border-radius:50%;box-sizing:border-box;font:900 calc(var(--u)*var(--pd)*.46)/1 var(--sans);color:rgba(255,255,255,.92);display:grid;place-items:center;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.gm-mastermind .pg.hole{background:radial-gradient(circle at 50% 60%,#14161c,#23262f);box-shadow:inset 0 calc(var(--u)*2) calc(var(--u)*3) rgba(0,0,0,.7),0 calc(var(--u)*1) 0 rgba(255,255,255,.08)}
.gm-mastermind .pg.sl{cursor:pointer}
.gm-mastermind .pg.sel{box-shadow:0 0 0 calc(var(--u)*3) #7fb2ff,0 0 calc(var(--u)*10) #7fb2ff}
.gm-mastermind .pg.fill{box-shadow:0 calc(var(--u)*3) calc(var(--u)*4) rgba(0,0,0,.55),inset 0 calc(var(--u)*-3) calc(var(--u)*4) rgba(0,0,0,.28),inset 0 calc(var(--u)*2) calc(var(--u)*3) rgba(255,255,255,.35)}
.gm-mastermind .pg.hint{outline:calc(var(--u)*2.5) dashed #7fb2ff;outline-offset:calc(var(--u)*2)}
${MM_COL.map((c, i) => `.gm-mastermind .pg.c${i}{background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.75) 0 9%,transparent 22%),radial-gradient(circle at 40% 34%,${mmShade(c, .28)},${c} 58%,${mmShade(c, -.38)})}`).join('')}
.gm-mastermind .kp{width:calc(var(--u)*var(--kd));height:calc(var(--u)*var(--kd));border-radius:50%;background:radial-gradient(circle at 50% 60%,#14161c,#23262f);box-shadow:inset 0 calc(var(--u)*1) calc(var(--u)*2) rgba(0,0,0,.7)}
.gm-mastermind .kp.b{background:radial-gradient(circle at 34% 30%,#8a8f9e,#15161b 62%);box-shadow:0 calc(var(--u)*1.5) calc(var(--u)*2) rgba(0,0,0,.6),inset 0 0 0 calc(var(--u)*1) #000}
.gm-mastermind .kp.w{background:radial-gradient(circle at 34% 30%,#fff,#d9d9d2 60%,#a7a79f);box-shadow:0 calc(var(--u)*1.5) calc(var(--u)*2) rgba(0,0,0,.6)}
.gm-mastermind .mm-row.nk .kp.b,.gm-mastermind .mm-row.nk .kp.w{animation:mm-kp .34s cubic-bezier(.2,1.6,.4,1) both;animation-delay:calc(var(--i)*.13s + .12s)}
.gm-mastermind .mm-row.np .pg.fill{animation:mm-drop .36s cubic-bezier(.2,1.4,.4,1) both;animation-delay:calc(var(--i)*.07s)}
@keyframes mm-kp{from{transform:scale(0)}to{transform:none}}
@keyframes mm-drop{from{transform:translateY(calc(var(--u)*-30)) scale(1.2);opacity:0}to{transform:none;opacity:1}}
.gm-mastermind .mm-pal{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--u)*8)}
.gm-mastermind .mm-pal button{display:flex;align-items:center;gap:calc(var(--u)*9);padding:calc(var(--u)*5) calc(var(--u)*8);border-radius:calc(var(--u)*14);border:calc(var(--u)*2) solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);color:#fff;font:800 calc(var(--u)*13) var(--sans);text-align:left;touch-action:none}
.gm-mastermind .mm-pal button:hover{background:rgba(255,255,255,.16)}
.gm-mastermind .mm-pal button:active{transform:scale(.96)}
.gm-mastermind .mm-pal button:disabled{opacity:.4;pointer-events:none}
.gm-mastermind .mm-pal button small{display:block;font:700 calc(var(--u)*10) var(--sans);color:rgba(255,255,255,.5)}
.gm-mastermind .mm-pal .pg{--pd:34}
.gm-mastermind .mm-acts{display:flex;gap:calc(var(--u)*8)}
.gm-mastermind .mm-acts button{height:calc(var(--u)*50);border-radius:calc(var(--u)*14);border:0;font:900 calc(var(--u)*17) var(--sans);color:#fff;background:linear-gradient(#5b6a92,#3d4a6e);box-shadow:inset 0 calc(var(--u)*-4) 0 rgba(0,0,0,.25);padding:0 calc(var(--u)*12);flex:1}
.gm-mastermind .mm-acts .go{flex:2;background:linear-gradient(#ffd75a,#f0a91f);color:#1b130a}
.gm-mastermind .mm-acts button:disabled{opacity:.35;pointer-events:none}
.gm-mastermind .mm-acts button:active{transform:translateY(calc(var(--u)*2))}
.gm-mastermind .mm-mini{background:rgba(0,0,0,.25);border-radius:calc(var(--u)*12);padding:calc(var(--u)*7) calc(var(--u)*8);flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column}
.gm-mastermind .mm-mini h5{margin:0 0 calc(var(--u)*5);font:900 calc(var(--u)*11) var(--sans);letter-spacing:.8px;text-transform:uppercase;color:rgba(255,255,255,.6)}
.gm-mastermind .mm-mini .mr{display:flex;align-items:center;gap:calc(var(--u)*6);height:calc(var(--u)*var(--mh));flex:none}
.gm-mastermind .mm-mini .mr span{width:calc(var(--u)*14);font:800 calc(var(--u)*9) var(--sans);color:rgba(255,255,255,.35);text-align:center}
.gm-mastermind .mm-mini .pg{--pd:var(--mp)}
.gm-mastermind .mm-mini .mp{display:flex;gap:calc(var(--u)*3);flex:1}
.gm-mastermind .mm-mini .mk{display:grid;grid-template-columns:repeat(var(--kc),calc(var(--u)*7));gap:calc(var(--u)*2)}
.gm-mastermind .mm-mini .mk i{width:calc(var(--u)*7);height:calc(var(--u)*7);border-radius:50%;background:#1a1c22}
.gm-mastermind .mm-mini .mk i.b{background:#0b0b0e;box-shadow:0 0 0 1px #888}
.gm-mastermind .mm-mini .mk i.w{background:#f4f4f0}
.gm-mastermind .mm-mine{display:flex;gap:calc(var(--u)*5);align-items:center;margin-top:calc(var(--u)*5)}
.gm-mastermind .mm-mine .pg{--pd:22}
.gm-mastermind .mm-ghost{position:fixed;z-index:50;pointer-events:none;transform:translate(-50%,-50%) scale(1.15);opacity:.92}
.gm-mastermind .gx-seg button{padding:0 2px;font-size:11.5px;min-width:0}
.gm-mastermind .mm-wrap:not(.mm-port) .gx-pane.low .gx-box{max-width:calc(var(--u)*340);margin:auto 0 auto auto}
.gm-mastermind .mm-wrap.mm-port .gx-pane.low .gx-box{margin:auto auto 0}
.gm-mastermind .mm-wrap .gx-box{background:linear-gradient(#2a3552,#171e33)}
.gm-mastermind .mm-codes{display:flex;gap:calc(var(--u)*6);justify-content:center;margin:6px 0}
.gm-mastermind .mm-codes .pg{--pd:30}
.gm-mastermind .mm-wrap.mm-port .mm-main{flex-direction:column;padding:calc(var(--u)*8);gap:calc(var(--u)*8);align-items:stretch}
.gm-mastermind .mm-wrap.mm-port .mm-left{width:auto;flex-direction:row;align-items:center;gap:calc(var(--u)*8)}
.gm-mastermind .mm-wrap.mm-port .mm-st{min-height:0;flex:1;font-size:calc(var(--u)*14)}
.gm-mastermind .mm-wrap.mm-port .mm-info,.gm-mastermind .mm-wrap.mm-port .mm-mini,.gm-mastermind .mm-wrap.mm-port .mm-ttl{display:none}
.gm-mastermind .mm-wrap.mm-port .mm-board{width:100%;flex:1;min-height:0}
.gm-mastermind .mm-wrap.mm-port .mm-right{flex:none;justify-content:flex-start;gap:calc(var(--u)*8)}
.gm-mastermind .mm-wrap.mm-port .mm-pal{grid-template-columns:repeat(var(--pc),1fr);gap:calc(var(--u)*5)}
.gm-mastermind .mm-wrap.mm-port .mm-pal button{flex-direction:column;padding:calc(var(--u)*4) 0;gap:calc(var(--u)*2);align-items:center;justify-content:center;font-size:calc(var(--u)*11)}
.gm-mastermind .mm-wrap.mm-port .mm-pal button small,.gm-mastermind .mm-wrap.mm-port .mm-pal button span.nm{display:none}
.gm-mastermind .mm-wrap.mm-port .mm-pal .pg{--pd:34}
.gm-mastermind .mm-wrap.mm-port .mm-acts button{height:calc(var(--u)*46);font-size:calc(var(--u)*16)}
`,
    mount(root, api) {
      const opt = Object.assign({ pegs: 4, colors: 6, rows: 10, dup: true, diff: 'Normal', rounds: 4, omode: 'race', sym: false, best: 0 }, api.load() || {});
      if (!['Easy', 'Normal', 'Hard'].includes(opt.diff)) opt.diff = 'Normal';
      const save = () => api.save(opt);
      const au = audioKit(api);
      const wrap = document.createElement('div'); wrap.className = 'gx-wrap mm-wrap';
      wrap.innerHTML = `<div class="mm-main"><div class="mm-left"><div class="mm-top"><button class="gx-ico" data-u="menu" aria-label="Menu" hidden>${ICON.menu}</button><div class="mm-ttl"></div><button class="gx-ico" data-u="help" aria-label="Rules">${ICON.help}</button></div><div class="mm-st"></div><div class="mm-info"></div><div class="mm-mini" hidden></div></div><div class="mm-board" hidden></div><div class="mm-right" hidden></div></div><div class="gx-net" hidden><i></i><span>Online</span></div>`;
      root.append(wrap);
      const pane = Pane(wrap);
      const q = s => wrap.querySelector(s);
      const bMenu = q('[data-u=menu]'), bHelp = q('[data-u=help]'), titEl = q('.mm-ttl'), stEl = q('.mm-st'), infoEl = q('.mm-info'), miniEl = q('.mm-mini'), boardEl = q('.mm-board'), rightEl = q('.mm-right'), netEl = q('.gx-net');

      let PORT = null, W = 960, H = 640, scene = 'title', S = null, V = null, viewer = 0, wasW = 0;
      const M = { mode: 'cpu', role: 'local', names: [], human: [], pids: [], players: [], bots: false, size: 2, tok: 0, hooked: false, botAt: 0, t0: 0, tEnd: 0, hints: 0, endAt: 0, lastRows: [0, 0] };
      const U = { cur: [], sel: 0, anim: null, hint: false, drag: null, key: '' };
      const cfgOf = () => ({ pegs: opt.pegs, colors: opt.colors, rows: opt.rows, dup: opt.dup });

      const fullName = p => M.names[p] || 'Player ' + (p + 1);
      const vcfg = () => V.cfg;

      function fit(force) {
        const port = (root.clientWidth || 800) < 620;
        if (!force && port === PORT) return;
        PORT = port; W = port ? 430 : 960; H = port ? 740 : 640;
        wrap.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px)) * ${(W / H).toFixed(4)}))`;
        wrap.style.aspectRatio = `${W} / ${H}`;
        wrap.classList.toggle('mm-port', port);
        U.key = ''; layout();
      }
      api.on(window, 'resize', () => fit(false));

      function layout() {
        const cfg = V ? V.cfg : cfgOf(), n = cfg.pegs, rows = cfg.rows;
        const bh = PORT ? 536 : 616, bw = PORT ? 414 : 336;
        const sh = PORT ? 54 : 70;
        const rh = Math.min(PORT ? 44 : 52, Math.floor((bh - 20 - sh - 8 - 10) / rows));
        const kc = n === 5 ? 3 : 2, kd = clamp(Math.floor(rh * .27), 9, 14), kw = kc * kd + (kc - 1) * 3 + 6;
        const pw = bw - 20 - 12 - 18 - kw - 20;
        const pd = Math.max(16, Math.min(rh - 7, Math.floor(pw / n) - 6, PORT ? 46 : 46));
        const set = (k, v) => wrap.style.setProperty(k, v);
        set('--rh', rh); set('--kc', kc); set('--kd', kd); set('--kw', kw); set('--pd', pd); set('--sh', sh); set('--pc', cfg.colors);
        set('--mp', 13); set('--mh', Math.max(11, Math.min(20, Math.floor(300 / rows))));
      }

      const iMake = () => V && mmMak(V).includes(viewer);
      const iBreak = () => V && mmBrk(V).includes(viewer);
      const boardSeat = () => iBreak() ? viewer : mmBrk(V)[0];
      const editing = () => {
        if (!V || scene !== 'game') return null;
        if (V.phase === 'set' && iMake() && !V.locked[viewer]) return 'set';
        if (V.phase === 'play' && iBreak() && !V.done[viewer]) return 'guess';
        return null;
      };
      const animBusy = () => U.anim && now() - U.anim.t < U.anim.d;
      const canEdit = () => editing() && !pane.open && !api.paused && !animBusy();

      const pg = (c, cls) => `<i class="pg ${cls || ''} ${c >= 0 ? 'c' + c + ' fill' : 'hole'}">${c >= 0 && opt.sym ? c + 1 : ''}</i>`;

      function keysHtml(fb, n, anim) {
        const b = (fb / 10) | 0, w = fb % 10, k = [];
        for (let i = 0; i < n; i++) k.push(i < b ? 'b' : i < b + w ? 'w' : '');
        return k.map((c, i) => `<i class="kp ${c}" style="--i:${i}"></i>`).join('');
      }

      function boardHtml() {
        const v = V, cfg = v.cfg, bs = boardSeat(), rows = v.rows[bs], mode = editing();
        const tgtIdx = mmTgt(v, bs), rev = v.reveal;
        let shield;
        const showCode = rev && rev[tgtIdx];
        if (mode === 'set') shield = `<div class="mm-shield edit">${Array.from({ length: cfg.pegs }, (_, i) => pgSlot(U.cur[i] == null ? -1 : U.cur[i], i)).join('')}<span class="lg">YOUR SECRET CODE</span></div>`;
        else if (showCode) shield = `<div class="mm-shield open">${rev[tgtIdx].map(c => pg(c)).join('')}<span class="lg">THE CODE</span></div>`;
        else if (v.mode === 'turns' && iMake() && v.mine) shield = `<div class="mm-shield open">${v.mine.map(c => pg(c)).join('')}<span class="lg">YOUR CODE</span></div>`;
        else shield = `<div class="mm-shield cover">${Array.from({ length: cfg.pegs }, () => '<i class="q">?</i>').join('')}<span class="lg">MASTERMIND</span></div>`;
        let h = shield + '<div class="mm-rows">';
        const ci = rows.length;
        for (let r = cfg.rows - 1; r >= 0; r--) {
          const row = rows[r];
          const isNew = U.anim && U.anim.s === bs && U.anim.i === r && now() - U.anim.t < 2200;
          if (row) {
            h += `<div class="mm-row${isNew ? ' nk' + (bs !== viewer ? ' np' : '') : ''}"><span class="mm-n">${r + 1}</span><div class="mm-pegs">${row.g.map((c, i) => `<span style="--i:${i};display:contents">${pg(c)}</span>`).join('')}</div><div class="mm-keys">${keysHtml(row.fb, cfg.pegs)}</div></div>`;
          } else if (r === ci && mode === 'guess') {
            h += `<div class="mm-row cur"><span class="mm-n">${r + 1}</span><div class="mm-pegs">${Array.from({ length: cfg.pegs }, (_, i) => pgSlot(U.cur[i] == null ? -1 : U.cur[i], i)).join('')}</div><div class="mm-keys">${keysHtml(0, cfg.pegs)}</div></div>`;
          } else {
            h += `<div class="mm-row dim"><span class="mm-n">${r + 1}</span><div class="mm-pegs">${Array.from({ length: cfg.pegs }, () => pg(-1)).join('')}</div><div class="mm-keys">${keysHtml(0, cfg.pegs)}</div></div>`;
          }
        }
        return h + '</div>';
      }

      function pgSlot(c, i) {
        return `<i class="pg sl ${c >= 0 ? 'c' + c + ' fill' : 'hole'}${U.sel === i ? ' sel' : ''}${U.hint && c >= 0 ? ' hint' : ''}" data-slot="${i}">${c >= 0 && opt.sym ? c + 1 : ''}</i>`;
      }

      function miniHtml() {
        const v = V, cfg = v.cfg;
        if (v.mode !== 'race') { return ''; }
        const opp = 1 - viewer, rows = v.rows[opp];
        let h = `<h5>${E(fullName(opp))} · ${rows.length}/${cfg.rows}</h5>`;
        for (let r = 0; r < Math.min(cfg.rows, Math.max(rows.length, 1)) || r < 1; r++) {
          const row = rows[r]; if (!row) break;
          const b = (row.fb / 10) | 0, w = row.fb % 10, kk = Array.from({ length: cfg.pegs }, (_, i) => `<i class="${i < b ? 'b' : i < b + w ? 'w' : ''}"></i>`).join('');
          h += `<div class="mr"><span>${r + 1}</span><div class="mp">${row.g.map(c => pg(c)).join('')}</div><div class="mk">${kk}</div></div>`;
        }
        if (!rows.length) h += '<div class="mr"><span></span><div class="mp" style="opacity:.5;font:700 calc(var(--u)*12) var(--sans)">No guesses yet</div></div>';
        if (v.mine) h += `<div class="mm-mine"><small style="font:800 calc(var(--u)*10) var(--sans);color:rgba(255,255,255,.55);margin-right:calc(var(--u)*4)">YOUR CODE</small>${v.mine.map(c => pg(c)).join('')}</div>`;
        return h;
      }

      function rightHtml() {
        const v = V, cfg = v.cfg, mode = editing();
        let pal = '';
        for (let c = 0; c < cfg.colors; c++) pal += `<button data-c="${c}" ${mode ? '' : 'disabled'} aria-label="${MM_NAME[c]}">${pg(c)}<div><span class="nm">${MM_NAME[c]}</span><small>key ${c + 1}</small></div></button>`;
        const full = U.cur.length === cfg.pegs && U.cur.every(x => x >= 0);
        const hintOk = M.mode !== 'online' && mode === 'guess' && v.mode !== 'race' || (M.mode !== 'online' && mode === 'guess');
        return `<div class="mm-pal">${pal}</div><div class="mm-acts"><button class="go" data-u="submit" ${mode && full ? '' : 'disabled'}>${mode === 'set' ? 'Lock in code' : 'Submit'}</button><button data-u="clear" ${mode ? '' : 'disabled'}>Clear</button>${hintOk ? '<button data-u="hint" title="Knuth solver hint">Hint</button>' : ''}</div>`;
      }

      function statusText() {
        if (scene !== 'game' || !V) return '';
        const v = V, cfg = v.cfg, opp = 1 - viewer, on = fullName(opp);
        if (v.phase === 'set') {
          if (iMake() && !v.locked[viewer]) return v.mode === 'turns' ? `Round ${v.round}: you are the <b>code maker</b>. Choose a secret code.` : 'Choose your <b>secret code</b> for your opponent.';
          if (iMake()) return `Code locked. Waiting for <b>${E(on)}</b>…`;
          return `<b>${E(on)}</b> is choosing a secret code…`;
        }
        if (v.phase === 'play') {
          if (iBreak()) {
            if (v.done[viewer]) return v.mode === 'race' ? `Out of rows. <b>${E(on)}</b> is still going.` : 'Out of rows.';
            return `Guess <b>${v.rows[viewer].length + 1}</b> of ${cfg.rows}${v.mode === 'race' ? `<br><small>${E(on)}: ${v.rows[opp].length} guess${v.rows[opp].length === 1 ? '' : 'es'}</small>` : ''}${v.mode === 'turns' ? `<br><small>Round ${v.round} of ${v.rounds} · you break</small>` : ''}`;
          }
          return `<b>${E(on)}</b> is breaking your code · guess ${v.rows[1 - viewer].length + 1} of ${cfg.rows}`;
        }
        if (v.phase === 'between') return `Round ${v.round} complete`;
        return 'Game over';
      }

      function infoHtml() {
        if (!V || scene !== 'game') return '';
        const v = V, bs = boardSeat(), used = v.rows[bs].length;
        const cells = [];
        cells.push(`<div>Guesses<b>${used} / ${v.cfg.rows}</b></div>`);
        const el = Math.max(0, Math.floor(((M.tEnd || now()) - M.t0) / 1000));
        cells.push(`<div>Time<b>${M.t0 ? Math.floor(el / 60) + ':' + String(el % 60).padStart(2, '0') : '–'}</b></div>`);
        if (v.mode === 'turns') { cells.push(`<div>You<b>${v.pts[viewer]}</b></div>`); cells.push(`<div>${E(fullName(1 - viewer))}<b>${v.pts[1 - viewer]}</b></div>`); }
        else if (v.mode === 'solo') { cells.push(`<div>Best<b>${opt.best || '–'}</b></div>`); cells.push(`<div>Board<b>${v.cfg.pegs}/${v.cfg.colors}${v.cfg.dup ? '' : ' no rep.'}</b></div>`); }
        return cells.join('');
      }

      function refresh() {
        if (scene !== 'game' || !V) return;
        layout();
        boardEl.innerHTML = boardHtml();
        rightEl.innerHTML = rightHtml();
        stEl.innerHTML = statusText();
        infoEl.innerHTML = infoHtml();
        const mh = miniHtml(); miniEl.hidden = !mh || PORT; miniEl.innerHTML = mh;
        titEl.textContent = V.mode === 'solo' ? 'Break the code' : V.mode === 'race' ? 'Duel' : 'Turns';
      }

      function hud() {
        const g = scene === 'game';
        bMenu.hidden = !g; titEl.hidden = !g; boardEl.hidden = !g; rightEl.hidden = !g; infoEl.hidden = !g; stEl.hidden = !g;
        netEl.hidden = !(g && M.mode === 'online');
        if (!g) miniEl.hidden = true;
      }

      function place(c) {
        if (!canEdit()) return;
        const n = V.cfg.pegs;
        while (U.cur.length < n) U.cur.push(-1);
        let i = U.sel;
        if (i < 0 || i >= n) i = U.cur.findIndex(x => x < 0);
        if (i < 0) i = n - 1;
        U.cur[i] = c; U.hint = false;
        const nx = U.cur.findIndex((x, j) => x < 0 && j > i), any = U.cur.findIndex(x => x < 0);
        U.sel = nx >= 0 ? nx : any >= 0 ? any : -1;
        au.peg(); refresh();
      }
      function clearSlot(i) {
        if (!canEdit()) return;
        U.cur[i] = -1; U.sel = i; U.hint = false; au.pop(); refresh();
      }
      function clearAll() { if (!canEdit()) return; U.cur = Array(V.cfg.pegs).fill(-1); U.sel = 0; U.hint = false; au.pop(); refresh(); }
      function backspace() {
        if (!canEdit()) return;
        let i = -1; for (let j = U.cur.length - 1; j >= 0; j--) if (U.cur[j] >= 0) { i = j; break; }
        if (i >= 0) clearSlot(i);
      }

      function submit() {
        if (!canEdit()) return;
        const mode = editing();
        const n = V.cfg.pegs;
        if (U.cur.length !== n || U.cur.some(x => x < 0)) { api.toast('Fill every peg first'); return; }
        if (!V.cfg.dup && new Set(U.cur).size !== n) { api.toast('Colours cannot repeat on this board'); au.bad(); return; }
        const code = U.cur.slice();
        if (mode === 'set') act({ k: 'code', code }); else act({ k: 'guess', g: code });
        U.hint = false;
      }

      function hintNow() {
        if (!canEdit() || editing() !== 'guess' || M.mode === 'online') return;
        const bs = boardSeat();
        const g = mmPick(V.cfg, V.rows[bs], 'Hard');
        U.cur = g.slice(); U.sel = -1; U.hint = true; M.hints++;
        au.good(); refresh();
        api.toast('Knuth solver suggests this guess');
      }

      wrap.addEventListener('click', e => {
        const t = e.target;
        const u = t.closest('[data-u]');
        if (u) {
          au.tick();
          const k = u.dataset.u;
          if (k === 'submit') submit(); else if (k === 'clear') clearAll(); else if (k === 'hint') hintNow();
          else if (k === 'menu') { if (pane.open && pane.kind === 'menu') pane.hide(); else showMenu(); }
          else if (k === 'help') showRules(() => { if (scene === 'title') showTitle(); else pane.hide(); });
          return;
        }
        const s = t.closest('[data-slot]');
        if (s && !s.closest('.gx-pane')) { const i = +s.dataset.slot; if (U.cur[i] >= 0) clearSlot(i); else { U.sel = i; refresh(); } }
      });

      let dr = null;
      wrap.addEventListener('pointerdown', e => {
        const b = e.target.closest('.mm-pal button[data-c]');
        if (!b || b.disabled || !canEdit()) return;
        dr = { c: +b.dataset.c, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId, ghost: null };
        try { b.setPointerCapture(e.pointerId); } catch (x) {}
      });
      wrap.addEventListener('pointermove', e => {
        if (!dr || e.pointerId !== dr.id) return;
        if (!dr.moved && Math.hypot(e.clientX - dr.x, e.clientY - dr.y) > 7) {
          dr.moved = true;
          const g = document.createElement('div'); g.className = 'mm-ghost';
          g.innerHTML = pg(dr.c); wrap.append(g); dr.ghost = g;
        }
        if (dr.ghost) { dr.ghost.style.left = e.clientX + 'px'; dr.ghost.style.top = e.clientY + 'px'; }
      });
      const endDrag = e => {
        if (!dr || e.pointerId !== dr.id) return;
        const d = dr; dr = null;
        if (d.ghost) d.ghost.remove();
        if (d.moved) {
          const el = document.elementFromPoint(e.clientX, e.clientY), s = el && el.closest && el.closest('[data-slot]');
          if (s) { U.sel = +s.dataset.slot; place(d.c); }
        } else place(d.c);
      };
      wrap.addEventListener('pointerup', endDrag);
      wrap.addEventListener('pointercancel', e => { if (dr && dr.ghost) dr.ghost.remove(); dr = null; });

      api.on(window, 'keydown', e => {
        if (!api.alive || pane.open || scene !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return;
        const k = e.key;
        if (k >= '1' && k <= '8' && +k <= V.cfg.colors) place(+k - 1);
        else if (k === 'Backspace') { e.preventDefault(); backspace(); }
        else if (k === 'Enter') { e.preventDefault(); submit(); }
        else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); if (canEdit()) { const n = V.cfg.pegs, d = k === 'ArrowLeft' ? -1 : 1; U.sel = ((U.sel < 0 ? 0 : U.sel) + d + n) % n; refresh(); } }
        else if (k === 'h' || k === 'H') hintNow();
        else if (k === 'Delete') clearAll();
      });

      function commitRow(s, i) {
        if (s !== boardSeat()) return;
        U.anim = { s, i, t: now(), d: 1000 };
        const row = V.rows[s][i], b = (row.fb / 10) | 0, w = row.fb % 10;
        for (let j = 0; j < b + w; j++) api.timeout(() => { if (!api.alive) return; au.peg(); }, 120 + j * 130);
      }

      function setView(v, fx) {
        const prev = V;
        V = v;
        if (!prev || prev.phase !== v.phase || prev.round !== v.round || (prev.rows[0].length + prev.rows[1].length) > (v.rows[0].length + v.rows[1].length)) {
          U.cur = Array(v.cfg.pegs).fill(-1); U.sel = 0; U.hint = false;
          if (v.phase === 'play' && (!prev || prev.phase !== 'play')) { M.t0 = now(); M.tEnd = 0; }
        }
        if (fx) for (const e of fx) if (e.k === 'row') { commitRow(e.s, e.i); if (e.s === viewer) { U.cur = Array(v.cfg.pegs).fill(-1); U.sel = 0; U.hint = false; } }
        if (v.phase === 'over' || v.phase === 'between') { if (!M.tEnd) M.tEnd = now(); M.endAt = now() + (fx && fx.some(e => e.k === 'row') ? 1500 : 200); } else { M.tEnd = 0; M.endAt = 0; }
        scene = 'game'; hud(); refresh();
      }

      function broadcast(fx) {
        if (M.mode === 'online' && M.role === 'host') { if (S.phase === 'over') svDel('mastermind'); else svPut('mastermind', api.net.code, { S, names: M.names, human: M.human }); }
        setView(mmView(S, 0), fx);
        if (M.mode === 'online') M.pids.forEach((id, s) => { if (id && s !== 0 && M.human[s]) api.net.sendTo(id, { t: 'st', v: mmView(S, s), fx }); });
      }

      function doEngine(s, a) {
        if (!S) return false;
        const fx = [];
        let ok = false;
        if (a.k === 'code') ok = mmSet(S, s, a.code);
        else if (a.k === 'guess') { const i = mmGuess(S, s, a.g, Math.round(now() - M.t0)); ok = i >= 0; if (ok) fx.push({ k: 'row', s, i }); }
        else if (a.k === 'next' && s === 0) ok = mmNext(S, Math.random);
        if (ok) { broadcast(fx); M.botAt = now() + (S.phase === 'set' ? 900 : botDelay()); }
        return ok;
      }

      function act(a) {
        if (M.role === 'guest') { api.net.send({ t: 'act', a }); return; }
        doEngine(viewer, a);
      }

      function botDelay() {
        if (!S) return 1000;
        if (S.mode === 'race') return opt.diff === 'Easy' ? 9000 + Math.random() * 4000 : opt.diff === 'Normal' ? 6000 + Math.random() * 3000 : 4000 + Math.random() * 2500;
        return 1500 + Math.random() * 1100;
      }

      function botTick() {
        if (M.role === 'guest' || !S || scene !== 'game' || pane.open || api.paused || now() < M.botAt || (U.anim && animBusy())) return;
        for (const s of [0, 1]) {
          if (s >= S.n || M.human[s]) continue;
          if (S.phase === 'set' && mmMak(S).includes(s) && !S.locked[s]) { doEngine(s, { k: 'code', code: mmRand(S.cfg) }); M.botAt = now() + 600; return; }
          if (S.phase === 'play' && mmBrk(S).includes(s) && !S.done[s]) {
            if (S.mode === 'race' && S.rows[s].length === 0 && !M.t0) return;
            doEngine(s, { k: 'guess', g: mmPick(S.cfg, S.rows[s], opt.diff) });
            return;
          }
        }
      }

      api.loop(() => {
        if (scene === 'game' && V) {
          botTick();
          if (M.endAt && now() > M.endAt && !pane.open) { M.endAt = 0; showEnd(); }
          if (V.mode === 'solo' && V.phase === 'play' || (V.phase === 'play' && M.t0)) {
            const s = Math.floor((now() - M.t0) / 1000);
            if (s !== M.shownT) { M.shownT = s; if (!pane.open) infoEl.innerHTML = infoHtml(); }
          }
          if (U.anim && now() - U.anim.t > 2300) { U.anim = null; }
        }
        const w = wrap.clientWidth;
        if (w && w !== wasW) { wasW = w; wrap.style.setProperty('--u', (w / W) + 'px'); }
        if (M.mode === 'online' && scene === 'game') {
          const on = api.net.connected || M.role === 'host';
          netEl.classList.toggle('bad', !on);
          netEl.lastChild.textContent = !on ? 'Reconnecting…' : M.role === 'host' ? 'Online · hosting' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
        }
      });

      function seatNames(n, humans) {
        const pool = shuffle(NAMES.slice()), out = [];
        for (let p = 0; p < n; p++) out[p] = humans[p] || pool.pop();
        return out;
      }

      function setupMsg(s) { return { t: 'setup', seat: s, names: M.names, human: M.human, cfg: S.cfg, mode: S.mode, rounds: S.rounds }; }

      function newMatch(mode) {
        M.tok++;
        const online = M.mode === 'online' && M.role === 'host';
        let humans = [];
        if (online) {
          const live = M.players.filter((x, i) => !i || api.net.players.some(z => z.id === x.id && !z.away));
          M.players = live;
          M.pids = [live[0].id, live[1] ? live[1].id : null];
          humans = [live[0].name, live[1] ? live[1].name : null];
          M.human = [true, !!live[1]];
          mode = opt.omode;
        } else if (mode === 'solo') { M.mode = 'cpu'; M.role = 'local'; M.human = [true]; humans = ['You']; M.pids = []; }
        else { M.mode = 'cpu'; M.role = 'local'; M.human = [true, false]; humans = ['You']; M.pids = []; }
        M.names = seatNames(mode === 'solo' ? 1 : 2, humans);
        viewer = 0; M.hints = 0; M.t0 = 0; M.tEnd = 0; M.lastRows = [0, 0]; U.anim = null; M.endAt = 0;
        S = mmNew(mode, cfgOf(), opt.rounds);
        if (online && M.pids[1]) api.net.sendTo(M.pids[1], setupMsg(1));
        V = null; pane.hide();
        if (S.phase === 'play') M.t0 = now();
        M.botAt = now() + 900;
        broadcast([]);
      }

      function nextRound() { if (M.role === 'guest') return; pane.hide(); doEngine(0, { k: 'next' }); }

      function soloScore() {
        const v = V, n = v.rows[0].length;
        let s = Math.round((v.cfg.rows + 1 - n) * 100 * mmMult(v.cfg));
        if (M.hints) s = Math.round(s * Math.max(.4, 1 - .2 * M.hints));
        return v.won[0] ? Math.max(10, s) : 0;
      }

      const codeHtml = c => c ? `<div class="mm-codes">${c.map(x => pg(x)).join('')}</div>` : '';

      function showEnd() {
        if (!V || (V.phase !== 'over' && V.phase !== 'between')) return;
        const v = V, host = M.role !== 'guest', online = M.mode === 'online', me = viewer, opp = 1 - viewer;
        let head, sub = '', body = '', btns;
        if (v.mode === 'solo') {
          const won = v.won[0], n = v.rows[0].length, sc = soloScore();
          head = won ? `Code cracked in ${n}!` : 'Out of guesses';
          sub = won ? `${sc} points${M.hints ? ` (${M.hints} hint${M.hints > 1 ? 's' : ''} used)` : ''} · ${Math.floor((M.tEnd - M.t0) / 1000)} s` : 'The secret code was:';
          body = codeHtml(v.reveal[0]);
          if (won) { au.win(); api.submit(sc); if (sc > (opt.best || 0)) { opt.best = sc; save(); } } else au.lose();
        } else if (v.mode === 'race') {
          const w = v.winner;
          head = w === me ? 'You cracked it first!' : w < 0 ? 'A draw' : `${E(fullName(w))} wins the race`;
          sub = w < 0 ? 'Nobody broke the code in time.' : `${E(fullName(w))} needed ${v.rows[w].length} guess${v.rows[w].length > 1 ? 'es' : ''}.`;
          body = `<p>Your opponent's code</p>${codeHtml(v.reveal[opp])}<p>Your code</p>${codeHtml(v.reveal[me])}`;
          if (w === me) au.win(); else if (w < 0) au.pass(); else au.lose();
        } else {
          const e = v.rEnd, over = v.phase === 'over';
          head = over ? (v.winner < 0 ? 'The match is a tie' : v.winner === me ? 'You win the match!' : `${E(fullName(v.winner))} wins the match`) : `Round ${v.round} of ${v.rounds}`;
          sub = e ? `${e.maker === me ? 'You made' : E(fullName(e.maker)) + ' made'} the code. ${e.brk === me ? 'You' : E(fullName(e.brk))} ${e.won ? `cracked it in ${e.n}` : 'did not crack it'}: ${e.pts} point${e.pts > 1 ? 's' : ''} for the maker.` : '';
          body = codeHtml(v.reveal[e ? e.maker : 0]) + `<table class="gx-tbl"><tr><th>Player</th><th>Points</th></tr><tr class="${v.pts[me] >= v.pts[opp] ? 'win' : ''}"><td><i style="background:${SEAT[0]}"></i>You</td><td>${v.pts[me]}</td></tr><tr class="${v.pts[opp] > v.pts[me] ? 'win' : ''}"><td><i style="background:${SEAT[1]}"></i>${E(fullName(opp))}</td><td>${v.pts[opp]}</td></tr></table>`;
          if (over) { if (v.winner === me) au.win(); else if (v.winner < 0) au.pass(); else au.lose(); } else au.good();
        }
        const over = v.phase === 'over';
        if (v.phase === 'between') btns = host ? '<button class="gx-big" data-a="next">Next round</button><button class="gx-big alt" data-a="menu">' + (online ? 'Leave' : 'Main menu') + '</button>' : '<p>Waiting for the host…</p><button class="gx-sm" data-a="menu">Leave</button>';
        else btns = host ? `<button class="gx-big" data-a="again">${online ? 'Rematch' : 'Play again'}</button>${online ? '<button class="gx-big alt" data-a="lobby">Back to lobby</button>' : ''}<button class="gx-big alt" data-a="menu">${online ? 'Leave' : 'Main menu'}</button>` : '<p>Waiting for the host…</p><button class="gx-sm" data-a="menu">Leave</button>';
        pane.show('end', `<div class="gx-box"><p class="gx-kick">${over ? 'Game over' : 'Round complete'}</p><h3>${head}</h3><p>${sub}</p>${body}${btns}</div>`, a => {
          if (a === 'next') nextRound();
          else if (a === 'again') newMatch(S.mode);
          else if (a === 'lobby') { pane.hide(); svDel('mastermind'); startOnline(); }
          else if (a === 'menu') { if (online) leaveOnline(); else showTitle(); }
        }, 'clear low');
      }

      function settingsHtml(online) {
        return `<div class="gx-grid">${row('Pegs', 'Code length', seg('pegs', [[4, '4'], [5, '5']], opt.pegs))}
${row('Colours', '', seg('colors', [[6, '6'], [8, '8']], opt.colors))}
${row('Rows', 'Guesses allowed', seg('rows', [[10, '10'], [12, '12']], opt.rows))}
${row('Repeats', 'Same colour twice', seg('dup', [[true, 'Allowed'], [false, 'No']], opt.dup))}
${row('Bots', 'Solver strength', seg('diff', [['Easy', 'Easy'], ['Normal', 'Normal'], ['Hard', 'Hardest']], opt.diff))}
${row('Turns match', 'Rounds', seg('rounds', [[2, '2'], [4, '4'], [6, '6']], opt.rounds))}
${row('Online mode', '1 v 1', seg('omode', [['race', 'Duel'], ['turns', 'Turns']], opt.omode))}
${row('Colour marks', 'Numbers on pegs', seg('sym', [[false, 'Off'], [true, 'On']], opt.sym))}</div>`;
      }

      function showTitle() {
        scene = 'title'; M.mode = 'cpu'; M.role = 'local'; S = null; V = null; U.anim = null; M.endAt = 0; hud();
        const render = () => pane.show('title', `<div class="gx-box wide"><p class="gx-kick">Code breaking</p><h3>Mastermind</h3>${mmLogo}${settingsHtml(false)}<button class="gx-big" data-a="solo">Break the code<small>Solo · random secret code${opt.best ? ` · best ${opt.best}` : ''}</small></button><div class="gx-row" style="gap:8px;flex-wrap:nowrap"><button class="gx-big alt" data-a="race" style="flex:1">Duel vs bot<small>Both race to crack</small></button><button class="gx-big alt" data-a="turns" style="flex:1">Turns vs bot<small>Maker and breaker</small></button></div><button class="gx-big alt" data-a="online">Play online<small>1 v 1 with a friend, bots can fill the seat</small></button><div class="gx-row"><button class="gx-sm" data-a="rules">How to play</button></div></div>`, onTitle, 'clear');
        const onTitle = a => {
          if (a.startsWith('set:')) { const [, k, v] = a.split(':'); opt[k] = parseV(v); save(); render(); return; }
          if (a === 'solo' || a === 'race' || a === 'turns') { M.mode = 'cpu'; M.role = 'local'; newMatch(a); }
          else if (a === 'online') startOnline();
          else if (a === 'rules') showRules(() => render());
        };
        render();
      }

      function showRules(back) {
        pane.show('rules', `<div class="gx-box wide"><p class="gx-kick">How to play</p><h3>Mastermind</h3>${mmRules}<button class="gx-big" data-a="x">Got it</button></div>`, () => { if (back) back(); else pane.hide(); });
      }

      function showMenu() {
        const online = M.mode === 'online';
        pane.show('menu', `<div class="gx-box"><h3>Paused</h3><button class="gx-big" data-a="resume">Resume</button>${online && M.role === 'host' ? '<button class="gx-big alt" data-a="lobby">Back to lobby</button>' : ''}${online ? '' : '<button class="gx-big alt" data-a="restart">New game</button>'}<button class="gx-big alt" data-a="rules">How to play</button><button class="gx-big red" data-a="quit">${online ? 'Leave game' : 'Main menu'}</button></div>`, a => {
          if (a === 'resume') pane.hide();
          else if (a === 'restart') newMatch(S.mode);
          else if (a === 'rules') showRules(() => showMenu());
          else if (a === 'lobby') { pane.hide(); svDel('mastermind'); startOnline(); }
          else if (a === 'quit') { if (M.mode === 'online') leaveOnline(); else showTitle(); }
        });
      }

      function leaveOnline() {
        M.tok++; M.mode = 'cpu'; M.role = 'local'; S = null; V = null; M.pids = []; M.players = [];
        svDel('mastermind'); api.net.close(); showTitle();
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
            M.tok++; M.role = 'local'; S = null; V = null; M.endAt = 0;
            au.lose();
            const hh = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
            const tt = reason === 'kicked' ? 'The host removed you from the game.' : reason === 'host-left' ? 'The host ended the game.' : 'The connection to the host was lost.';
            pane.show('left', `<div class="gx-box"><p class="gx-kick">Online</p><h3>${hh}</h3><p>${tt}</p><button class="gx-big" data-a="room">Online lobby</button><button class="gx-big alt" data-a="menu">Main menu</button></div>`, a => { if (a === 'room') startOnline(); else { api.net.close(); showTitle(); } });
          }
        });
      }

      function seatToBot(id) {
        const s = M.pids.indexOf(id);
        if (s < 1 || !S) return;
        const who = M.names[s];
        M.pids[s] = null; M.human[s] = false; M.names[s] = who + ' (bot)';
        M.botAt = now() + 1500;
        api.toast(who + ' left. A bot takes the seat.');
        refresh();
      }

      function sendSync(id) {
        if (!S) return;
        const s = M.pids.indexOf(id);
        if (s < 1 || !M.human[s]) return;
        api.net.sendTo(id, setupMsg(s));
        api.net.sendTo(id, { t: 'st', v: mmView(S, s), fx: null, sync: 1 });
      }

      async function startOnline() {
        M.tok++; const tok = M.tok;
        hookOnline();
        pane.hide(); scene = 'title'; V = null; hud();
        S = null; M.mode = 'online'; M.role = null;
        const r = await api.net.room({ title: 'Mastermind', sizes: [2], defaultSize: 2, min: 2, max: 2, bots: true });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { M.mode = 'cpu'; M.role = 'local'; return showTitle(); }
        M.role = r.role; M.players = r.players.slice(0, 2); M.bots = !!r.bots; M.size = 2;
        if (r.role === 'host') hostStart();
        else pane.show('wait', `<div class="gx-box"><p class="gx-kick">Online</p><h3>Connected</h3><p>Waiting for the host to start…</p><div class="gx-row"><button class="gx-sm" data-a="leave">Leave</button></div></div>`, a => { if (a === 'leave') leaveOnline(); });
      }

      function hostStart() {
        const sv = svGet('mastermind', api.net.code), map = sv && sv.S.phase !== 'over' && svMap(sv, M.players);
        if (!map) return newMatch(opt.omode);
        const left = sv.human.filter((h, i) => i > 0 && h).length - Object.keys(map).length;
        svAsk(pane, `Saved game: ${sv.S.mode === 'turns' ? 'round ' + sv.S.round + ' of ' + sv.S.rounds : 'duel'}.${left ? ' Your opponent is missing and will be replaced by a bot.' : ''}`, a => {
          if (a === 'go') resumeMatch(sv, map); else if (a === 'new') newMatch(opt.omode); else leaveOnline();
        });
      }

      function resumeMatch(sv, map) {
        M.tok++;
        S = sv.S;
        M.names = sv.names.slice(); M.human = [true, false]; M.pids = [M.players[0].id, null];
        if (sv.human[1]) { if (map[1]) { M.pids[1] = map[1].id; M.human[1] = true; } else M.names[1] += ' (bot)'; }
        viewer = 0; M.mode = 'online'; M.role = 'host'; M.hints = 0; M.t0 = 0; M.tEnd = 0; U.anim = null; M.endAt = 0;
        V = null; pane.hide();
        if (S.phase === 'play') M.t0 = now();
        M.botAt = now() + 900;
        if (M.pids[1]) sendSync(M.pids[1]);
        broadcast([]);
      }

      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (api.net.role === 'host') {
          if (M.role !== 'host' || !S || d.t !== 'act' || !d.a || typeof d.a !== 'object') return;
          const s = M.pids.indexOf(from);
          if (s < 1 || !M.human[s]) return;
          const a = d.a;
          if ((a.k === 'code' || a.k === 'guess') && doEngine(s, a)) return;
          api.net.sendTo(from, { t: 'st', v: mmView(S, s), fx: null, sync: 1 });
        } else if (d.t === 'setup') {
          M.tok++; M.mode = 'online'; M.role = 'guest'; viewer = d.seat; M.names = d.names; M.human = d.human;
          V = null; pane.hide(); M.endAt = 0; M.hints = 0; M.t0 = 0; U.anim = null;
          scene = 'game';
          wrap.dataset.cfg = '';
        } else if (M.role !== 'guest') return;
        else if (d.t === 'st' && d.v) {
          const first = !V;
          if (first) { V = d.v; layout(); }
          setView(d.v, d.sync ? null : d.fx);
          if (d.sync && V.phase === 'play') M.t0 = M.t0 || now();
        }
      }

      fit(true);
      root._mm = { M, U, opt, pane, place, submit, hintNow, act, get S() { return S; }, get V() { return V; }, get viewer() { return viewer; }, canEdit, editing, pick: (l) => mmPick(V.cfg, V.rows[boardSeat()], l), boardSeat };
      if (api.net.invite) startOnline(); else showTitle();
      return { destroy() { M.tok++; au.close(); } };
    }
  });

  Ameplay.covers.mastermind = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="mmc-g" cx="50%" cy="40%" r="80%"><stop offset="0" stop-color="#34425e"/><stop offset="1" stop-color="#121826"/></radialGradient>${MM_COL.slice(0, 6).map((c, i) => `<radialGradient id="mmc-${i}" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="${mmShade(c, .5)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${mmShade(c, -.4)}"/></radialGradient>`).join('')}</defs><rect width="400" height="300" fill="url(#mmc-g)"/><rect x="92" y="18" width="216" height="266" rx="20" fill="#e5e1d1" stroke="#fff" stroke-opacity=".6" stroke-width="3"/><rect x="104" y="30" width="192" height="42" rx="12" fill="#2f323d"/><g fill="#4a4e5c"><circle cx="140" cy="51" r="13"/><circle cx="180" cy="51" r="13"/><circle cx="220" cy="51" r="13"/><circle cx="260" cy="51" r="13"/></g><rect x="104" y="80" width="192" height="196" rx="12" fill="#2a2d36"/>${[[0, 4, 3, 2, 1, 0], [1, 1, 5, 3, 2, 0], [4, 0, 2, 2, 1, 1], [3, 5, 0, 4, 2, 1]].map((r, k) => { const y = 242 - k * 44; const cols = [[0, 4, 2, 3], [4, 0, 1, 5], [3, 3, 0, 4], [1, 2, 4, 5]][k]; return cols.map((c, i) => `<circle cx="${135 + i * 36}" cy="${y}" r="14" fill="url(#mmc-${c})"/><circle cx="${130 + i * 36}" cy="${y - 5}" r="4" fill="#fff" opacity=".5"/>`).join('') + [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b], j) => `<circle cx="${270 + a * 14}" cy="${y - 7 + b * 14}" r="5" fill="${j < 2 - (k % 2) ? '#0c0c0f' : j < 3 ? '#f4f4f0' : '#1a1c22'}" stroke="#777" stroke-width="1"/>`).join(''); }).join('')}</svg>`;
})();
