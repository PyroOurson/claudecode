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
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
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

  const ST_NAMES = ['Flag', 'Spy', 'Scout', 'Miner', 'Sergeant', 'Lieutenant', 'Captain', 'Major', 'Colonel', 'General', 'Marshal', 'Bomb'];
  const ST_COUNT = [1, 1, 8, 5, 4, 4, 4, 3, 2, 1, 1, 6];
  const ST_CH = 'FS23456789XB';
  const ST_LBL = ['', 'S', '2', '3', '4', '5', '6', '7', '8', '9', '10', ''];
  const ST_VAL = [0, 6, 2.5, 6, 3.5, 4.5, 6, 9, 13, 20, 30, 3];
  const ST_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const ST_LAKE = new Set();
  [4, 5].forEach(r => [2, 3, 6, 7].forEach(c => ST_LAKE.add(r * 10 + c)));

  function stFight(a, d) {
    if (d === 0) return 'w';
    if (d === 11) return a === 3 ? 'w' : 'l';
    if (a === 1 && d === 10) return 'w';
    return a > d ? 'w' : a < d ? 'l' : 't';
  }
  const stOwn = (p, i) => p === 0 ? 60 + i : 39 - i;

  const ST_STYLES = {
    balanced: { F: 3, B: 2.3, S: 2, 2: .6, 3: 1.8, 4: 1.2, 5: 1.4, 6: 1.3, 7: 1, 8: .9, 9: 1, X: 1.1 },
    defensive: { F: 3, B: 2.8, S: 2.4, 2: 1.2, 3: 2.2, 4: 1.7, 5: 1.9, 6: 2, 7: 1.8, 8: 2, 9: 2.2, X: 2.4 },
    aggressive: { F: 3, B: 1.7, S: 1.6, 2: .3, 3: 1.4, 4: .8, 5: .9, 6: .6, 7: .4, 8: .2, 9: .1, X: .1 },
    bluffer: { F: 3, B: 1.3, S: 2.6, 2: .9, 3: 2.2, 4: .3, 5: .4, 6: .8, 7: 1.5, 8: 2.2, 9: 2.6, X: 3 }
  };

  function stGen(style) {
    const pf = ST_STYLES[style] || ST_STYLES.balanced;
    for (let tries = 0; tries < 40; tries++) {
      const g = Array(40).fill(-1), free = new Set([...Array(40).keys()]);
      const put = (i, r) => { g[i] = r; free.delete(i); };
      const corner = style === 'defensive' && Math.random() < .7;
      const fc = corner ? (Math.random() < .5 ? 0 : 9) : style === 'bluffer' ? 1 + rnd(8) : rnd(10);
      const fi = 30 + fc;
      put(fi, 0);
      const guard = [];
      if (fc > 0) guard.push(fi - 1);
      if (fc < 9) guard.push(fi + 1);
      guard.push(fi - 10);
      shuffle(guard);
      const wantG = style === 'defensive' ? 3 : style === 'aggressive' ? 1 : style === 'bluffer' ? 2 : 2 + rnd(2);
      let bombs = 6;
      for (let k = 0; k < guard.length && k < wantG && bombs > 0; k++) { if (free.has(guard[k])) { put(guard[k], 11); bombs--; } }
      const rest = [];
      ST_COUNT.forEach((n, r) => { if (r === 0) return; const m = r === 11 ? bombs : n; for (let i = 0; i < m; i++) rest.push(r); });
      shuffle(rest);
      rest.sort((a, b) => (a === 11 ? 1 : 0) - (b === 11 ? 1 : 0));
      for (const r of rest) {
        const pref = pf[ST_CH[r]] ?? 1.5;
        let best = -1, bc = 1e9;
        for (const i of free) {
          const row = Math.floor(i / 10), col = i % 10;
          let c = Math.abs(row - pref) + Math.random() * 1.5;
          if (r === 2 && (col === 0 || col === 9)) c += .2;
          if (r === 11 && row === 0 && style !== 'bluffer') c += 1.5;
          if (c < bc) { bc = c; best = i; }
        }
        put(best, r);
      }
      let mov = 0;
      for (let c = 0; c < 10; c++) if (g[c] > 0 && g[c] < 11) mov++;
      if (mov >= 4) return g;
    }
    return stGen('balanced');
  }

  function stSetupOk(g) {
    if (!g || g.length !== 40) return false;
    const n = Array(12).fill(0);
    for (const r of g) { if (!(r >= 0 && r < 12)) return false; n[r]++; }
    return n.every((x, r) => x === ST_COUNT[r]);
  }

  function stNew(s0, s1) {
    const cells = Array(100).fill(null), ids = shuffle([...Array(80).keys()]);
    let k = 0;
    [s0, s1].forEach((s, p) => {
      for (let i = 0; i < 40; i++) cells[stOwn(p, i)] = { id: ids[k++], o: p, r: s[i], rev: false, mv: false };
    });
    const g = { cells, turn: 0, over: false, winner: -1, draw: false, reason: '', rep: [null, null], lost: [Array(12).fill(0), Array(12).fill(0)], last: null, moves: 0 };
    stCheckEnd(g, -1);
    return g;
  }

  function stMovesRaw(cells, o) {
    const out = [];
    for (let i = 0; i < 100; i++) {
      const p = cells[i];
      if (!p || p.o !== o || p.r === 0 || p.r === 11) continue;
      const r0 = (i / 10) | 0, c0 = i % 10;
      for (let d = 0; d < 4; d++) {
        let r = r0 + ST_DIRS[d][0], c = c0 + ST_DIRS[d][1];
        while (r >= 0 && r < 10 && c >= 0 && c < 10) {
          const j = r * 10 + c;
          if (ST_LAKE.has(j)) break;
          const q = cells[j];
          if (q) { if (q.o !== o) out.push([i, j]); break; }
          out.push([i, j]);
          if (p.r !== 2) break;
          r += ST_DIRS[d][0]; c += ST_DIRS[d][1];
        }
      }
    }
    return out;
  }

  function stMoves(g, o) {
    const all = stMovesRaw(g.cells, o), rp = g.rep && g.rep[o];
    if (!rp) return all;
    return all.filter(m => {
      const p = g.cells[m[0]];
      return !(rp.id === p.id && rp.n >= 3 && !g.cells[m[1]] && m[0] === rp.to && m[1] === rp.from);
    });
  }

  function stCheckEnd(g, mover) {
    const a = stMoves(g, g.turn).length, b = stMoves(g, g.turn ^ 1).length;
    if (mover >= 0 && g.flagTaken) { g.over = true; g.winner = mover; g.reason = 'flag'; return; }
    if (a === 0 && b === 0) { g.over = true; g.draw = true; g.winner = -1; g.reason = 'draw'; }
    else if (a === 0) { g.over = true; g.winner = g.turn ^ 1; g.reason = 'stuck'; }
  }

  function stApply(g, m) {
    const [a, b] = m, p = g.cells[a], q = g.cells[b], evs = [];
    const dist = stDist(a, b);
    if (!q) {
      p.mv = true;
      if (dist > 1) p.rev = true;
      g.cells[a] = null; g.cells[b] = p;
      const rp = g.rep[p.o];
      if (rp && rp.id === p.id && a === rp.to && b === rp.from) g.rep[p.o] = { id: p.id, from: a, to: b, n: rp.n + 1 };
      else g.rep[p.o] = { id: p.id, from: a, to: b, n: 1 };
      evs.push({ k: 'm', from: a, to: b, id: p.id, o: p.o, r: dist > 1 ? p.r : -1, far: dist > 1 });
    } else {
      p.rev = true; q.rev = true; p.mv = true;
      const res = stFight(p.r, q.r);
      g.rep[p.o] = null;
      evs.push({ k: 'b', from: a, to: b, a: { id: p.id, r: p.r, o: p.o }, d: { id: q.id, r: q.r, o: q.o }, res, far: dist > 1 });
      g.cells[a] = null;
      if (res === 'w') { g.lost[q.o][q.r]++; g.cells[b] = p; if (q.r === 0) g.flagTaken = true; }
      else if (res === 'l') g.lost[p.o][p.r]++;
      else { g.lost[p.o][p.r]++; g.lost[q.o][q.r]++; g.cells[b] = null; }
    }
    g.last = [a, b]; g.moves++;
    const mover = g.turn;
    g.turn ^= 1;
    stCheckEnd(g, mover);
    return evs;
  }

  function stView(g, p) {
    const full = g.over;
    return {
      cells: g.cells.map(c => c && { id: c.id, o: c.o, r: (c.o === p || c.rev || full) ? c.r : -1, mv: c.mv, rev: c.rev }),
      turn: g.turn, over: g.over, winner: g.winner, draw: g.draw, reason: g.reason,
      lost: g.lost.map(a => a.slice()), last: g.last && g.last.slice(), moves: g.moves, rep: g.rep.map(r => r && { ...r })
    };
  }

  function stPoolCounts(view, owner) {
    const n = ST_COUNT.slice();
    for (let r = 0; r < 12; r++) n[r] -= view.lost[owner][r];
    for (const c of view.cells) if (c && c.o === owner && c.rev) n[c.r]--;
    return n;
  }

  function stSampleWorld(view, me) {
    const en = me ^ 1, pool = ST_COUNT.slice();
    for (let r = 0; r < 12; r++) pool[r] -= view.lost[en][r];
    const un = [], mv = [], out = new Array(100).fill(-1);
    view.cells.forEach((c, i) => {
      if (!c || c.o !== en) return;
      if (c.r >= 0) { pool[c.r]--; out[i] = c.r; }
      else (c.mv ? mv : un).push(i);
    });
    const depth = i => en === 0 ? Math.floor(i / 10) - 6 : 3 - Math.floor(i / 10);
    const free = un.slice();
    const takeW = fn => {
      let tot = 0; const ws = free.map(i => { const w = fn(i); tot += w; return w; });
      let x = Math.random() * tot, k = 0;
      while (k < free.length - 1 && x > ws[k]) { x -= ws[k]; k++; }
      return free.splice(k, 1)[0];
    };
    let fpos = -1;
    if (pool[0] > 0 && free.length) { fpos = takeW(i => [.3, .6, 1.5, 4][clamp(depth(i), 0, 3)]); out[fpos] = 0; pool[0]--; }
    for (let k = 0; k < pool[11] && free.length; k++) {
      const i = takeW(i2 => {
        let w = [.5, 1, 1.4, 1.2][clamp(depth(i2), 0, 3)];
        if (fpos >= 0 && Math.abs(i2 - fpos) <= 10 && (Math.abs(i2 - fpos) === 10 || Math.abs(i2 - fpos) === 1)) w += 4;
        return w;
      });
      out[i] = 11;
    }
    pool[11] = 0;
    const rest = [];
    pool.forEach((n, r) => { if (r !== 0) for (let k = 0; k < Math.max(0, n); k++) rest.push(r); });
    shuffle(rest);
    const slots = free.concat(mv);
    shuffle(slots);
    slots.forEach(i => { let r = rest.pop(); if (r === undefined) r = 3; out[i] = r; });
    mv.forEach(i => { if (out[i] === 11 || out[i] === 0) out[i] = 3 + rnd(5); });
    return out;
  }

  function stFlagProb(view, me) {
    const en = me ^ 1, pool = stPoolCounts(view, en), P = new Array(100).fill(0);
    if (pool[0] <= 0) return P;
    let tot = 0;
    view.cells.forEach((c, i) => {
      if (!c || c.o !== en || c.r >= 0 || c.mv) return;
      const d = en === 0 ? Math.floor(i / 10) - 6 : 3 - Math.floor(i / 10);
      P[i] = [.3, .6, 1.5, 4][clamp(d, 0, 3)]; tot += P[i];
    });
    if (tot > 0) for (let i = 0; i < 100; i++) P[i] /= tot;
    return P;
  }

  const stDist = (a, b) => Math.abs(((a / 10) | 0) - ((b / 10) | 0)) + Math.abs(a % 10 - b % 10);

  function stOutcome(a, d) {
    const res = stFight(a, d);
    return res === 'w' ? ST_VAL[d] : res === 'l' ? -ST_VAL[a] : ST_VAL[d] - ST_VAL[a];
  }

  const ST_LEVEL = {
    easy: { K: 3, noise: 2.6, rnd: .22, bluff: .02, flag: .6 },
    normal: { K: 16, noise: .5, rnd: .02, bluff: .12, flag: 1 },
    hard: { K: 48, noise: .18, rnd: 0, bluff: .24, flag: 1.2, deep: .4 }
  };

  function stAI(view, me, level, mem) {
    const L = ST_LEVEL[level] || ST_LEVEL.normal, en = me ^ 1;
    const g = { cells: view.cells, rep: view.rep || [null, null] };
    const moves = stMoves(g, me);
    if (!moves.length) return null;
    if (Math.random() < L.rnd) return pick(moves);
    const myPool = stPoolCounts(view, me);
    const belTot = [0, 0];
    const bel = [Array(12).fill(0), Array(12).fill(0)];
    for (let e = 1; e <= 10; e++) for (let mvd = 0; mvd < 2; mvd++) {
      let tot = 0, sum = 0;
      for (let r = 0; r < 12; r++) {
        if (mvd && (r === 0 || r === 11)) continue;
        const n = Math.max(0, myPool[r]);
        tot += n; sum += n * stOutcome(e, r);
      }
      bel[mvd][e] = tot ? sum / tot : 0;
      belTot[mvd] = tot;
    }
    const fp = stFlagProb(view, me);
    const frontRow = i => me === 0 ? 9 - Math.floor(i / 10) : Math.floor(i / 10);
    mem = mem || {};
    const score = new Array(moves.length).fill(0);
    const worlds = [];
    for (let k = 0; k < L.K; k++) worlds.push(stSampleWorld(view, me));
    for (const w of worlds) {
      const rk = i => { const c = view.cells[i]; return c.o === me || c.r >= 0 ? c.r : w[i]; };
      moves.forEach((m, mi) => {
        const [a, b] = m, pa = view.cells[a], qb = view.cells[b];
        let v = 0;
        const sim = new Array(100);
        for (let i = 0; i < 100; i++) { const c = view.cells[i]; sim[i] = c ? { o: c.o, r: rk(i), rev: c.rev, mv: c.mv } : null; }
        const at = sim[a];
        if (qb) {
          const d = sim[b], res = stFight(at.r, d.r);
          if (res === 'w') { v += ST_VAL[d.r]; sim[b] = at; sim[a] = null; at.rev = true; at.mv = true; }
          else if (res === 'l') { v -= ST_VAL[at.r]; sim[a] = null; d.rev = true; }
          else { v += ST_VAL[d.r] - ST_VAL[at.r]; sim[a] = null; sim[b] = null; }
        } else {
          sim[b] = at; sim[a] = null; at.mv = true;
        }
        let bestE = -1e9, bestReal = 0, bestMove = null;
        const em = stMovesRaw(sim, en);
        for (const e of em) {
          const x = sim[e[0]], y = sim[e[1]];
          let sc, real = 0;
          if (y) {
            if (!y.rev) {
              const mvd = y.mv ? 1 : 0;
              sc = belTot[mvd] ? bel[mvd][x.r] : 0;
              sc -= .25;
            } else sc = stOutcome(x.r, y.r);
            real = stOutcome(x.r, y.r);
          } else {
            sc = .02 * (en === 0 ? 9 - Math.floor(e[1] / 10) : Math.floor(e[1] / 10)) * .1;
            real = 0;
          }
          if (sc > bestE) { bestE = sc; bestReal = real; bestMove = e; }
        }
        v -= bestReal;
        if (L.deep && bestMove) {
          const [ea, eb] = bestMove, x = sim[ea], y = sim[eb];
          if (y) {
            const res = stFight(x.r, y.r);
            if (res === 'w') { sim[eb] = x; sim[ea] = null; } else if (res === 'l') sim[ea] = null; else { sim[ea] = null; sim[eb] = null; }
          } else { sim[eb] = x; sim[ea] = null; }
          let best3 = 0;
          for (const f of stMovesRaw(sim, me)) {
            const t = sim[f[1]];
            if (!t) continue;
            const o3 = stOutcome(sim[f[0]].r, t.r);
            if (o3 > best3) best3 = o3;
          }
          v += best3 * L.deep;
        }
        score[mi] += v;
      });
    }
    for (let mi = 0; mi < moves.length; mi++) score[mi] /= worlds.length;
    const decoy = mem.decoy;
    moves.forEach((m, mi) => {
      const [a, b] = m, p = view.cells[a], q = view.cells[b];
      let s = score[mi];
      const ra = frontRow(a), rb = frontRow(b);
      s += (rb - ra) * (p.r === 2 ? .05 : .09) * (p.r >= 9 && !p.rev ? .6 : 1);
      if (q) {
        if (q.r < 0) {
          s += 1.1;
          if (!q.mv) s += fp[b] * 60 * L.flag + (p.r === 3 ? 1.6 : 0);
          if (!p.rev) s -= ST_VAL[p.r] * (p.r >= 9 ? .16 : .05);
          if (p.r === 1) s -= 4;
        }
      } else if (!p.rev && p.r === 2 && stDist(a, b) > 1) s -= .25;
      if (view.last && view.last[1] === a && view.last[0] === b && !q) s -= .35;
      let near = 0;
      view.cells.forEach((c, i) => {
        if (!c || c.o !== en || c.r < 0) return;
        const da = stDist(a, i), db = stDist(b, i);
        if (stFight(p.r, c.r) === 'w' && c.r > 0) near += (da - db) * ST_VAL[c.r] * .045;
        else if (p.r === 1 && c.r === 10) near += (da - db) * .6;
      });
      if (!q) s += Math.max(-1, Math.min(1.6, near));
      if (p.r === 3 && !q) {
        let bd = 99;
        view.cells.forEach((c, i) => { if (c && c.o === en && c.r < 0 && !c.mv) { const dd = stDist(b, i); if (dd < bd) bd = dd; } });
        const ec = view.cells.filter(c => c && c.o === en && c.r !== 0 && c.r !== 11 && (c.mv || c.r >= 0)).length;
        if (ec < 8) s += (10 - bd) * .04 * L.flag;
      }
      if (decoy != null && p.id === decoy && !p.rev && !q) {
        s += (rb - ra) * .5;
        let danger = 0;
        for (const e of stMovesRaw(view.cells, en)) if (e[1] === b && view.cells[e[0]].r >= 0 && view.cells[e[0]].r > p.r) danger = 1;
        if (danger) s -= 3;
        else view.cells.forEach(c => { if (c && c.o === en && c.r >= 4 && c.r <= 9) s += .08; });
      }
      s += (Math.random() - .5) * L.noise * 2;
      score[mi] = s;
    });
    if (!mem.decoy || !view.cells.some(c => c && c.id === mem.decoy) || (mem.decoyT && mem.decoyT < view.moves - 40)) {
      mem.decoy = null;
      if (Math.random() < L.bluff) {
        const cands = view.cells.filter(c => c && c.o === me && !c.rev && c.r >= 4 && c.r <= 6);
        if (cands.length) { mem.decoy = pick(cands).id; mem.decoyT = view.moves; }
      }
    }
    let bi = 0;
    for (let i = 1; i < moves.length; i++) if (score[i] > score[bi]) bi = i;
    return moves[bi];
  }

  const ST_TEAM = [
    { top: '#ea5a4c', mid: '#c8352b', bot: '#8e1c16', edge: '#5e100c', hi: '#ff9a8c', ink: '#7a1812' },
    { top: '#5b97ee', mid: '#3369c9', bot: '#1d4296', edge: '#102a66', hi: '#a5c8ff', ink: '#16367c' }
  ];

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function star(c, cx, cy, R, r, rot = -Math.PI / 2) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot + i * Math.PI / 5, d = i % 2 ? r : R;
      c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * d, cy + Math.sin(a) * d);
    }
    c.closePath();
  }

  function stIcon(c, r) {
    const gold = '#e2b02c', goldD = '#6d4f0a', ink = '#2f3a24';
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
    if (r === 0) {
      c.strokeStyle = '#5a3a1a'; c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(-8, -15); c.lineTo(-8, 16); c.stroke();
      c.fillStyle = '#d4352b'; c.strokeStyle = '#7d1612'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(-7, -15); c.bezierCurveTo(-1, -19, 5, -10, 14, -14); c.lineTo(14, -1); c.bezierCurveTo(5, 3, -1, -6, -7, -2); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)'; star(c, 3, -8, 3.6, 1.5); c.fill();
    } else if (r === 11) {
      const g = c.createRadialGradient(-3, 0, 1, 0, 3, 12);
      g.addColorStop(0, '#6b6f7a'); g.addColorStop(1, '#14161b');
      c.fillStyle = g; c.beginPath(); c.arc(0, 4, 11, 0, TAU); c.fill();
      c.fillStyle = '#2a2d35'; rr(c, -4, -10, 8, 6, 2); c.fill();
      c.strokeStyle = '#5a3a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(5, -16, 10, -13); c.stroke();
      c.fillStyle = '#ffb400'; star(c, 11, -14, 5, 2); c.fill();
      c.fillStyle = '#ff4a1c'; star(c, 11, -14, 2.6, 1.1); c.fill();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-4, 0, 3.2, 2, -.7, 0, TAU); c.fill();
    } else if (r === 1) {
      c.fillStyle = '#26262e'; c.beginPath(); c.ellipse(0, -4, 16, 4.5, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(-8, -5); c.quadraticCurveTo(-9, -15, -3, -15); c.quadraticCurveTo(0, -13, 3, -15); c.quadraticCurveTo(9, -15, 8, -5); c.closePath(); c.fill();
      c.fillStyle = '#b0392e'; c.fillRect(-8, -8, 16, 3);
      c.fillStyle = '#1b1b22'; rr(c, -12, 2, 24, 8, 3.5); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-5.5, 6, 3, 1.6, 0, 0, TAU); c.ellipse(5.5, 6, 3, 1.6, 0, 0, TAU); c.fill();
      c.fillStyle = '#1b1b22'; c.beginPath(); c.arc(-5.5, 6, 1, 0, TAU); c.arc(5.5, 6, 1, 0, TAU); c.fill();
      c.strokeStyle = '#26262e'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, 13); c.quadraticCurveTo(0, 17, 6, 13); c.stroke();
    } else if (r === 2) {
      c.fillStyle = '#3a4150'; rr(c, -15, -4, 11, 20, 4); c.fill(); rr(c, 4, -4, 11, 20, 4); c.fill();
      rr(c, -12, -11, 5, 9, 2); c.fill(); rr(c, 7, -11, 5, 9, 2); c.fill();
      c.fillStyle = '#4b5365'; rr(c, -5.5, 0, 11, 6, 2); c.fill();
      c.fillStyle = '#6fc3ff'; c.beginPath(); c.arc(-9.5, 14, 3.6, 0, TAU); c.arc(9.5, 14, 3.6, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.arc(-10.5, 13, 1.2, 0, TAU); c.arc(8.5, 13, 1.2, 0, TAU); c.fill();
    } else if (r === 3) {
      c.strokeStyle = '#7a4f24'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 17); c.stroke();
      c.fillStyle = '#9ba3b3'; c.strokeStyle = '#3d4352'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(-16, 0); c.quadraticCurveTo(-12, -14, 0, -14); c.quadraticCurveTo(12, -14, 16, 0); c.lineTo(12, -1); c.quadraticCurveTo(8, -9, 0, -9); c.quadraticCurveTo(-8, -9, -12, -1); c.closePath(); c.fill(); c.stroke();
    } else if (r === 4) {
      c.strokeStyle = ink; c.lineWidth = 3.6;
      for (let k = 0; k < 3; k++) { const y0 = -11 + k * 8; c.beginPath(); c.moveTo(-12, y0 + 9); c.lineTo(0, y0); c.lineTo(12, y0 + 9); c.stroke(); }
    } else if (r === 5) {
      c.fillStyle = gold; c.strokeStyle = goldD; c.lineWidth = 1.5; rr(c, -12, -4, 24, 8, 2); c.fill(); c.stroke();
    } else if (r === 6) {
      c.fillStyle = gold; c.strokeStyle = goldD; c.lineWidth = 1.5;
      rr(c, -12, -10, 24, 7, 2); c.fill(); c.stroke(); rr(c, -12, 3, 24, 7, 2); c.fill(); c.stroke();
    } else if (r === 7) {
      c.fillStyle = gold; c.strokeStyle = goldD; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(0, -16); c.bezierCurveTo(13, -9, 13, 6, 0, 15); c.bezierCurveTo(-13, 6, -13, -9, 0, -16); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(0, -13); c.lineTo(0, 17); c.moveTo(0, -4); c.lineTo(6, -9); c.moveTo(0, -4); c.lineTo(-6, -9); c.moveTo(0, 4); c.lineTo(6, -1); c.moveTo(0, 4); c.lineTo(-6, -1); c.stroke();
    } else if (r === 8) {
      c.fillStyle = '#6b5a3e'; c.strokeStyle = '#2f2616'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(-3, -4); c.quadraticCurveTo(-12, -16, -18, -9); c.quadraticCurveTo(-14, -3, -17, 3); c.quadraticCurveTo(-9, 2, -3, 8); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(3, -4); c.quadraticCurveTo(12, -16, 18, -9); c.quadraticCurveTo(14, -3, 17, 3); c.quadraticCurveTo(9, 2, 3, 8); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#e8d9b0'; c.beginPath(); c.ellipse(0, 3, 4.5, 11, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -9, 4, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = gold; c.beginPath(); c.moveTo(3, -9); c.lineTo(8, -7); c.lineTo(3, -6.5); c.closePath(); c.fill();
    } else if (r === 9) {
      c.fillStyle = gold; c.strokeStyle = goldD; c.lineWidth = 1.2;
      [[0, -7, 7.5], [-10, 7, 7], [10, 7, 7]].forEach(([x, y, R]) => { star(c, x, y, R, R * .42); c.fill(); c.stroke(); });
    } else if (r === 10) {
      c.fillStyle = gold; c.strokeStyle = goldD; c.lineWidth = 1.1;
      [[-14, 6], [-7, -3], [0, -8], [7, -3], [14, 6]].forEach(([x, y], i) => { const R = i === 2 ? 6.8 : 5.4; star(c, x, y, R, R * .42); c.fill(); c.stroke(); });
      c.strokeStyle = ink; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 14, 7, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
    c.restore();
  }

  function stPaintPiece(c, o, r, S, o2) {
    const T = ST_TEAM[o], k = S / 64;
    c.save(); c.scale(k, k);
    c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, 5, 10, 56, 52, 9); c.fill();
    c.fillStyle = T.edge; rr(c, 3, 8, 58, 54, 9); c.fill();
    const g = c.createLinearGradient(0, 3, 0, 56);
    g.addColorStop(0, T.top); g.addColorStop(.45, T.mid); g.addColorStop(1, T.bot);
    c.fillStyle = g; rr(c, 3, 3, 58, 54, 9); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 1.6; rr(c, 4.5, 4.5, 55, 51, 8); c.stroke();
    if (r < 0) {
      c.fillStyle = 'rgba(0,0,0,.14)'; rr(c, 10, 10, 44, 40, 6); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.26)'; c.lineWidth = 1.4; rr(c, 10, 10, 44, 40, 6); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.22)'; star(c, 32, 30.5, 13, 5.4); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 1.4; c.beginPath(); c.arc(32, 30.5, 16, 0, TAU); c.stroke();
    } else {
      const lg = c.createLinearGradient(0, 9, 0, 49);
      lg.addColorStop(0, '#fbf6e6'); lg.addColorStop(1, '#e9dfc2');
      c.fillStyle = lg; rr(c, 8.5, 8.5, 47, 42, 6); c.fill();
      c.strokeStyle = T.ink; c.globalAlpha = .55; c.lineWidth = 1.2; rr(c, 8.5, 8.5, 47, 42, 6); c.stroke(); c.globalAlpha = 1;
      c.save(); c.translate(33, 32); c.scale(.74, .74); stIcon(c, r); c.restore();
      const lb = ST_LBL[r];
      if (lb) {
        c.font = '900 14px "Trebuchet MS",Arial,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
        c.lineWidth = 3; c.strokeStyle = 'rgba(251,246,230,.9)'; c.strokeText(lb, 12, 11);
        c.fillStyle = T.ink; c.fillText(lb, 12, 11);
      }
    }
    c.restore();
  }

  const stSprites = new Map();
  function stSprite(o, r, S) {
    const key = o + ':' + r + ':' + S;
    let cv = stSprites.get(key);
    if (cv) return cv;
    cv = document.createElement('canvas');
    cv.width = cv.height = S;
    stPaintPiece(cv.getContext('2d'), o, r, S);
    stSprites.set(key, cv);
    return cv;
  }
  const stChipUrl = (o, r) => stSprite(o, r, 80).toDataURL();

  function stPaintBoard(W, cell, X0, Y0) {
    const cv = document.createElement('canvas'), k = 2;
    cv.width = W * k; cv.height = W * k;
    const c = cv.getContext('2d'); c.scale(k, k);
    const bw = cell * 10;
    const wg = c.createLinearGradient(0, 0, W, W);
    wg.addColorStop(0, '#7c5430'); wg.addColorStop(.5, '#5e3f21'); wg.addColorStop(1, '#6f4a29');
    c.fillStyle = wg; rr(c, 0, 0, W, W, 18); c.fill();
    c.globalAlpha = .08;
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 2 ? '#000' : '#fff'; c.lineWidth = .8;
      const y = (i * 53.7) % W;
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + 5, W * .6, y - 6, W, y + 2); c.stroke();
    }
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; rr(c, 2, 2, W - 4, W - 4, 17); c.stroke();
    c.fillStyle = '#2f1d0e'; rr(c, X0 - 7, Y0 - 7, bw + 14, bw + 14, 8); c.fill();
    const fg = c.createLinearGradient(X0, Y0, X0 + bw, Y0 + bw);
    fg.addColorStop(0, '#b4c984'); fg.addColorStop(.5, '#9db66d'); fg.addColorStop(1, '#a8bf78');
    c.fillStyle = fg; c.fillRect(X0, Y0, bw, bw);
    let seed = 7;
    const rn = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = rn() < .5 ? 'rgba(60,90,30,.14)' : 'rgba(255,255,220,.16)';
      c.fillRect(X0 + rn() * bw, Y0 + rn() * bw, 1.6, 1.6);
    }
    for (let r = 0; r < 10; r++) for (let q = 0; q < 10; q++) {
      if ((r + q) % 2) { c.fillStyle = 'rgba(40,70,20,.07)'; c.fillRect(X0 + q * cell, Y0 + r * cell, cell, cell); }
    }
    c.strokeStyle = 'rgba(40,60,20,.55)'; c.lineWidth = 1.5;
    for (let i = 0; i <= 10; i++) {
      c.beginPath(); c.moveTo(X0 + i * cell, Y0); c.lineTo(X0 + i * cell, Y0 + bw); c.moveTo(X0, Y0 + i * cell); c.lineTo(X0 + bw, Y0 + i * cell); c.stroke();
    }
    [[2, 4], [6, 4]].forEach(([q, r]) => {
      const x = X0 + q * cell, y = Y0 + r * cell, w = cell * 2, h = cell * 2;
      c.fillStyle = '#6b8a4a'; rr(c, x - 3, y - 3, w + 6, h + 6, 18); c.fill();
      const wgr = c.createLinearGradient(x, y, x + w, y + h);
      wgr.addColorStop(0, '#5fbdf0'); wgr.addColorStop(.5, '#2b86cf'); wgr.addColorStop(1, '#1d63ab');
      c.fillStyle = wgr; rr(c, x + 2, y + 2, w - 4, h - 4, 15); c.fill();
      c.save(); rr(c, x + 2, y + 2, w - 4, h - 4, 15); c.clip();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.6;
      for (let i = 0; i < 9; i++) {
        const yy = y + 12 + i * (h - 20) / 8, ph = i * 1.7;
        c.beginPath();
        for (let t = 0; t <= 1.001; t += .05) { const xx = x + 6 + t * (w - 12), y2 = yy + Math.sin(t * 9 + ph) * 3; c[t ? 'lineTo' : 'moveTo'](xx, y2); }
        c.stroke();
      }
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; rr(c, x + 2, y + 2, w - 4, h - 4, 15); c.stroke();
    });
    return cv;
  }

  const ST_CSS = BASE_CSS.replace(/gm-@/g, 'gm-stratego') + `
.gm-stratego{--bx:#c8352b;--accent:#c8352b}
.gm-stratego .st-wrap{width:100%;display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:flex-start}
.gm-stratego .st-bd{position:relative;flex:1 1 380px;max-width:660px;min-width:0;border-radius:18px;overflow:hidden;box-shadow:0 12px 30px rgba(40,22,6,.35);background:#5e3f21}
.gm-stratego .st-bd canvas{display:block;width:100%;height:auto;border-radius:0;background:#5e3f21;touch-action:none}
.gm-stratego .st-side{flex:0 1 250px;min-width:230px;display:flex;flex-direction:column;gap:10px}
.gm-stratego .st-card{background:#fff;border:1px solid #e3e5f0;border-radius:16px;padding:10px 12px;box-shadow:0 4px 14px rgba(30,30,70,.07)}
.gm-stratego .st-stat{display:flex;align-items:center;gap:10px;font:800 15px/1.2 var(--sans)}
.gm-stratego .st-stat i{flex:none;width:14px;height:14px;border-radius:50%;background:#c8352b;box-shadow:0 0 0 3px rgba(200,53,43,.2)}
.gm-stratego .st-stat i.b{background:#3369c9;box-shadow:0 0 0 3px rgba(51,105,201,.2)}
.gm-stratego .st-stat small{display:block;font:600 12px/1.3 var(--sans);color:#6b7190;margin-top:2px}
.gm-stratego .st-h{margin:0 0 6px;font:900 11px var(--sans);letter-spacing:1.2px;text-transform:uppercase;color:#6b7190}
.gm-stratego .st-tray{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.gm-stratego .st-chip{position:relative;padding:0;border:2px solid transparent;border-radius:10px;background:#f3f4fa;aspect-ratio:1;touch-action:none;display:block}
.gm-stratego .st-chip img{width:100%;height:100%;display:block;pointer-events:none;-webkit-user-drag:none}
.gm-stratego .st-chip b{position:absolute;right:-3px;top:-5px;min-width:19px;height:19px;border-radius:10px;background:#2a2f45;color:#fff;font:800 11px/19px var(--sans);text-align:center;padding:0 4px}
.gm-stratego .st-chip.on{border-color:#e2b02c;background:#fff6d6}
.gm-stratego .st-chip.zero{opacity:.3}
.gm-stratego .st-row{display:flex;flex-wrap:wrap;gap:6px}
.gm-stratego .st-b{flex:1 1 auto;min-height:38px;padding:0 12px;border-radius:11px;border:2px solid #d5d8e8;background:#fff;color:#2a2f45;font:800 13px var(--sans)}
.gm-stratego .st-b.p{background:#c8352b;border-color:#c8352b;color:#fff;box-shadow:inset 0 -3px 0 rgba(0,0,0,.2)}
.gm-stratego .st-b:disabled{opacity:.4;pointer-events:none}
.gm-stratego .st-b.on{border-color:#e2b02c;background:#fff6d6}
.gm-stratego .st-caps{display:flex;flex-wrap:wrap;gap:3px;min-height:26px}
.gm-stratego .st-cap{position:relative;width:30px;height:30px}
.gm-stratego .st-cap img{width:100%;height:100%;display:block}
.gm-stratego .st-cap b{position:absolute;right:-2px;bottom:-3px;min-width:14px;height:14px;border-radius:7px;background:#2a2f45;color:#fff;font:800 9px/14px var(--sans);text-align:center}
.gm-stratego .st-log{max-height:120px;overflow:auto;font:600 12px/1.45 var(--sans);color:#3d4360}
.gm-stratego .st-log div{padding:1px 0;border-bottom:1px dashed #eceef6}
.gm-stratego .st-log div:first-child{font-weight:800;color:#1d2230}
.gm-stratego .st-logo{display:flex;justify-content:center;gap:0;margin:2px 0 6px}
.gm-stratego .st-logo img{width:54px;height:54px;margin:0 -4px;filter:drop-shadow(0 4px 4px rgba(0,0,0,.25))}
.gm-stratego .st-rk{display:grid;grid-template-columns:34px 1fr auto;gap:6px 8px;align-items:center;text-align:left;font:600 12.5px/1.3 var(--sans)}
.gm-stratego .st-rk img{width:34px;height:34px}
.gm-stratego .st-rk em{font-style:normal;font-weight:800;color:#6b7190}
@media(max-width:700px){.gm-stratego .st-side{flex:1 1 100%}.gm-stratego .st-tray{grid-template-columns:repeat(6,1fr)}}
`;

  const ST_HELP = `<div class="bx-rules">
<p><b>Goal.</b> Capture the enemy Flag, or leave your opponent with no piece that can move.</p>
<p><b>Setup.</b> Place all 40 pieces in your four rows by dragging them from the tray (or tap a piece, then tap a square). Presets and Random fill the board for you. The enemy cannot see what your pieces are.</p>
<p><b>Moving.</b> Red moves first. Move one piece one square up, down, left or right per turn. Pieces cannot enter the two lakes or jump over pieces. Bombs and the Flag never move. <b>Scouts (2)</b> move any distance in a straight line and may attack at the end of the move.</p>
<p><b>Attacking.</b> Move onto an enemy piece. Both pieces are revealed. The higher rank wins and takes the square, equal ranks are both removed. The Marshal (10) is the strongest, then General (9), Colonel (8), Major (7), Captain (6), Lieutenant (5), Sergeant (4), Miner (3), Scout (2), Spy (S).</p>
<p><b>Special pieces.</b> The <b>Spy</b> beats the Marshal only when the Spy attacks. A <b>Bomb</b> destroys any attacker except a <b>Miner</b>, which defuses it. Anything that attacks the Flag captures it.</p>
<p><b>Two-square rule.</b> You may not move the same piece back and forth between the same two squares more than three times in a row.</p>
<p><b>Controls.</b> Click or drag a piece, then click or drop it on a highlighted square. Keyboard: arrow keys move the cursor, <kbd>Enter</kbd> selects or moves. In setup: <kbd>2</kbd>-<kbd>9</kbd>, <kbd>0</kbd> (Marshal), <kbd>S</kbd>, <kbd>B</kbd>, <kbd>F</kbd> place a piece, <kbd>Delete</kbd> removes it.</p></div>`;

  const ST_ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="13" width="20" height="26" rx="4"/><rect x="35" y="25" width="20" height="26" rx="4"/><path d="M19 22l2 5h5l-4 3 1.5 5-4.5-3-4.5 3 1.5-5-4-3h5zM45 36a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM45 36v-3"/></svg>';

  Ameplay.register({
    id: 'stratego',
    title: 'Stratego',
    category: 'Board',
    tint: '#c8352b',
    blurb: 'Hide your army, bluff, and capture the enemy flag. Ten ranks, bombs and a lot of nerve.',
    help: '<kbd>Drag</kbd> pieces to deploy · click a piece then a green square to move · scouts slide any distance · the Spy beats the Marshal only when attacking · miners defuse bombs · <kbd>Enter</kbd> selects with the keyboard',
    width: 940,
    format: v => v + ' pts',
    icon: ST_ICON,
    _t: { stGen, stSetupOk, stNew, stMoves, stApply, stView, stAI, stFight },
    css: ST_CSS,
    mount(root, api) {
      const au = mkAudio(api);
      const sv = api.load() || {};
      const opt = { diff: ['easy', 'normal', 'hard'].includes(sv.diff) ? sv.diff : 'normal', mine: stSetupOk(sv.mine) ? sv.mine : null, fast: !!sv.fast, mode: sv.mode === 'online' ? 'online' : 'cpu' };
      const save = () => api.save({ diff: opt.diff, mine: opt.mine, fast: opt.fast, mode: opt.mode });
      const W = 660, CELL = 62, X0 = 20, Y0 = 20;

      const wrap = mk('div', 'st-wrap');
      const bd = mk('div', 'st-bd');
      const side = mk('div', 'st-side');
      wrap.append(bd, side); root.append(wrap);
      const { canvas, ctx, toLocal } = api.canvas(W, W, bd);
      canvas.style.borderRadius = '0';
      const netEl = mk('div', 'bx-net', '<i></i><span>Online</span>'); netEl.hidden = true; root.append(netEl);
      const pane = mk('div', 'bx-pane'); pane.hidden = true; root.append(pane);
      const bgc = stPaintBoard(W, CELL, X0, Y0);

      const M = {
        mode: 'cpu', role: 'local', phase: 'menu', me: 0, g: null, V: null, names: ['You', 'CPU'], tok: 0, mem: {},
        ready: [false, false], rematch: [false, false], log: [], aiPending: false, players: [], hooked: false, left: false, scored: false
      };
      const S = { cells: Array(40).fill(-1), hand: null, drag: null, hover: -1, cursor: 66 };
      const D = { cells: Array(100).fill(null), q: [], cur: null, sel: -1, targets: [], fx: [], final: null, banner: null, shake: 0, overlay: 0, cursor: -1 };
      let paneCb = null, killNet = null;
      const now = () => performance.now();
      const spd = () => opt.fast ? .55 : 1;

      const scr = i => { let r = (i / 10) | 0, c = i % 10; if (M.me === 1) { r = 9 - r; c = 9 - c; } return [X0 + c * CELL, Y0 + r * CELL]; };
      const sAt = (x, y) => {
        const c = Math.floor((x - X0) / CELL), r = Math.floor((y - Y0) / CELL);
        if (c < 0 || c > 9 || r < 0 || r > 9 || x < X0 || y < Y0) return -1;
        return r * 10 + c;
      };
      const wAt = (x, y) => { const s = sAt(x, y); if (s < 0) return -1; let r = (s / 10) | 0, c = s % 10; if (M.me === 1) { r = 9 - r; c = 9 - c; } return r * 10 + c; };

      function showPane(html, cb, cls) {
        pane.className = 'bx-pane' + (cls ? ' ' + cls : ''); pane.innerHTML = html; pane.hidden = false; paneCb = cb || null;
      }
      function hidePane() { pane.hidden = true; paneCb = null; pane.innerHTML = ''; }
      api.on(pane, 'click', e => {
        const b = e.target.closest('[data-a]');
        if (!b || !paneCb) return;
        au.unlock(); au.tone(520, .05, 'sine', .05);
        paneCb(b.dataset.a, b);
      });

      const sfx = {
        step: () => { au.tone(300, .06, 'triangle', .06, 200); au.noise(.05, .04, 900); },
        slide: () => { au.noise(.18, .05, 700); },
        clash: () => { au.tone(900, .22, 'square', .05, 300); au.tone(1350, .18, 'triangle', .04, 500, .02); au.noise(.12, .12, 2500, 0, 'highpass'); },
        flip: () => { au.tone(500, .08, 'sine', .05, 800); },
        win: () => { au.tone(520, .12, 'triangle', .06); au.tone(780, .16, 'triangle', .06, 0, .1); },
        lose: () => { au.tone(300, .3, 'sawtooth', .05, 110); au.noise(.2, .08, 600); },
        boom: () => { au.noise(.9, .3, 600); au.tone(120, .6, 'sine', .15, 40); },
        fanfare: () => { [523, 659, 784, 1046].forEach((f, i) => au.tone(f, .3, 'triangle', .07, 0, i * .13)); },
        defeat: () => { [392, 330, 262, 196].forEach((f, i) => au.tone(f, .35, 'sawtooth', .05, 0, i * .17)); },
        tick: () => au.tone(1100, .03, 'square', .02),
        place: () => au.tone(260, .05, 'triangle', .07, 180)
      };

      function ownCount(r) { let n = 0; for (const x of S.cells) if (x === r) n++; return n; }
      function placed() { let n = 0; for (const x of S.cells) if (x >= 0) n++; return n; }
      function setSetup(arr) { S.cells = arr.slice(); S.hand = null; S.drag = null; }

      function fromView(V) { return V.cells.map(c => c && { id: c.id, o: c.o, r: c.r, rev: c.rev, mv: c.mv }); }

      function clearBoardState() { D.q.length = 0; D.cur = null; D.sel = -1; D.targets = []; D.fx.length = 0; D.final = null; D.banner = null; D.overlay = 0; }

      function viewGame() { return M.V ? { cells: M.V.cells, rep: M.V.rep } : null; }
      const busy = () => !!D.cur || D.q.length > 0;
      
      function myMoves() {
        const g = viewGame();
        return g ? stMoves(g, M.me) : [];
      }
      function select(i) {
        D.sel = i; D.targets = [];
        if (i < 0) return;
        D.targets = myMoves().filter(m => m[0] === i).map(m => m[1]);
        if (!D.targets.length) { D.sel = -1; return false; }
        sfx.tick();
        return true;
      }

      function logAdd(s) { M.log.unshift(s); if (M.log.length > 40) M.log.pop(); }
      function describe(ev) {
        const mine = o => o === M.me;
        const nm = o => mine(o) ? 'Your' : 'Enemy';
        if (ev.k === 'm') return ev.far ? `${nm(ev.o)} Scout slides ${Math.max(Math.abs(((ev.from / 10) | 0) - ((ev.to / 10) | 0)), Math.abs(ev.from % 10 - ev.to % 10))} squares.` : null;
        const A = ST_NAMES[ev.a.r], Dn = ST_NAMES[ev.d.r];
        const res = ev.res === 'w' ? (ev.d.r === 0 ? 'captures the Flag!' : ev.d.r === 11 ? 'defuses the Bomb' : `wins`) : ev.res === 'l' ? (ev.d.r === 11 ? 'is blown up' : 'loses') : 'both are removed';
        return `${nm(ev.a.o)} ${A} attacks ${nm(ev.d.o).toLowerCase()} ${Dn}: ${res}`;
      }

      function pushEvents(evs, V) {
        evs.forEach(ev => D.q.push(ev));
        D.final = V; M.V = V;
        D.sel = -1; D.targets = [];
        renderSide();
      }

      function applyEv(ev) {
        if (ev.k === 'm') {
          const p = D.cells[ev.from];
          if (p) { if (ev.r >= 0) { p.r = ev.r; p.rev = true; } p.mv = true; D.cells[ev.to] = p; D.cells[ev.from] = null; }
        } else {
          const p = D.cells[ev.from], q = D.cells[ev.to];
          if (p) { p.r = ev.a.r; p.rev = true; p.mv = true; }
          if (q) { q.r = ev.d.r; q.rev = true; }
          D.cells[ev.from] = null;
          if (ev.res === 'w') D.cells[ev.to] = p; else if (ev.res === 't') D.cells[ev.to] = null;
        }
      }

      function burst(x, y, n, cols, sp = 220, life = 800, size = 5) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * TAU, v = sp * (.3 + Math.random());
          D.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t0: now(), life: life * (.6 + Math.random() * .6), col: pick(cols), size: size * (.5 + Math.random()), g: 380, spin: Math.random() * 6 });
        }
      }

      function startNext(t) {
        const ev = D.q.shift();
        if (ev.k === 'm') {
          const dist = Math.max(Math.abs(((ev.from / 10) | 0) - ((ev.to / 10) | 0)), Math.abs(ev.from % 10 - ev.to % 10));
          D.cur = { ev, t0: t, dur: Math.min(560, 200 + 55 * dist) * spd(), kind: 'm', piece: D.cells[ev.from] };
          D.cells[ev.from] = null;
          if (dist > 1) sfx.slide(); else sfx.step();
        } else {
          const a = D.cells[ev.from], d = D.cells[ev.to];
          D.cells[ev.from] = null;
          D.cur = { ev, t0: t, dur: 2600 * spd(), kind: 'b', a, d, sp: spd(), stage: 0, shaken: false };
        }
      }

      function finishCur() {
        const c = D.cur; D.cur = null;
        const ev = c.ev;
        if (c.kind === 'm') { c.piece.mv = true; if (ev.r >= 0) { c.piece.r = ev.r; c.piece.rev = true; } D.cells[ev.to] = c.piece; }
        else {
          const p = c.a, q = c.d;
          p.r = ev.a.r; p.rev = true; p.mv = true; q.r = ev.d.r; q.rev = true;
          if (ev.res === 'w') D.cells[ev.to] = p; else if (ev.res === 'l') D.cells[ev.to] = q; else D.cells[ev.to] = null;
          D.overlay = 0;
        }
        const d = describe(ev); if (d) logAdd(d);
        renderSide();
      }

      function afterIdle() {
        if (!D.final) return;
        D.cells = fromView(D.final);
        const V = D.final; D.final = null;
        renderSide();
        if (V.over) endGame(V);
      }

      function endGame(V) {
        if (M.phase === 'over') return;
        M.phase = 'over';
        const win = V.winner === M.me, draw = V.draw;
        D.banner = { t0: now(), text: draw ? 'DRAW' : win ? 'VICTORY' : 'DEFEAT', win, draw };
        if (draw) { sfx.win(); } else if (win) { sfx.fanfare(); } else sfx.defeat();
        let lostMine = 0, caps = 0;
        V.lost[M.me].forEach(n => lostMine += n); V.lost[M.me ^ 1].forEach(n => caps += n);
        let pts = 0;
        if (win && M.mode === 'cpu') {
          pts = Math.round(((40 - lostMine) * 10 + Math.max(0, 400 - V.moves)) * ({ easy: .5, normal: 1, hard: 1.5 }[opt.diff]));
          if (!M.scored) { M.scored = true; api.submit(pts); }
        }
        api.score(caps);
        const why = V.reason === 'flag' ? (win ? 'You captured the enemy flag.' : 'Your flag was captured.') : V.reason === 'stuck' ? (win ? 'The enemy has no pieces that can move.' : 'You have no pieces that can move.') : V.reason === 'resign' ? (win ? 'Your opponent resigned.' : 'You resigned.') : V.reason === 'left' ? 'Your opponent left the game.' : 'Neither side can move.';
        api.timeout(() => {
          if (M.phase !== 'over') return;
          const online = M.mode === 'online';
          showPane(`<div class="bx-box"><p class="bx-kick">${draw ? 'Draw' : win ? 'Victory' : 'Defeat'}</p><h3>${draw ? 'Stalemate' : win ? 'You win!' : 'You lose'}</h3><p>${why}</p>
<p>Moves ${V.moves} · captured ${caps} · lost ${lostMine}${pts ? ` · <b>${pts} pts</b>` : ''}</p>
${online ? `<button class="bx-btn" data-a="${M.left ? 'cpu' : 'rematch'}">${M.left ? 'Play vs computer' : M.rematch[M.me] ? 'Waiting for opponent…' : 'Rematch'}</button><button class="bx-btn alt" data-a="lobby">Back to lobby</button>` : `<button class="bx-btn" data-a="again">Play again</button><button class="bx-btn alt" data-a="menu">Menu</button>`}
<button class="bx-btn alt sm" data-a="look">Look at the board</button></div>`, a => {
            if (a === 'again') { hidePane(); beginSetup(); }
            else if (a === 'menu') showMenu();
            else if (a === 'look') { hidePane(); lookBar(); }
            else if (a === 'rematch') rematch();
            else if (a === 'cpu') { leaveOnline(); M.mode = 'cpu'; beginSetup(); }
            else if (a === 'lobby') toLobby();
          }, V.winner === M.me ? '' : '');
        }, 1600);
      }

      function lookBar() {
        showPane(`<div class="bx-row" style="position:absolute;left:0;right:0;bottom:8px;justify-content:center"><button class="bx-btn sm" data-a="back">Results</button></div>`, a => { if (a === 'back') { hidePane(); endGameRepane(); } }, 'clear');
      }
      function endGameRepane() { const V = M.V; M.phase = 'play'; endGame(V); }

      function doMove(p, m) {
        const g = M.g;
        if (!g || g.over || g.turn !== p || !stMoves(g, p).some(x => x[0] === m[0] && x[1] === m[1])) return false;
        const evs = stApply(g, m);
        if (g.over) g.reason = g.reason || '';
        pushEvents(evs, stView(g, M.me));
        if (M.mode === 'online' && M.role === 'host') api.net.send({ t: 'ev', evs, v: stView(g, 1) });
        return true;
      }

      function humanMove(m) {
        if (M.mode === 'online' && M.role === 'guest') {
          api.net.send({ t: 'mv', m });
          D.sel = -1; D.targets = []; M.pending = true;
          return;
        }
        doMove(M.me, m);
      }

      function maybeAI() {
        if (M.mode !== 'cpu' || M.phase !== 'play' || !M.g || M.g.over || M.g.turn !== 1 || busy() || M.aiPending) return;
        M.aiPending = true; const tok = M.tok;
        api.timeout(() => {
          M.aiPending = false;
          if (tok !== M.tok || M.phase !== 'play' || !M.g || M.g.over || M.g.turn !== 1) return;
          if (busy()) return;
          const m = stAI(stView(M.g, 1), 1, opt.diff, M.mem);
          if (m) doMove(1, m);
        }, (450 + rnd(500)) * spd());
      }

      function newSession() {
        M.tok++; M.g = null; M.V = null; M.mem = {}; M.log = []; M.aiPending = false; M.scored = false; M.left = false; M.pending = false;
        M.ready = [false, false]; M.rematch = [false, false];
        clearBoardState(); D.cells = Array(100).fill(null);
      }

      function beginSetup() {
        newSession();
        M.phase = 'setup'; M.mode = M.mode === 'online' ? 'online' : 'cpu';
        if (M.mode !== 'online') { M.role = 'local'; M.me = 0; M.names = ['You', 'CPU']; }
        setSetup(opt.mine || stGen('balanced'));
        api.score(0);
        hidePane(); renderSide();
      }

      function startBattle() {
        if (placed() !== 40) return;
        opt.mine = S.cells.slice(); save();
        if (M.mode === 'cpu') {
          const ai = stGen(pick(['balanced', 'balanced', 'defensive', 'aggressive', 'bluffer']));
          const mine = S.cells.slice();
          M.g = stNew(mine, ai); M.me = 0;
          M.V = stView(M.g, 0); D.cells = fromView(M.V);
          M.phase = 'play'; M.log = []; logAdd('Battle begins. Red moves first.');
          D.banner = { t0: now(), text: 'BATTLE', win: true, small: true };
          sfx.fanfare(); renderSide();
          return;
        }
        M.ready[M.me] = true;
        if (M.role === 'guest') api.net.send({ t: 'setup', s: S.cells.slice() });
        else { M.hostSetup = S.cells.slice(); tryStartOnline(); }
        renderSide();
      }

      function tryStartOnline() {
        if (M.role !== 'host' || !M.hostSetup || !M.guestSetup) return;
        M.g = stNew(M.hostSetup, M.guestSetup); M.me = 0;
        M.V = stView(M.g, 0); D.cells = fromView(M.V);
        M.phase = 'play'; M.log = []; logAdd('Battle begins. Red moves first.');
        D.banner = { t0: now(), text: 'BATTLE', win: true, small: true };
        sfx.fanfare(); hidePane();
        api.net.send({ t: 'go', v: stView(M.g, 1) });
        renderSide();
      }

      function menuHtml() {
        const imgs = [[0, 10], [1, -1], [0, 11], [1, 9], [0, 0]].map(([o, r]) => `<img src="${stChipUrl(o, r)}" alt="">`).join('');
        return `<div class="bx-box"><div class="st-logo">${imgs}</div><p class="bx-kick">Strategy</p><h3>Stratego</h3><p>Hide your army, bluff, and capture the enemy flag.</p>
<div class="bx-lbl">Computer level</div><div class="bx-seg" data-seg="diff">${['easy', 'normal', 'hard'].map(d => `<button data-a="d:${d}" class="${opt.diff === d ? 'on' : ''}">${d === 'hard' ? 'Hardest' : d[0].toUpperCase() + d.slice(1)}</button>`).join('')}</div>
<button class="bx-btn" data-a="cpu">Play vs computer<small>You are Red and move first</small></button>
<button class="bx-btn" data-a="online">Play online<small>1 vs 1 with a friend</small></button>
<div class="bx-row"><button class="bx-btn alt sm" data-a="help">How to play</button><button class="bx-btn alt sm" data-a="fast">Battle speed: ${opt.fast ? 'Fast' : 'Normal'}</button></div></div>`;
      }
      function showMenu() {
        M.tok++; M.phase = 'menu';
        if (M.mode === 'online') leaveOnline(true);
        clearBoardState(); D.cells = Array(100).fill(null); M.V = null; M.g = null;
        renderSide();
        showPane(menuHtml(), menuAct);
      }
      function menuAct(a) {
        if (a.startsWith('d:')) { opt.diff = a.slice(2); save(); showPane(menuHtml(), menuAct); }
        else if (a === 'cpu') { M.mode = 'cpu'; opt.mode = 'cpu'; save(); beginSetup(); }
        else if (a === 'online') startOnline();
        else if (a === 'fast') { opt.fast = !opt.fast; save(); showPane(menuHtml(), menuAct); }
        else if (a === 'help') showPane(`<div class="bx-box wide"><p class="bx-kick">Rules</p><h3>How to play Stratego</h3>${ST_HELP}${rankTable()}<button class="bx-btn" data-a="back">Back</button></div>`, () => showPane(menuHtml(), menuAct));
      }
      function rankTable() {
        const rows = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 11, 0].map(r => `<img src="${stChipUrl(0, r)}" alt=""><span><b>${ST_NAMES[r]}</b> ${r === 1 ? 'beats the Marshal when it attacks' : r === 2 ? 'moves any distance' : r === 3 ? 'defuses bombs' : r === 11 ? 'immovable, destroys attackers' : r === 0 ? 'capture it to win' : ''}</span><em>x${ST_COUNT[r]}</em>`).join('');
        return `<div class="bx-lbl">The army (${40} pieces)</div><div class="st-rk" style="margin-bottom:8px">${rows}</div>`;
      }

      function statusText() {
        if (M.phase === 'setup') {
          if (M.mode === 'online' && M.ready[M.me]) return ['Ready', 'Waiting for your opponent to finish deploying.'];
          return ['Deploy your army', `${placed()} / 40 placed. Drag pieces into the highlighted rows.`];
        }
        if (M.phase === 'play' || M.phase === 'over') {
          if (M.phase === 'over' || (M.V && M.V.over)) return ['Game over', ''];
          const mine = M.V && M.V.turn === M.me;
          if (busy()) return [mine ? 'Resolving…' : 'Resolving…', ''];
          return mine ? ['Your move', 'Pick a piece, then a highlighted square.'] : [M.mode === 'cpu' ? 'CPU is thinking…' : `${esc(M.names[M.me ^ 1])} is thinking…`, ''];
        }
        return ['', ''];
      }

      function capsHtml(lostArr, o) {
        const out = [];
        for (let r = 10; r >= 0; r--) if (r < 12 && lostArr[r]) out.push(`<div class="st-cap"><img src="${stChipUrl(o, r)}" alt="${ST_NAMES[r]}"><b>${lostArr[r]}</b></div>`);
        if (lostArr[11]) out.push(`<div class="st-cap"><img src="${stChipUrl(o, 11)}" alt="Bomb"><b>${lostArr[11]}</b></div>`);
        return out.join('') || '<span style="font:600 12px var(--sans);color:#9aa0bb">None yet</span>';
      }

      function renderSide() {
        const [h, sub] = statusText();
        const turnCls = M.phase === 'play' && M.V ? (M.V.turn === 0 ? '' : 'b') : (M.me === 0 ? '' : 'b');
        let html = '';
        if (M.phase === 'menu') { side.innerHTML = ''; return; }
        html += `<div class="st-card"><div class="st-stat"><i class="${turnCls}"></i><div>${h}<small>${sub}</small></div></div></div>`;
        if (M.phase === 'setup') {
          const rem = r => ST_COUNT[r] - ownCount(r);
          const chips = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 11, 0].map(r => `<button class="st-chip ${rem(r) <= 0 ? 'zero' : ''} ${S.hand && S.hand.r === r && S.hand.from < 0 ? 'on' : ''}" data-r="${r}" title="${ST_NAMES[r]} (${rem(r)} left)"><img src="${stChipUrl(M.me, r)}" alt="${ST_NAMES[r]}"><b>${rem(r)}</b></button>`).join('');
          const locked = M.mode === 'online' && M.ready[M.me];
          html += `<div class="st-card"><div class="st-h">Your pieces</div><div class="st-tray">${chips}</div></div>
<div class="st-card"><div class="st-h">Setups</div><div class="st-row">${['balanced', 'defensive', 'aggressive', 'bluffer'].map(s => `<button class="st-b" data-s="${s}" ${locked ? 'disabled' : ''}>${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}<button class="st-b" data-s="random" ${locked ? 'disabled' : ''}>Random</button>${opt.mine ? `<button class="st-b" data-s="mine" ${locked ? 'disabled' : ''}>My last</button>` : ''}<button class="st-b" data-s="clear" ${locked ? 'disabled' : ''}>Clear</button></div></div>
<div class="st-card"><div class="st-row"><button class="st-b p" data-s="go" ${placed() === 40 && !locked ? '' : 'disabled'}>${locked ? 'Waiting…' : 'Start the battle'}</button><button class="st-b" data-s="menu">Leave</button></div></div>`;
        } else if (M.V) {
          const V = M.V, en = M.me ^ 1;
          html += `<div class="st-card"><div class="st-h">You captured</div><div class="st-caps">${capsHtml(V.lost[en], en)}</div><div class="st-h" style="margin-top:8px">You lost</div><div class="st-caps">${capsHtml(V.lost[M.me], M.me)}</div></div>
<div class="st-card"><div class="st-h">Log</div><div class="st-log">${M.log.map(l => `<div>${esc(l)}</div>`).join('')}</div></div>
<div class="st-card"><div class="st-row"><button class="st-b" data-s="speed">${opt.fast ? 'Fast battles' : 'Normal battles'}</button><button class="st-b" data-s="help">Rules</button><button class="st-b" data-s="resign" ${M.phase === 'over' ? 'disabled' : ''}>Resign</button></div></div>`;
        }
        side.innerHTML = html;
      }

      api.on(side, 'click', e => {
        au.unlock();
        const chip = e.target.closest('.st-chip');
        if (chip && M.phase === 'setup') return;
        const b = e.target.closest('[data-s]');
        if (!b) return;
        const s = b.dataset.s;
        if (M.phase === 'setup') {
          if (['balanced', 'defensive', 'aggressive', 'bluffer'].includes(s)) { setSetup(stGen(s)); sfx.place(); }
          else if (s === 'random') { setSetup(stGen(pick(['balanced', 'defensive', 'aggressive', 'bluffer']))); sfx.place(); }
          else if (s === 'mine' && opt.mine) { setSetup(opt.mine); sfx.place(); }
          else if (s === 'clear') { setSetup(Array(40).fill(-1)); }
          else if (s === 'go') startBattle();
          else if (s === 'menu') { if (M.mode === 'online') leaveOnline(false); showMenu(); }
          renderSide();
        } else {
          if (s === 'speed') { opt.fast = !opt.fast; save(); renderSide(); }
          else if (s === 'help') { const prev = pane.innerHTML, cb = paneCb, cls = pane.className; showPane(`<div class="bx-box wide"><p class="bx-kick">Rules</p><h3>How to play Stratego</h3>${ST_HELP}<button class="bx-btn" data-a="back">Back</button></div>`, () => { if (prev && cls.indexOf('clear') < 0 && M.phase === 'over') { pane.className = cls; pane.innerHTML = prev; pane.hidden = false; paneCb = cb; } else hidePane(); }); }
          else if (s === 'resign') {
            showPane(`<div class="bx-box"><h3>Resign?</h3><p>You will lose this game.</p><button class="bx-btn" data-a="yes">Resign</button><button class="bx-btn alt" data-a="no">Keep playing</button></div>`, a => { hidePane(); if (a === 'yes') resign(); });
          }
        }
      });

      function resign() {
        if (M.phase !== 'play') return;
        if (M.mode === 'online' && M.role === 'guest') { api.net.send({ t: 'resign' }); return; }
        const g = M.g; if (!g || g.over) return;
        g.over = true; g.winner = M.me ^ 1; g.reason = 'resign';
        pushEvents([], stView(g, M.me));
        if (M.mode === 'online') api.net.send({ t: 'ev', evs: [], v: stView(g, 1) });
      }

      function startDragFromChip(e, r) {
        if (M.phase !== 'setup' || (M.mode === 'online' && M.ready[M.me])) return;
        if (ST_COUNT[r] - ownCount(r) <= 0) return;
        const p = toLocal(e);
        S.drag = { r, from: -1, x: p.x, y: p.y, moved: false, sx: e.clientX, sy: e.clientY };
        window.addEventListener('pointermove', dragMove); window.addEventListener('pointerup', dragUp, { once: true });
        e.preventDefault();
      }
      api.on(side, 'pointerdown', e => {
        const chip = e.target.closest('.st-chip');
        if (!chip || M.phase !== 'setup') return;
        au.unlock();
        startDragFromChip(e, +chip.dataset.r);
      });
      function dragMove(e) {
        if (!S.drag) return;
        const p = toLocal(e);
        S.drag.x = p.x; S.drag.y = p.y;
        if (Math.abs(e.clientX - S.drag.sx) + Math.abs(e.clientY - S.drag.sy) > 6) S.drag.moved = true;
      }
      function zoneIdx(x, y) {
        const s = sAt(x, y);
        if (s < 0) return -1;
        const r = (s / 10) | 0;
        return r >= 6 ? (r - 6) * 10 + s % 10 : -1;
      }
      function dragUp(e) {
        window.removeEventListener('pointermove', dragMove);
        const d = S.drag; S.drag = null;
        if (!d) return;
        const p = toLocal(e), k = zoneIdx(p.x, p.y);
        if (!d.moved) {
          if (d.from < 0) { S.hand = S.hand && S.hand.r === d.r && S.hand.from < 0 ? null : { r: d.r, from: -1 }; }
          else { S.hand = S.hand && S.hand.from === d.from ? null : { r: d.r, from: d.from }; }
          renderSide(); return;
        }
        S.hand = null;
        dropPiece(d, k);
        renderSide();
      }
      function dropPiece(d, k) {
        if (k < 0) { if (d.from >= 0) { S.cells[d.from] = -1; sfx.tick(); } return; }
        if (d.from >= 0) { const t = S.cells[k]; S.cells[k] = d.r; S.cells[d.from] = t; }
        else S.cells[k] = d.r;
        sfx.place();
      }

      function setupClick(x, y, e) {
        const k = zoneIdx(x, y);
        if (S.hand) {
          const h = S.hand; S.hand = null;
          if (k < 0) { if (h.from >= 0) S.cells[h.from] = -1; }
          else if (h.from === k) { }
          else if (h.from >= 0) { const t = S.cells[k]; S.cells[k] = h.r; S.cells[h.from] = t; sfx.place(); }
          else { S.cells[k] = h.r; sfx.place(); }
          renderSide(); return true;
        }
        return false;
      }

      api.on(canvas, 'pointerdown', e => {
        au.unlock();
        const p = toLocal(e);
        if (M.phase === 'setup') {
          if (M.mode === 'online' && M.ready[M.me]) return;
          if (setupClick(p.x, p.y, e)) return;
          const k = zoneIdx(p.x, p.y);
          if (k >= 0 && S.cells[k] >= 0) {
            S.drag = { r: S.cells[k], from: k, x: p.x, y: p.y, moved: false, sx: e.clientX, sy: e.clientY };
            window.addEventListener('pointermove', dragMove); window.addEventListener('pointerup', dragUp, { once: true });
          }
          return;
        }
        if (M.phase !== 'play' || busy() || !M.V || M.V.over || M.V.turn !== M.me || !pane.hidden) return;
        if (D.banner && !D.banner.small) return;
        const i = wAt(p.x, p.y);
        if (i < 0) { select(-1); return; }
        if (D.sel >= 0 && D.targets.includes(i)) { humanMove([D.sel, i]); return; }
        const c = M.V.cells[i];
        if (c && c.o === M.me) {
          if (D.sel === i) { select(-1); return; }
          if (select(i) !== false && D.sel === i) {
            D.drag = { from: i, x: p.x, y: p.y, moved: false, sx: e.clientX, sy: e.clientY };
            const mv = ev => { if (!D.drag) return; const q = toLocal(ev); D.drag.x = q.x; D.drag.y = q.y; if (Math.abs(ev.clientX - D.drag.sx) + Math.abs(ev.clientY - D.drag.sy) > 8) D.drag.moved = true; };
            const up = ev => {
              window.removeEventListener('pointermove', mv);
              const d = D.drag; D.drag = null;
              if (d && d.moved) { const q = toLocal(ev), j = wAt(q.x, q.y); if (D.targets.includes(j)) humanMove([d.from, j]); }
            };
            window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up, { once: true });
          }
        } else select(-1);
      });
      api.on(canvas, 'pointermove', e => {
        const p = toLocal(e);
        S.hover = M.phase === 'setup' ? zoneIdx(p.x, p.y) : -1;
        D.hover = wAt(p.x, p.y);
        if (S.drag) { S.drag.x = p.x; S.drag.y = p.y; }
      });
      api.on(canvas, 'pointerleave', () => { S.hover = -1; D.hover = -1; });

      api.on(window, 'keydown', e => {
        if (!root.isConnected || !pane.hidden) return;
        const k = e.key;
        if (M.phase === 'setup') {
          if (M.mode === 'online' && M.ready[M.me]) return;
          const mv = { ArrowUp: -10, ArrowDown: 10, ArrowLeft: -1, ArrowRight: 1 }[k];
          if (mv) { let c = S.cursor + mv; if (c >= 0 && c < 100 && (c / 10 | 0) >= 6) S.cursor = c; e.preventDefault(); return; }
          const kz = S.cursor - 60;
          const m = { S: 1, s: 1, B: 11, b: 11, F: 0, f: 0, X: 10, x: 10, 0: 10 }[k] ?? (/^[2-9]$/.test(k) ? +k : undefined);
          if (m !== undefined && kz >= 0 && kz < 40) {
            const old = S.cells[kz];
            if (old !== m && ST_COUNT[m] - ownCount(m) > 0) { S.cells[kz] = m; sfx.place(); renderSide(); }
            e.preventDefault();
          } else if ((k === 'Delete' || k === 'Backspace') && kz >= 0) { S.cells[kz] = -1; renderSide(); e.preventDefault(); }
          else if (k === 'r' || k === 'R') { setSetup(stGen(pick(['balanced', 'defensive', 'aggressive', 'bluffer']))); renderSide(); }
          else if (k === 'Enter' && placed() === 40) startBattle();
          return;
        }
        if (M.phase === 'play' && M.V && !busy() && M.V.turn === M.me) {
          const mv = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 };
          if (k in mv) {
            if (D.cursor < 0) D.cursor = 65;
            let r = (D.cursor / 10) | 0, c = D.cursor % 10;
            if (k === 'ArrowUp') r--; else if (k === 'ArrowDown') r++; else if (k === 'ArrowLeft') c--; else c++;
            r = clamp(r, 0, 9); c = clamp(c, 0, 9);
            D.cursor = r * 10 + c; e.preventDefault();
          } else if (k === 'Enter' || k === ' ') {
            const i = D.cursor;
            if (i < 0) return;
            if (D.sel >= 0 && D.targets.includes(i)) humanMove([D.sel, i]);
            else if (M.V.cells[i] && M.V.cells[i].o === M.me) select(i); else select(-1);
            e.preventDefault();
          } else if (k === 'Escape') select(-1);
        }
      });

      function drawPiece(o, r, x, y, scale = 1, alpha = 1, sx = 1) {
        const sp = stSprite(o, r, 128), s = CELL * scale;
        ctx.save();
        if (alpha !== 1) ctx.globalAlpha = alpha;
        ctx.translate(x + CELL / 2, y + CELL / 2);
        ctx.scale(sx, 1);
        ctx.drawImage(sp, -s / 2, -s / 2, s, s);
        ctx.restore();
      }
      function drawBig(o, r, cx, cy, size, sx = 1, alpha = 1, rot = 0) {
        const sp = stSprite(o, r, 128);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sx, 1);
        ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
        ctx.drawImage(sp, -size / 2, -size / 2, size, size);
        ctx.restore();
      }
      const cx = i => scr(i)[0] + CELL / 2, cy = i => scr(i)[1] + CELL / 2;

      function drawBattle(c, t) {
        const ev = c.ev, el = (t - c.t0) / c.sp;
        const a = c.a, d = c.d;
        const [fx, fy] = scr(ev.from), [tx, ty] = scr(ev.to);
        const slideEnd = 320;
        if (el < slideEnd) {
          const k = easeIO(el / slideEnd) * (ev.far ? .85 : .78);
          drawPiece(a.o, a.r, lerp(fx, tx, k), lerp(fy, ty, k), 1.05);
          D.cells[ev.to] = d; return;
        }
        D.cells[ev.to] = null;
        const e2 = el - slideEnd;
        const oa = clamp(e2 / 260, 0, 1) * (el > 2150 ? clamp(1 - (el - 2150) / 330, 0, 1) : 1);
        D.overlay = oa;
        ctx.save(); ctx.globalAlpha = oa * .72; ctx.fillStyle = '#0b0f1c'; ctx.fillRect(0, 0, W, W); ctx.restore();
        const size = 170, mid = W / 2;
        const ax0 = -size, dx0 = W + size;
        const inT = ease(clamp(e2 / 380, 0, 1));
        let ax = lerp(ax0, mid - 118, inT), dxp = lerp(dx0, mid + 118, inT);
        const clashT = clamp((e2 - 560) / 300, 0, 1);
        if (e2 > 560 && e2 < 860) { const bump = Math.sin(clashT * Math.PI); ax += bump * 66; dxp -= bump * 66; }
        if (!c.clashed && e2 > 700) { c.clashed = true; sfx.clash(); burst(mid, W / 2, 26, ['#ffe27a', '#fff', '#ffb347'], 330, 700, 4); D.shake = now(); }
        const flipA = a.rev0 === undefined ? (a.rev0 = !!(a.r >= 0 && a.rev)) : a.rev0;
        const flipD = d.rev0 === undefined ? (d.rev0 = !!(d.r >= 0 && d.rev)) : d.rev0;
        const known = (x, f) => f;
        const ta = clamp((e2 - 900) / 260, 0, 1), td = clamp((e2 - 1150) / 260, 0, 1);
        const showA = known(a, flipA) || ta >= .5, showD = known(d, flipD) || td >= .5;
        const sxA = flipA ? 1 : Math.abs(Math.cos(ta * Math.PI)), sxD = flipD ? 1 : Math.abs(Math.cos(td * Math.PI));
        if (!c.fa && !flipA && ta > 0) { c.fa = 1; sfx.flip(); }
        if (!c.fd && !flipD && td > 0) { c.fd = 1; sfx.flip(); }
        const ra = showA ? ev.a.r : -1, rd = showD ? ev.d.r : -1;
        const resT = e2 - 1500;
        let aAlpha = 1, dAlpha = 1, aRot = 0, dRot = 0, aDy = 0, dDy = 0;
        if (resT > 0 && !c.resolved) {
          c.resolved = true;
          const loseA = ev.res === 'l' || ev.res === 't', loseD = ev.res === 'w' || ev.res === 't';
          if (ev.d.r === 11 && ev.res === 'l') { sfx.boom(); burst(ax + size, W / 2, 50, ['#ff7a1a', '#ffd23f', '#ff4a1c', '#444'], 420, 1100, 8); D.shake = now(); }
          else if (ev.d.r === 11 && ev.res === 'w') { sfx.win(); burst(dxp, W / 2, 24, ['#9fe', '#fff', '#8cf'], 200, 900, 4); }
          else if (ev.d.r === 0) { sfx.fanfare(); burst(dxp, W / 2, 60, ['#ffe27a', '#ff5a4a', '#5aa0ff', '#7dff9a'], 420, 1400, 6); }
          else {
            if (loseA) burst(ax, W / 2, 20, [ST_TEAM[ev.a.o].mid, ST_TEAM[ev.a.o].top, '#ddd'], 300, 900, 8);
            if (loseD) burst(dxp, W / 2, 20, [ST_TEAM[ev.d.o].mid, ST_TEAM[ev.d.o].top, '#ddd'], 300, 900, 8);
            if (loseA || loseD) { (ev.a.o === M.me ? (loseA ? sfx.lose : sfx.win) : (loseD ? sfx.lose : sfx.win))(); }
          }
          c.out = { loseA: ev.res === 'l' || ev.res === 't', loseD: ev.res === 'w' || ev.res === 't' };
        }
        if (c.out && resT > 0) {
          const k = clamp(resT / 380, 0, 1);
          if (c.out.loseA) { aAlpha = 1 - k; aRot = -k * .6; aDy = k * 40; }
          if (c.out.loseD) { dAlpha = 1 - k; dRot = k * .6; dDy = k * 40; }
          if (!c.out.loseA) aDy = -Math.sin(k * Math.PI) * 14;
          if (!c.out.loseD) dDy = -Math.sin(k * Math.PI) * 14;
        }
        const lbl = ST_NAMES[ev.a.r] + ' (' + (ST_LBL[ev.a.r] || ST_NAMES[ev.a.r][0]) + ')';
        const mineA = ev.a.o === M.me;
        ctx.save();
        ctx.font = '900 16px "Trebuchet MS",Arial,sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#fff'; ctx.globalAlpha = oa;
        ctx.fillText(mineA ? 'YOUR ATTACK' : 'ENEMY ATTACK', ax, W / 2 - size / 2 - 22);
        ctx.fillText(mineA ? 'DEFENDER' : 'YOUR DEFENDER', dxp, W / 2 - size / 2 - 22);
        ctx.restore();
        if (aAlpha > .01) drawBig(ev.a.o, ra, ax, W / 2 + aDy, size, sxA, aAlpha * oa, aRot);
        if (dAlpha > .01) drawBig(ev.d.o, rd, dxp, W / 2 + dDy, size, sxD, dAlpha * oa, dRot);
        if (e2 > 1200 && e2 < 1500 + 700 && ra >= 0 && rd >= 0 || (resT > -300 && resT < 900 && ra >= 0 && rd >= 0)) {
          const txt = resultText(ev), tt = clamp((e2 - 1300) / 260, 0, 1);
          ctx.save(); ctx.globalAlpha = oa * tt; ctx.textAlign = 'center';
          ctx.font = '900 30px "Trebuchet MS",Arial,sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = '#111'; ctx.strokeText(txt, mid, W / 2 + size / 2 + 56); ctx.fillStyle = '#ffe27a'; ctx.fillText(txt, mid, W / 2 + size / 2 + 56);
          ctx.restore();
        }
        if (el > 2330) {
          if (ev.res === 'w') { const k = easeIO((el - 2330) / 220); const [px, py] = [lerp(lerp(fx, tx, .8), tx, k), lerp(lerp(fy, ty, .8), ty, k)]; drawPiece(a.o, a.r, px, py, 1.05); }
        }
      }

      function resultText(ev) {
        const A = ST_NAMES[ev.a.r], Dn = ST_NAMES[ev.d.r];
        if (ev.d.r === 0) return 'FLAG CAPTURED!';
        if (ev.d.r === 11) return ev.res === 'w' ? 'Bomb defused!' : 'BOOM! ' + A + ' destroyed';
        if (ev.a.r === 1 && ev.d.r === 10 && ev.res === 'w') return 'The Spy assassinates the Marshal!';
        if (ev.res === 't') return A + ' and ' + Dn + ' fall together';
        return ev.res === 'w' ? A + ' defeats ' + Dn : A + ' falls to ' + Dn;
      }

      function frame(t, dt) {
        if (D.cur) {
          const c = D.cur;
          if (c.kind === 'b') {
            if (c.skip && !c.skipped) { c.skipped = true; c.t0 -= Math.max(0, 2330 * c.sp - (t - c.t0)); }
            if ((t - c.t0) / c.sp > 2560) finishCur();
          } else if (t - c.t0 >= c.dur) finishCur();
        }
        if (!D.cur && D.q.length) startNext(t);
        if (!D.cur && !D.q.length && D.final) afterIdle();

        ctx.save();
        if (D.shake && t - D.shake < 380) { const k = 1 - (t - D.shake) / 380; ctx.translate((Math.random() - .5) * 10 * k, (Math.random() - .5) * 10 * k); }
        ctx.drawImage(bgc, 0, 0, W, W);
        const showTurn = M.phase === 'play' && M.V && !M.V.over && M.V.turn === M.me && !busy() && pane.hidden;

        if (M.phase === 'setup') drawSetup(t);
        else if (M.phase === 'play' || M.phase === 'over') {
          if (M.V && M.V.last && M.phase !== 'setup') {
            ctx.fillStyle = 'rgba(255,230,120,.26)';
            M.V.last.forEach(i => { const [x, y] = scr(i); ctx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2); });
          }
          if (D.sel >= 0) { const [x, y] = scr(D.sel); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4); }
          const pulse = .5 + .5 * Math.sin(t / 220);
          D.targets.forEach(j => {
            const [x, y] = scr(j), en = D.cells[j];
            if (en) { ctx.strokeStyle = `rgba(255,70,50,${.6 + .4 * pulse})`; ctx.lineWidth = 4; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6); }
            else { ctx.fillStyle = `rgba(40,160,60,${.55 + .25 * pulse})`; ctx.beginPath(); ctx.arc(x + CELL / 2, y + CELL / 2, 9 + pulse * 2, 0, TAU); ctx.fill(); }
          });
          for (let i = 0; i < 100; i++) {
            const c = D.cells[i];
            if (!c) continue;
            if (D.drag && D.drag.moved && D.drag.from === i) continue;
            const [x, y] = scr(i);
            const mine = c.o === M.me;
            const dim = M.phase === 'over' && !(M.V && M.V.over);
            drawPiece(c.o, c.r, x, y, mine && D.sel === i ? 1.06 : 1, dim ? .8 : 1);
            if (!mine && c.mv && c.r < 0) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x + CELL - 9, y + 10, 3, 0, TAU); ctx.fill(); }
            if (showTurn && mine && D.sel < 0 && D.hover === i && myMoves().some(m => m[0] === i)) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6); }
          }
          if (D.cur && D.cur.kind === 'm') {
            const c = D.cur, k = easeIO((t - c.t0) / c.dur), [fx, fy] = scr(c.ev.from), [tx, ty] = scr(c.ev.to);
            drawPiece(c.piece.o, c.piece.r, lerp(fx, tx, k), lerp(fy, ty, k) - Math.sin(k * Math.PI) * (c.ev.far ? 3 : 7), 1.06);
          }
          if (D.drag && D.drag.moved && D.cells[D.drag.from]) {
            const c = D.cells[D.drag.from]; drawPiece(c.o, c.r, D.drag.x - CELL / 2, D.drag.y - CELL / 2 - 6, 1.12, .95);
          }
          if (D.cursor >= 0 && showTurn) { const [x, y] = scr(D.cursor); ctx.strokeStyle = '#fff'; ctx.setLineDash([6, 4]); ctx.lineWidth = 2.5; ctx.strokeRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3); ctx.setLineDash([]); }
          if (D.cur && D.cur.kind === 'b') drawBattle(D.cur, t);
        }
        for (let i = D.fx.length - 1; i >= 0; i--) {
          const f = D.fx[i], a = (t - f.t0) / f.life;
          if (a >= 1) { D.fx.splice(i, 1); continue; }
          const el = (t - f.t0) / 1000;
          const x = f.x + f.vx * el, y = f.y + f.vy * el + .5 * f.g * el * el;
          ctx.save(); ctx.globalAlpha = 1 - a; ctx.translate(x, y); ctx.rotate(f.spin * el * 4); ctx.fillStyle = f.col;
          ctx.fillRect(-f.size / 2, -f.size / 2, f.size, f.size * .7);
          ctx.restore();
        }
        if (D.banner) {
          const b = D.banner, e = t - b.t0, life = b.small ? 1400 : 99999;
          if (e > life) D.banner = null;
          else {
            const k = ease(e / 380), a = b.small ? Math.min(1, (life - e) / 400) : 1;
            ctx.save(); ctx.globalAlpha = a;
            if (!b.small) { ctx.fillStyle = 'rgba(8,10,20,.45)'; ctx.fillRect(0, 0, W, W); }
            ctx.translate(W / 2, W / 2); ctx.scale(.6 + .4 * k, .6 + .4 * k);
            ctx.font = `900 ${b.small ? 64 : 92}px "Trebuchet MS",Arial,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.lineWidth = 12; ctx.strokeStyle = '#111'; ctx.strokeText(b.text, 0, 0);
            ctx.fillStyle = b.draw ? '#ddd' : b.win ? '#ffd23f' : '#ff5a4a'; ctx.fillText(b.text, 0, 0);
            ctx.restore();
          }
        }
        ctx.restore();
        if (M.phase === 'play' && M.mode === 'cpu') maybeAI();
      }

      function drawSetup(t) {
        const me = M.me, en = me ^ 1;
        for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) {
          const x = X0 + c * CELL, y = Y0 + r * CELL;
          drawPiece(en, -1, x, y, 1, M.mode === 'cpu' || M.ready[en] ? .9 : .28);
        }
        ctx.fillStyle = 'rgba(255,230,120,.18)'; ctx.fillRect(X0, Y0 + 6 * CELL, 10 * CELL, 4 * CELL);
        ctx.strokeStyle = 'rgba(255,214,70,.9)'; ctx.lineWidth = 3; ctx.setLineDash([10, 6]); ctx.strokeRect(X0 + 1.5, Y0 + 6 * CELL + 1.5, 10 * CELL - 3, 4 * CELL - 3); ctx.setLineDash([]);
        for (let k = 0; k < 40; k++) {
          const r = S.cells[k];
          const x = X0 + (k % 10) * CELL, y = Y0 + (6 + ((k / 10) | 0)) * CELL;
          if (r < 0) continue;
          if (S.drag && S.drag.from === k && S.drag.moved) continue;
          drawPiece(me, r, x, y, 1, 1);
          if (S.hand && S.hand.from === k) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4); }
        }
        if (S.hover >= 0 && (S.drag && S.drag.moved || S.hand)) {
          const x = X0 + (S.hover % 10) * CELL, y = Y0 + (6 + ((S.hover / 10) | 0)) * CELL;
          ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x, y, CELL, CELL);
        }
        if (!S.drag) {
          const x = X0 + (S.cursor % 10) * CELL, y = Y0 + ((S.cursor / 10) | 0) * CELL;
          ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4); ctx.setLineDash([]);
        }
        if (S.drag && S.drag.moved) drawPiece(me, S.drag.r, S.drag.x - CELL / 2, S.drag.y - CELL / 2 - 8, 1.15, .95);
      }
      api.on(canvas, 'click', () => { if (D.cur && D.cur.kind === 'b') D.cur.skip = true; });

      function leaveOnline(silent) {
        HS.clear();
        if (killNet) { killNet(); killNet = null; }
        M.hooked = false;
        try { api.net.close(); } catch (e) {}
        M.mode = 'cpu'; M.role = 'local'; M.me = 0; netEl.hidden = true;
        opt.mode = 'cpu'; save();
      }
      function toLobby() {
        M.tok++;
        if (M.role === 'host') { startOnline(true); } else startOnline(true);
      }
      function rematch() {
        if (M.rematch[M.me]) return;
        M.rematch[M.me] = true;
        if (M.role === 'guest') api.net.send({ t: 'rm' }); else { api.net.send({ t: 'rm' }); checkRematch(); }
        showPane(`<div class="bx-box"><h3>Rematch requested</h3><p>Waiting for ${esc(M.names[M.me ^ 1])}…</p><button class="bx-btn alt" data-a="lobby">Back to lobby</button></div>`, a => { if (a === 'lobby') toLobby(); });
      }
      function checkRematch() {
        if (M.role !== 'host' || !(M.rematch[0] && M.rematch[1])) return;
        beginSetup();
        api.net.send({ t: 'again' });
        M.hostSetup = null; M.guestSetup = null;
      }

      const HS = mkHs(api, 'stratego');
      function saveHost() {
        if (M.mode !== 'online' || M.role !== 'host') return;
        if (M.phase === 'play' && M.g && !M.g.over) HS.save({ g: M.g });
        else if (M.phase === 'over') HS.clear();
      }
      function offerResume(sv, pl) {
        showPane(hsPane('Online', `Saved game: move ${sv.g.moves}.`), a => {
          if (a === 'new') { HS.clear(); hidePane(); return; }
          M.g = sv.g; M.me = 0; M.V = stView(M.g, 0); D.cells = fromView(M.V); D.q.length = 0; D.cur = null; D.final = null;
          M.phase = 'play'; M.log = []; M.rematch = [false, false]; M.hostSetup = null; M.guestSetup = null; M.pending = false;
          hidePane(); logAdd('Game resumed.'); renderSide();
          api.timeout(() => { if (M.mode === 'online' && M.role === 'host' && M.g && pl[1]) api.net.sendTo(pl[1].id, { t: 'snap', phase: 'play', v: stView(M.g, 1), names: M.names, rm: M.rematch }); }, 500);
        });
      }

      function hookNet() {
        if (M.hooked) return;
        M.hooked = true;
        killNet = mkNetHooks(api, {
          data: onData,
          leave: p => {
            if (M.mode !== 'online' || M.role !== 'host' || M.phase === 'menu') return;
            M.left = true;
            if (M.phase === 'play' && M.g && !M.g.over) {
              M.g.over = true; M.g.winner = 0; M.g.reason = 'left';
              pushEvents([], stView(M.g, 0));
            } else if (M.phase === 'setup' || M.phase === 'over') {
              showPane(`<div class="bx-box"><p class="bx-kick">Online</p><h3>Opponent left</h3><p>${esc(M.names[1])} left the game.</p><button class="bx-btn" data-a="cpu">Play vs computer</button><button class="bx-btn alt" data-a="lobby">Back to lobby</button></div>`, a => { if (a === 'cpu') { leaveOnline(); M.mode = 'cpu'; beginSetup(); } else toLobby(); });
            }
          },
          rejoin: p => {
            if (M.mode !== 'online' || M.role !== 'host' || !p) return;
            api.net.sendTo(p.id, { t: 'snap', phase: M.phase, v: M.g ? stView(M.g, 1) : null, s: M.guestSetup || null, hostReady: !!M.hostSetup, names: M.names, rm: M.rematch });
          },
          lobby: () => { if (M.mode === 'online' && M.role === 'guest') startOnline(true); },
          close: reason => {
            if (M.mode !== 'online' || M.role !== 'guest') return;
            M.tok++;
            sfx.lose();
            const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
            showPane(`<div class="bx-box"><p class="bx-kick">Online</p><h3>${h}</h3><p>The game cannot continue.</p><button class="bx-btn" data-a="room">Online lobby</button><button class="bx-btn alt" data-a="cpu">Play vs computer</button></div>`, a => { if (a === 'room') startOnline(true); else { leaveOnline(); M.mode = 'cpu'; beginSetup(); } });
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

      async function startOnline(again) {
        M.tok++; const tok = M.tok;
        hookNet();
        M.mode = 'online'; M.role = null; opt.mode = 'online'; save();
        clearBoardState(); M.phase = 'menu'; M.V = null; M.g = null; renderSide();
        hidePane();
        const r = await api.net.room({ title: 'Stratego', sizes: [2], defaultSize: 2, min: 2, max: 2 });
        if (!api.alive || tok !== M.tok) return;
        if (!r) { leaveOnline(); return showMenu(); }
        M.role = r.role;
        const pl = r.players || [];
        M.names = [pl[0] ? pl[0].name : 'Host', pl[1] ? pl[1].name : 'Guest'];
        M.me = r.role === 'host' ? 0 : 1;
        M.hostSetup = null; M.guestSetup = null;
        beginSetup();
        M.mode = 'online'; M.role = r.role; M.me = r.role === 'host' ? 0 : 1; M.names = [pl[0] ? pl[0].name : 'Host', pl[1] ? pl[1].name : 'Guest'];
        renderSide();
        if (r.role === 'host' && pl.length > 1) { const sv = HS.load(); if (sv && sv.g && sv.g.cells) offerResume(sv, pl); }
      }

      function validMove(m) { return Array.isArray(m) && m.length === 2 && m.every(x => Number.isInteger(x) && x >= 0 && x < 100); }
      function onData(d, from) {
        if (!d || !d.t || !api.alive || M.mode !== 'online') return;
        if (M.role === 'host') {
          if (d.t === 'setup') {
            if (M.phase !== 'setup' || M.guestSetup || !stSetupOk(d.s)) return;
            M.guestSetup = d.s.slice(); M.ready[1] = true;
            renderSide();
            if (M.hostSetup) tryStartOnline(); else api.net.sendTo(from, { t: 'opp' });
          } else if (d.t === 'mv') {
            if (M.phase !== 'play' || !M.g || !validMove(d.m)) return;
            if (busy()) { api.net.sendTo(from, { t: 'ev', evs: [], v: stView(M.g, 1), sync: 1 }); return; }
            if (!doMove(1, d.m)) api.net.sendTo(from, { t: 'ev', evs: [], v: stView(M.g, 1), sync: 1 });
          } else if (d.t === 'resign') {
            if (M.phase !== 'play' || !M.g || M.g.over) return;
            M.g.over = true; M.g.winner = 0; M.g.reason = 'resign';
            const v = stView(M.g, 1);
            pushEvents([], stView(M.g, 0)); api.net.send({ t: 'ev', evs: [], v });
          } else if (d.t === 'rm') { M.rematch[1] = true; if (M.phase === 'over') { api.toast(M.names[1] + ' wants a rematch'); } checkRematch(); }
        } else {
          if (d.t === 'opp') { M.ready[0] = true; renderSide(); }
          else if (d.t === 'go') {
            M.phase = 'play'; M.log = []; logAdd('Battle begins. Red moves first.');
            M.V = d.v; D.cells = fromView(d.v); D.final = null; D.q.length = 0; D.cur = null;
            D.banner = { t0: now(), text: 'BATTLE', win: true, small: true };
            hidePane(); sfx.fanfare(); renderSide();
          } else if (d.t === 'ev') {
            if (M.phase !== 'play' && !(M.phase === 'over' && false)) { }
            M.pending = false;
            if (d.sync || (!d.evs.length && !d.v.over)) { D.q.length = 0; D.cur = null; D.cells = fromView(d.v); M.V = d.v; renderSide(); return; }
            pushEvents(d.evs, d.v);
          } else if (d.t === 'again') { beginSetup(); M.mode = 'online'; M.role = 'guest'; M.me = 1; renderSide(); }
          else if (d.t === 'rm') { M.rematch[0] = true; if (M.phase === 'over') api.toast(M.names[0] + ' wants a rematch'); }
          else if (d.t === 'snap') {
            M.names = d.names || M.names; M.rematch = d.rm || M.rematch;
            if (d.phase === 'play' || d.phase === 'over') {
              M.phase = d.phase === 'over' ? 'over' : 'play'; M.V = d.v; D.cells = fromView(d.v); D.q.length = 0; D.cur = null; D.final = null;
              hidePane(); renderSide();
              if (d.v.over) { M.phase = 'play'; endGame(d.v); }
            } else if (d.phase === 'setup') {
              M.phase = 'setup'; if (d.s) { setSetup(d.s); M.ready[1] = true; } M.ready[0] = !!d.hostReady; hidePane(); renderSide();
            }
          }
        }
      }

      api.interval(saveHost, 1000);
      window.addEventListener('pagehide', saveHost);
      api.loop((dt, t) => frame(t, dt));
      renderSide();
      if (api.net.invite) startOnline(); else showMenu();
      root._st = { M, S, D, opt, myMoves, busy };
      return { destroy() { window.removeEventListener('pagehide', saveHost); M.tok++; if (killNet) killNet(); window.removeEventListener('pointermove', dragMove); } };
    }
  });

  (() => {
    const tile = (x, y, w, h, c, d, ch) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${c}"/><rect x="${x}" y="${y + h - 5}" width="${w}" height="5" rx="3" fill="${d}"/><text x="${x + w / 2}" y="${y + h / 2 + 7}" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="${h * .5}" fill="#fff">${ch}</text>`;
    let t = '';
    const R = ['10', '9', '8', '7', '6', '5', '4', '3'], B = ['2', '3', 'S', 'B', '5', '4', '1', 'F'];
    for (let i = 0; i < 8; i++) {
      t += tile(32 + i * 42, 38, 36, 40, '#b8352f', '#7d1f1b', R[i]);
      t += tile(32 + i * 42, 222, 36, 40, '#2a5db5', '#183a78', B[i]);
    }
    Ameplay.covers['stratego'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="stc-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5a2b"/><stop offset="1" stop-color="#5a3a18"/></linearGradient><linearGradient id="stc-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb85a"/><stop offset="1" stop-color="#4f8a3a"/></linearGradient><linearGradient id="stc-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc2ef"/><stop offset="1" stop-color="#2a86c6"/></linearGradient></defs><rect width="400" height="300" fill="url(#stc-w)"/><rect x="18" y="18" width="364" height="264" rx="10" fill="url(#stc-g)"/><g fill="#3d7330" opacity=".35"><path d="M18 90h364v1M18 142h364v1M18 194h364v1" stroke="#2f5a25" stroke-width="1"/></g><rect x="92" y="102" width="82" height="96" rx="12" fill="url(#stc-l)" stroke="#e8d8a6" stroke-width="4"/><rect x="226" y="102" width="82" height="96" rx="12" fill="url(#stc-l)" stroke="#e8d8a6" stroke-width="4"/><path d="M100 128q10-8 20 0t20 0t20 0M100 150q10-8 20 0t20 0t20 0M100 172q10-8 20 0t20 0t20 0M234 128q10-8 20 0t20 0t20 0M234 150q10-8 20 0t20 0t20 0M234 172q10-8 20 0t20 0t20 0" fill="none" stroke="#fff" stroke-width="2.5" opacity=".6" stroke-linecap="round"/>${t}<g transform="translate(200 150)"><circle r="30" fill="#ffd23f" stroke="#7a4b00" stroke-width="4"/><path d="M-12 12L-12 -14L0 -4L12 -14L12 12Z" fill="#7a4b00"/></g></svg>`;
  })();

})();
