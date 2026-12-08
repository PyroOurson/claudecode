(() => {
  'use strict';
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const easeOut = t => 1 - (1 - t) ** 3;
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const now = () => performance.now();
  const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[ch]));
  const winsFmt = v => v + (v === 1 ? ' win' : ' wins');
  const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  function audioKit(api) {
    let ac = null, nz = null, master = null;
    const ctx = () => {
      if (api.muted) return null;
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          nz = ac.createBuffer(1, ac.sampleRate * .3 | 0, ac.sampleRate);
          const q = nz.getChannelData(0);
          for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 5);
          master = ac.createGain(); master.gain.value = .9; master.connect(ac.destination);
        }
        if (ac.state === 'suspended') ac.resume().catch(() => {});
        return ac;
      } catch (e) { return null; }
    };
    const burst = (a, t, f, q, v, type) => {
      const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nz; s.playbackRate.value = .8 + Math.random() * .4;
      bp.type = type || 'bandpass'; bp.frequency.value = f; bp.Q.value = q; g.gain.value = v;
      s.connect(bp).connect(g).connect(master); s.start(t);
    };
    const tone = (a, t, f, f2, d, v, type) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(master); o.start(t); o.stop(t + d + .03);
    };
    return {
      prime: () => { ctx(); },
      stone(kind, vol) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .004, v = vol || 1, p = kind === 2 ? 1.12 : 1;
        burst(a, t, 2300 * p, 1.2, .7 * v, 'bandpass');
        burst(a, t, 900 * p, .9, .35 * v, 'bandpass');
        tone(a, t, 520 * p, 300 * p, .09, .16 * v, 'triangle');
        tone(a, t + .004, 1500 * p, 900 * p, .035, .05 * v, 'sine');
      },
      capture(n) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .03, k = Math.min(6, 1 + n);
        for (let i = 0; i < k; i++) {
          burst(a, t + i * .045 + Math.random() * .015, 1500 + Math.random() * 900, 1.1, .32, 'bandpass');
          tone(a, t + i * .045, 420 + Math.random() * 120, 260, .06, .06, 'triangle');
        }
      },
      pass() {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .01;
        tone(a, t, 660, 0, .35, .06, 'sine'); tone(a, t + .09, 495, 0, .4, .05, 'sine');
      },
      pencil(len) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .004, n = Math.max(2, Math.min(5, len || 3));
        for (let i = 0; i < n; i++) burst(a, t + i * .028, 5200 + Math.random() * 1800, 2.4, .5, 'highpass');
        burst(a, t, 1100, .8, .18, 'bandpass');
      },
      ping(i, v) {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .004, f = 440 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16][i % 8] / 12);
        tone(a, t, f, 0, .5, .09 * (v || 1), 'sine'); tone(a, t, f * 2.01, 0, .25, .03 * (v || 1), 'sine');
      },
      win() {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .02;
        [0, 4, 7, 12].forEach((s, i) => tone(a, t + i * .1, 392 * Math.pow(2, s / 12), 0, .45, .08, 'sine'));
      },
      lose() {
        const a = ctx(); if (!a) return;
        const t = a.currentTime + .02;
        [0, -3, -7].forEach((s, i) => tone(a, t + i * .14, 330 * Math.pow(2, s / 12), 0, .45, .07, 'triangle'));
      },
      bad() {
        const a = ctx(); if (!a) return;
        tone(a, a.currentTime + .005, 180, 110, .16, .08, 'triangle');
      }
    };
  }

  const kitCss = (p, th) => `
${p}{--bg:${th.bg};--pn:${th.pn};--pn2:${th.pn2};--ink:${th.ink};--mut:${th.mut};--acc:${th.acc};--acc2:${th.acc2};--ln:${th.ln};--good:#4fbf7a;--bad:#e5645a;gap:12px;padding:12px;border-radius:16px;background:var(--bg);color:var(--ink);font-family:var(--sans)}
${p} .main{display:flex;gap:16px;justify-content:center;align-items:stretch;width:100%}
${p} .main>canvas{flex:none;align-self:flex-start;width:min(620px,calc(100% - 244px),calc(100dvh - 190px));min-width:240px;border-radius:12px;background:${th.cv};box-shadow:0 22px 44px -24px rgba(0,0,0,.7),0 4px 10px -4px rgba(0,0,0,.4);cursor:pointer;touch-action:none}
${p} .side{flex:1;max-width:228px;min-width:0;display:flex;flex-direction:column;gap:9px;contain:size;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--pn2) transparent;padding-right:2px}
${p} .seg{display:flex;flex-wrap:wrap;padding:3px;gap:2px;border-radius:12px;background:var(--pn)}
${p} .seg button{flex:1 1 auto;min-width:0;border:0;background:none;padding:8px 6px;border-radius:9px;font:800 12.5px/1 var(--sans);color:var(--mut);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,box-shadow .2s}
${p} .seg button:hover{color:var(--ink)}
${p} .seg button.on{background:var(--acc);color:${th.accInk};box-shadow:0 2px 0 var(--acc2)}
${p} .seg button:disabled{opacity:.4;cursor:default}
${p} .fld{display:flex;flex-direction:column;gap:4px}
${p} .fld>label{font-size:10.5px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);padding-left:4px}
${p} details.setup{border-radius:12px;background:var(--pn);padding:0 8px 8px}
${p} details.setup>summary{cursor:pointer;list-style:none;padding:10px 4px 8px;font-size:12px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--mut);display:flex;justify-content:space-between;align-items:center}
${p} details.setup>summary::-webkit-details-marker{display:none}
${p} details.setup>summary::after{content:"";width:8px;height:8px;border-right:2px solid var(--mut);border-bottom:2px solid var(--mut);transform:rotate(45deg);margin:-4px 4px 0 0;transition:transform .2s}
${p} details.setup[open]>summary::after{transform:rotate(-135deg);margin-top:3px}
${p} details.setup .seg{background:var(--pn2)}
${p} details.setup .body{display:flex;flex-direction:column;gap:9px}
${p} .pcs{display:flex;flex-direction:column;gap:7px}
${p} .pc{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:12px;background:var(--pn);border:2px solid transparent;transition:border-color .25s,background .25s}
${p} .pc.on{background:var(--pn2);border-color:var(--acc)}
${p} .pc.out{opacity:.5}
${p} .chip{width:26px;height:26px;border-radius:50%;flex:none;box-shadow:inset 0 -3px 0 rgba(0,0,0,.22),0 2px 5px rgba(0,0,0,.4)}
${p} .pc div{min-width:0;flex:1}
${p} .pc b{display:block;font-weight:900;font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${p} .pc small{display:block;min-height:16px;font-size:12px;font-weight:800;color:var(--mut);line-height:1.35}
${p} .pc em{font-style:normal;font:800 18px/1 var(--mono);color:var(--ink)}
${p} .dots{display:none;gap:3px}
${p} .pc.think .dots{display:flex}
${p} .dots i{width:6px;height:6px;border-radius:50%;background:var(--acc);animation:${p.slice(1)}-dot 1s infinite ease-in-out}
${p} .dots i:nth-child(2){animation-delay:.15s}
${p} .dots i:nth-child(3){animation-delay:.3s}
@keyframes ${p.slice(1)}-dot{0%,80%,100%{transform:scale(.5);opacity:.35}40%{transform:none;opacity:1}}
${p} .st{min-height:20px;text-align:center;font-weight:900;font-size:13.5px;line-height:1.35;color:var(--ink)}
${p} .st.win{color:var(--good)}
${p} .st.loss{color:var(--bad)}
${p} .st.warn{color:#ffb347}
${p} .st.turn{align-self:center;padding:4px 14px;border-radius:999px;background:var(--acc);color:${th.accInk};box-shadow:0 3px 0 var(--acc2)}
${p} .sub{min-height:16px;text-align:center;font-size:12px;font-weight:700;color:var(--mut)}
${p} .btns{display:flex;flex-wrap:wrap;gap:6px}
${p} .btns .g-btn{flex:1 1 40%;min-width:0;padding:0 8px;height:36px;font-size:13px;background:var(--acc);color:${th.accInk};border:0;box-shadow:0 3px 0 var(--acc2)}
${p} .btns .g-btn:hover{transform:translateY(-1px);background:var(--acc)}
${p} .btns .g-btn.ghost{background:var(--pn2);color:var(--ink);box-shadow:0 3px 0 rgba(0,0,0,.35)}
${p} .btns .g-btn:disabled{opacity:.4}
${p} .btns .g-btn[hidden]{display:none}
${p} .cn{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:800;color:var(--mut)}
${p} .cn i{width:8px;height:8px;border-radius:50%;background:var(--bad)}
${p} .cn.on i{background:var(--good);box-shadow:0 0 0 3px rgba(79,191,122,.22)}
${p} [hidden]{display:none!important}
@media (max-width:760px){
  ${p} .main{flex-direction:column;align-items:center;gap:12px}
  ${p} .main>canvas{width:min(100%,620px);min-width:0}
  ${p} .side{max-width:none;width:100%;contain:none;overflow:visible;padding-right:0}
  ${p} .pcs{flex-direction:row}
  ${p} .pcs .pc{flex:1;min-width:0}
  ${p}{padding:8px}
}
@media (pointer:coarse){${p} .seg button{min-height:40px}${p} .btns .g-btn{height:42px}}`;
  function dotsEngine() {
    const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    let rnd = Math.random;

    function Geo(w, h) {
      const nH = (h + 1) * w, nV = h * (w + 1), E = nH + nV, nB = w * h;
      const bE = [], eB = [], eInfo = [];
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) bE.push([r * w + c, (r + 1) * w + c, nH + r * (w + 1) + c, nH + r * (w + 1) + c + 1]);
      for (let r = 0; r <= h; r++) for (let c = 0; c < w; c++) { eB.push([r > 0 ? (r - 1) * w + c : -1, r < h ? r * w + c : -1]); eInfo.push({ h: true, r, c }); }
      for (let r = 0; r < h; r++) for (let c = 0; c <= w; c++) { eB.push([c > 0 ? r * w + c - 1 : -1, c < w ? r * w + c : -1]); eInfo.push({ h: false, r, c }); }
      return { w, h, nH, nV, E, nB, bE, eB, eInfo };
    }
    const geoCache = {};
    const geoOf = (w, h) => geoCache[w + 'x' + h] || (geoCache[w + 'x' + h] = Geo(w, h));

    function Game(cfg) {
      const w = cfg.w, h = cfg.h, np = cfg.np, G = geoOf(w, h), first = cfg.first || 1;
      const edges = new Uint8Array(G.E), own = new Uint8Array(G.nB), cnt = new Uint8Array(G.nB), scores = new Array(np + 1).fill(0);
      let moves = [], turn = first, res = null, drawn = 0, order = new Int16Array(G.E).fill(-1);
      const reset = () => { edges.fill(0); own.fill(0); cnt.fill(0); scores.fill(0); moves = []; turn = first; res = null; drawn = 0; order.fill(-1); };
      const legal = e => !res && e >= 0 && e < G.E && edges[e] === 0;
      const finish = () => {
        let best = -1;
        for (let i = 1; i <= np; i++) if (scores[i] > best) best = scores[i];
        const tops = [];
        for (let i = 1; i <= np; i++) if (scores[i] === best) tops.push(i);
        res = { winner: tops.length === 1 ? tops[0] : 0, tops, scores: scores.slice(), by: 'boxes' };
      };
      const play = (e, seat) => {
        if (!legal(e) || (seat && seat !== turn)) return null;
        const p = turn, got = [];
        edges[e] = p; order[e] = moves.length; drawn++;
        const bs = G.eB[e];
        for (let i = 0; i < 2; i++) {
          const b = bs[i];
          if (b < 0) continue;
          cnt[b]++;
          if (cnt[b] === 4) { own[b] = p; scores[p]++; got.push(b); }
        }
        const again = got.length > 0;
        moves.push({ e, p, got });
        let over = false;
        let sum = 0;
        for (let i = 1; i <= np; i++) sum += scores[i];
        if (sum === G.nB) { finish(); over = true; }
        else if (!again) turn = turn % np + 1;
        return { e, p, got, again, over, turn };
      };
      const rebuild = list => { reset(); for (const m of list) if (!play(m)) break; };
      const undoTo = n => { const l = moves.slice(0, Math.max(0, n)).map(m => m.e); rebuild(l); };
      return {
        cfg, G, edges, own, cnt, scores, play, legal, rebuild, undoTo, reset,
        get moves() { return moves; }, get turn() { return turn; }, get res() { return res; }, get drawn() { return drawn; }, get order() { return order; },
        get phase() { return res ? 'over' : 'play'; },
        save: () => ({ mv: moves.map(m => m.e), res: res ? JSON.parse(JSON.stringify(res)) : null }),
        load(s) { rebuild(s.mv); }
      };
    }

    const sideOK = (cnt, G, e) => { const b = G.eB[e]; return (b[0] < 0 || cnt[b[0]] < 2) && (b[1] < 0 || cnt[b[1]] < 2); };

    const analyze = (G, cnt, edges) => {
      const seen = new Uint8Array(G.nB), chains = [], loops = [];
      const nbrs = b => {
        const out = [];
        for (const e of G.bE[b]) if (edges[e] === 0) { const o = G.eB[e][0] === b ? G.eB[e][1] : G.eB[e][0]; out.push([o, e]); }
        return out;
      };
      let cap = 0;
      for (let b = 0; b < G.nB; b++) if (cnt[b] === 3) cap++;
      for (let b = 0; b < G.nB; b++) {
        if (seen[b] || cnt[b] !== 2) continue;
        const comp = [], st = [b];
        seen[b] = 1;
        let touch = 0;
        while (st.length) {
          const x = st.pop();
          comp.push(x);
          for (const [o] of nbrs(x)) {
            if (o < 0 || cnt[o] !== 2) { touch++; continue; }
            if (!seen[o]) { seen[o] = 1; st.push(o); }
          }
        }
        if (touch === 0) loops.push(comp.length); else chains.push(comp.length);
      }
      return { chains, loops, cap };
    };

    const memo = new Map();
    const compVal = (chains, loops) => {
      const key = chains.slice().sort((a, b) => a - b).join(',') + '|' + loops.slice().sort((a, b) => a - b).join(',');
      if (memo.has(key)) return memo.get(key);
      let best = -1e9;
      if (!chains.length && !loops.length) { memo.set(key, 0); return 0; }
      const tried = new Set();
      for (let i = 0; i < chains.length; i++) {
        const c = chains[i];
        if (tried.has('c' + c)) continue;
        tried.add('c' + c);
        const rest = chains.slice(0, i).concat(chains.slice(i + 1)), v = compVal(rest, loops);
        const take = c + v, decline = c >= 3 ? c - 4 - v : -1e9;
        best = Math.max(best, -Math.max(take, decline));
      }
      for (let i = 0; i < loops.length; i++) {
        const c = loops[i];
        if (tried.has('l' + c)) continue;
        tried.add('l' + c);
        const rest = loops.slice(0, i).concat(loops.slice(i + 1)), v = compVal(chains, rest);
        const take = c + v, decline = c - 8 - v;
        best = Math.max(best, -Math.max(take, decline));
      }
      memo.set(key, best);
      return best;
    };

    function exactSolve(g, limit, deadline) {
      const G = g.G, U = [];
      for (let e = 0; e < G.E; e++) if (g.edges[e] === 0) U.push(e);
      if (U.length > limit) return null;
      const cnt = Uint8Array.from(g.cnt), n = U.length, tt = new Map();
      let nodes = 0, abort = false;
      const full = (1 << n) - 1;
      const rec = (mask, alpha, beta) => {
        if (mask === 0) return 0;
        if ((++nodes & 1023) === 0 && clock() > deadline) abort = true;
        if (abort) return 0;
        const ent = tt.get(mask);
        if (ent !== undefined) {
          if (ent.f === 0) return ent.v;
          if (ent.f === 1 && ent.v >= beta) return ent.v;
          if (ent.f === 2 && ent.v <= alpha) return ent.v;
        }
        const moves = [];
        for (let i = 0; i < n; i++) {
          if (!(mask & (1 << i))) continue;
          const e = U[i], b = G.eB[e];
          let gain = 0, risk = 0;
          for (let k = 0; k < 2; k++) { const x = b[k]; if (x < 0) continue; if (cnt[x] === 3) gain++; else if (cnt[x] === 2) risk++; }
          moves.push([gain > 0 ? 100 + gain : 50 - risk * 10 - (risk > 0 ? 0 : 0), i, gain]);
        }
        moves.sort((a, b) => b[0] - a[0]);
        let best = -1e9, flag = 2, a0 = alpha;
        for (const [, i, gain] of moves) {
          const e = U[i], b = G.eB[e];
          for (let k = 0; k < 2; k++) if (b[k] >= 0) cnt[b[k]]++;
          const nm = mask & ~(1 << i);
          const v = gain > 0 ? gain + rec(nm, alpha - gain, beta - gain) : -rec(nm, -beta, -alpha);
          for (let k = 0; k < 2; k++) if (b[k] >= 0) cnt[b[k]]--;
          if (abort) return 0;
          if (v > best) best = v;
          if (v > alpha) { alpha = v; flag = 0; }
          if (alpha >= beta) { flag = 1; break; }
        }
        if (tt.size < 1500000) tt.set(mask, { v: best, f: flag });
        return best;
      };
      const roots = [];
      for (let i = 0; i < n; i++) {
        const e = U[i], b = G.eB[e];
        let gain = 0;
        for (let k = 0; k < 2; k++) { const x = b[k]; if (x >= 0 && cnt[x] === 3) gain++; }
        roots.push({ i, e, gain });
      }
      let bestE = -1, bestV = -1e9;
      roots.sort((a, b) => b.gain - a.gain);
      for (const r of roots) {
        const b = G.eB[r.e];
        for (let k = 0; k < 2; k++) if (b[k] >= 0) cnt[b[k]]++;
        const nm = full & ~(1 << r.i);
        const v = r.gain > 0 ? r.gain + rec(nm, -1e9, 1e9) : -rec(nm, -1e9, 1e9);
        for (let k = 0; k < 2; k++) if (b[k] >= 0) cnt[b[k]]--;
        if (abort) return null;
        if (v > bestV + (rnd() < .5 ? 0 : 1e-6)) { bestV = v; bestE = r.e; }
      }
      return { e: bestE, v: bestV, nodes };
    }

    const gainOf = (g, e) => { const b = g.G.eB[e]; let k = 0; for (let i = 0; i < 2; i++) if (b[i] >= 0 && g.cnt[b[i]] === 3) k++; return k; };
    const risk = (g, e) => { const b = g.G.eB[e]; let k = 0; for (let i = 0; i < 2; i++) if (b[i] >= 0 && g.cnt[b[i]] === 2) k++; return k; };

    const compInfo = (g, e) => {
      const G = g.G, cnt = g.cnt, edges = g.edges, seen = new Set(), st = [];
      for (const b of G.eB[e]) if (b >= 0 && cnt[b] === 2) { st.push(b); seen.add(b); }
      let touch = 0;
      while (st.length) {
        const x = st.pop();
        for (const ee of G.bE[x]) {
          if (edges[ee] !== 0 || ee === e) continue;
          const o = G.eB[ee][0] === x ? G.eB[ee][1] : G.eB[ee][0];
          if (o < 0 || cnt[o] !== 2) { touch++; continue; }
          if (!seen.has(o)) { seen.add(o); st.push(o); }
        }
      }
      let t2 = 0;
      for (const b of G.eB[e]) if (b < 0 || cnt[b] !== 2) t2++;
      return { size: seen.size, loop: touch === 0 && t2 === 0 };
    };

    const lastPair = g => {
      const G = g.G;
      for (let x = 0; x < G.nB; x++) {
        if (g.cnt[x] !== 3) continue;
        let ex = -1;
        for (const e of G.bE[x]) if (g.edges[e] === 0) ex = e;
        const y = G.eB[ex][0] === x ? G.eB[ex][1] : G.eB[ex][0];
        if (y < 0 || g.cnt[y] !== 2) continue;
        let ey = -1;
        for (const e of G.bE[y]) if (g.edges[e] === 0 && e !== ex) ey = e;
        const z = G.eB[ey][0] === y ? G.eB[ey][1] : G.eB[ey][0];
        if (z >= 0 && g.cnt[z] >= 2) continue;
        return { x, y, ex, ey };
      }
      return null;
    };

    const hasSafe = g => {
      for (let e = 0; e < g.G.E; e++) if (g.edges[e] === 0 && sideOK(g.cnt, g.G, e)) return true;
      return false;
    };

    const think = (state, cfg) => {
      const g = Game(state.cfg);
      for (const e of state.moves) g.play(e);
      const G = g.G, lvl = cfg.level | 0, np = g.cfg.np, t0 = clock(), deadline = t0 + (cfg.ms || 500), left = G.E - g.drawn;
      const all = [];
      for (let e = 0; e < G.E; e++) if (g.edges[e] === 0) all.push(e);
      if (!all.length) return { e: -1 };
      const pick = a => a[(rnd() * a.length) | 0];
      const takers = all.filter(e => gainOf(g, e) > 0);
      const safe = all.filter(e => gainOf(g, e) === 0 && sideOK(g.cnt, G, e) && !(G.eB[e][0] >= 0 && g.cnt[G.eB[e][0]] === 3) && !(G.eB[e][1] >= 0 && g.cnt[G.eB[e][1]] === 3));
      if (lvl === 0) {
        if (takers.length && rnd() < .7) return { e: pick(takers) };
        if (safe.length && rnd() < .45) return { e: pick(safe) };
        return { e: pick(all) };
      }
      if (np === 2 && lvl >= 2) {
        const lim = lvl === 2 ? 13 : lvl === 3 ? 17 : 21;
        if (left <= lim) {
          const r = exactSolve(g, lim, deadline + (lvl === 4 ? 1500 : 0));
          if (r && r.e >= 0) return { e: r.e, how: 'exact', v: r.v };
        }
      }
      if (takers.length) {
        const pair = np === 2 && lvl >= 2 ? lastPair(g) : null;
        const full = takers.filter(e => gainOf(g, e) === 2);
        if (pair) {
          const others = takers.filter(e => e !== pair.ex);
          if (others.length) return { e: full.length ? full[0] : others[0] };
          const sim = Game(g.cfg);
          for (const m of g.moves) sim.play(m.e);
          sim.play(pair.ex); sim.play(pair.ey);
          const a = analyze(G, sim.cnt, sim.edges), v = compVal(a.chains, a.loops);
          if (!hasSafe(sim) && v < -2) return { e: pair.ey, how: 'decline' };
          return { e: pair.ex };
        }
        return { e: full.length ? full[0] : takers[0] };
      }
      if (safe.length) {
        if (lvl <= 1) return { e: pick(safe) };
        if (lvl >= 3 && np === 2 && safe.length <= (lvl === 3 ? 10 : 13)) {
          const best = safeSearch(g, safe, deadline);
          if (best >= 0) return { e: best, how: 'safe' };
        }
        const scored = safe.map(e => {
          const b = G.eB[e];
          let s = 0;
          for (let i = 0; i < 2; i++) if (b[i] >= 0) s += g.cnt[b[i]];
          return [s + rnd() * 1.5, e];
        }).sort((x, y) => x[0] - y[0]);
        return { e: scored[0][1], how: 'quiet' };
      }
      const a = analyze(G, g.cnt, g.edges);
      let bestE = -1, bestV = -1e9;
      for (const e of all) {
        const ci = compInfo(g, e), sz = ci.size, rk = risk(g, e);
        let score;
        if (lvl <= 1 || np > 2) score = -sz + rnd() * .5;
        else {
          const ch = a.chains.slice(), lp = a.loops.slice();
          const arr = ci.loop ? lp : ch, ix = arr.indexOf(sz);
          if (ix < 0) continue;
          arr.splice(ix, 1);
          const v = compVal(ch, lp);
          const canDecline = ci.loop || sz >= 3 || (sz === 2 && rk === 1);
          const take = sz + v, decline = canDecline ? (ci.loop ? sz - 8 - v : sz - 4 - v) : -1e9;
          score = -Math.max(take, decline) + (sz >= 3 && rk === 1 ? .2 : 0) + (sz === 2 && rk === 2 ? .2 : 0) + rnd() * .1;
        }
        if (score > bestV) { bestV = score; bestE = e; }
      }
      if (bestE < 0) bestE = pick(all);
      return { e: bestE, how: 'sac' };
    };

    function safeSearch(g, safe, deadline) {
      const G = g.G, cnt = Uint8Array.from(g.cnt), edges = Uint8Array.from(g.edges), tt = new Map();
      let nodes = 0, abort = false;
      const safeList = () => {
        const out = [];
        for (let e = 0; e < G.E; e++) if (edges[e] === 0 && sideOK(cnt, G, e) && !(G.eB[e][0] >= 0 && cnt[G.eB[e][0]] === 3) && !(G.eB[e][1] >= 0 && cnt[G.eB[e][1]] === 3)) out.push(e);
        return out;
      };
      const key = () => { let s = ''; for (let e = 0; e < G.E; e++) if (edges[e]) s += e + ','; return s; };
      const rec = () => {
        if ((++nodes & 255) === 0 && clock() > deadline) abort = true;
        if (abort) return 0;
        const k = key();
        if (tt.has(k)) return tt.get(k);
        const list = safeList();
        let v;
        if (!list.length) {
          const a = analyze(G, cnt, edges);
          v = compVal(a.chains, a.loops);
        } else {
          v = -1e9;
          for (const e of list) {
            const b = G.eB[e];
            edges[e] = 1; for (let i = 0; i < 2; i++) if (b[i] >= 0) cnt[b[i]]++;
            const r = -rec();
            edges[e] = 0; for (let i = 0; i < 2; i++) if (b[i] >= 0) cnt[b[i]]--;
            if (abort) return 0;
            if (r > v) v = r;
          }
        }
        tt.set(k, v);
        return v;
      };
      let best = -1, bv = -1e9;
      for (const e of safe) {
        const b = G.eB[e];
        edges[e] = 1; for (let i = 0; i < 2; i++) if (b[i] >= 0) cnt[b[i]]++;
        const r = -rec();
        edges[e] = 0; for (let i = 0; i < 2; i++) if (b[i] >= 0) cnt[b[i]]--;
        if (abort) return -1;
        if (r > bv + (rnd() < .5 ? 0 : 1e-6)) { bv = r; best = e; }
      }
      return best;
    }

    return { Game, think, geoOf, analyze, compVal, exactSolve, setRnd: f => { rnd = f; } };
  }
  const DB_PAL = [null,
    { n: 'Blue', c: '#2b59b0', d: '#1b3d80', w: 'rgba(43,89,176,.16)' },
    { n: 'Red', c: '#c23a2d', d: '#8f2519', w: 'rgba(194,58,45,.16)' },
    { n: 'Green', c: '#2b8749', d: '#1c5e32', w: 'rgba(43,135,73,.16)' },
    { n: 'Orange', c: '#d67f12', d: '#9a5a08', w: 'rgba(214,127,18,.18)' }];
  const DB_CHIP = [null, 'radial-gradient(circle at 35% 30%,#7aa2ea,#2b59b0 60%,#1b3d80)', 'radial-gradient(circle at 35% 30%,#f08a7e,#c23a2d 60%,#8f2519)', 'radial-gradient(circle at 35% 30%,#7fd29d,#2b8749 60%,#1c5e32)', 'radial-gradient(circle at 35% 30%,#f7c27a,#d67f12 60%,#9a5a08)'];
  const DB_THEME = { bg: '#26334a', pn: '#33425e', pn2: '#425477', ink: '#f2f5fb', mut: '#aab8d2', acc: '#f2c14e', acc2: '#b8892a', accInk: '#2b1f05', ln: '#4a5d82', cv: '#1b2437' };
  const DB_LEVELS = [{ name: 'Beginner', ms: 40 }, { name: 'Easy', ms: 80 }, { name: 'Medium', ms: 400 }, { name: 'Hard', ms: 1200 }, { name: 'Hardest', ms: 2500 }];
  const DB_HELP = 'Click or tap a line between two dots · complete a box to claim it and go again · arrows move the pencil, <kbd>R</kbd> turns it, <kbd>Enter</kbd> draws · <kbd>U</kbd> undo · <kbd>N</kbd> new game';
  const dotsCss = kitCss('.gm-dots-boxes', DB_THEME) + `
.gm-dots-boxes .pcs.q{display:grid;grid-template-columns:1fr 1fr}
.gm-dots-boxes .pc em{min-width:24px;text-align:right}
.gm-dots-boxes .pc.cur{border-color:var(--acc);background:var(--pn2)}
.gm-dots-boxes .pc .chip{width:22px;height:22px}
@media (max-width:760px){.gm-dots-boxes .pcs.q .pc{flex:none}.gm-dots-boxes .pcs:not(.q) .pc{flex:1}}`;

  function mountDots(root, api) {
    const E = dotsEngine(), au = audioKit(api);
    const saved = api.load() || {};
    const F = [
      { key: 'mode', def: 'ai', opts: () => [['ai', 'vs AI'], ['online', 'Online']] },
      { key: 'size', label: 'Grid', def: 4, opts: () => [[3, '3×3'], [4, '4×4'], [5, '5×5'], [6, '6×6']] },
      { key: 'players', label: 'Players', def: 2, opts: o => [[2, '2'], [3, '3'], [4, '4']], when: o => o.mode === 'ai' },
      { key: 'level', label: 'AI strength', def: 2, opts: () => DB_LEVELS.map((l, i) => [i, l.name]), when: o => o.mode === 'ai' },
      { key: 'first', label: 'Who starts', def: 'you', opts: () => [['you', 'You'], ['ai', 'AI'], ['random', 'Random']], when: o => o.mode === 'ai' }
    ];
    const opt = {};
    for (const f of F) { const l = f.opts(opt), v = l.find(x => String(x[0]) === String(saved[f.key])); opt[f.key] = v ? v[0] : f.def; }
    if (coarse()) root.classList.add('touch');
    const main = el('div', 'main');
    main.dataset.i18n = '';
    root.append(main);
    const SZ = 640, cv = api.canvas(SZ, SZ, main), cvs = cv.canvas;
    cvs.style.width = '';
    const side = el('div', 'side');
    main.append(side);
    side.innerHTML = '<div class="seg" data-k="mode" role="radiogroup"></div><div class="cn" hidden><i></i><span></span></div><div class="pcs"></div><div class="st" role="status"></div><div class="sub"></div><div class="btns"></div>'
      + '<details class="setup"><summary>Game setup</summary><div class="body"></div></details>';
    const q = s => side.querySelector(s);
    const modeSeg = q('.seg[data-k="mode"]'), cn = q('.cn'), pcs = q('.pcs'), stEl = q('.st'), subEl = q('.sub'), btnsEl = q('.btns'), setup = q('details.setup'), body = q('.body');
    if (innerWidth > 760 || root.clientWidth > 700) setup.open = true;
    for (const f of F.slice(1)) {
      const w = el('div', 'fld', `<label>${f.label}</label><div class="seg" data-k="${f.key}" role="radiogroup"></div>`);
      w.dataset.k = f.key;
      body.append(w);
    }
    const N = { role: null, live: false, round: 0, ids: [], re: {}, hooked: false, tok: 0, size: 2, bots: false, players: [] };
    let g = null, seats = [], me = 1, over = false, ai = null, ovUp = false, streak = 0, dirtyF = true, started = false, pending = false, sure = false, gen = 0, hover = -1, cursor = null, drag = null, lastAct = 0, chain = 0, chainP = 0, lastE = -1, lastT = 0;
    let ed = new Float64Array(200).fill(-1e9), bt = new Float64Array(64).fill(-1e9), wob = {}, paper = null, worker = null, wurl = null, pend = new Map(), seq = 0, seed = 1;
    const online = () => opt.mode === 'online';
    const guest = () => online() && N.role === 'guest';
    const hostRole = () => online() && N.role === 'host';
    const send = m => api.net.send(m);
    const kindAI = s => s && (s.k === 'ai' || s.k === 'bot');

    const getWorker = () => {
      if (worker !== null) return worker;
      try {
        const src = 'const E=(' + dotsEngine.toString() + ')();onmessage=e=>{const d=e.data;if(d.warm){postMessage({id:0});return}const r=E.think(d.state,d.cfg);postMessage({id:d.id,r});};';
        wurl = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        worker = new Worker(wurl);
        worker.onmessage = e => { const f = pend.get(e.data.id); pend.delete(e.data.id); if (f) f(e.data.r); };
        worker.onerror = () => { const w = worker; worker = false; try { w.terminate(); } catch (er) {} const list = [...pend.values()]; pend.clear(); list.forEach(f => f(undefined)); };
      } catch (e) { worker = false; }
      return worker;
    };

    const paintSegs = () => {
      for (const f of F) {
        const seg = f.key === 'mode' ? modeSeg : side.querySelector(`.seg[data-k="${f.key}"]`);
        const list = f.opts(opt);
        if (!list.some(o => String(o[0]) === String(opt[f.key]))) opt[f.key] = list[0][0];
        const sig = list.map(o => o[0] + ':' + o[1]).join('|');
        if (seg.dataset.sig !== sig) { seg.dataset.sig = sig; seg.innerHTML = list.map(([v, t]) => `<button type="button" role="radio" data-v="${v}">${t}</button>`).join(''); }
        seg.querySelectorAll('button').forEach(b => { const on = String(opt[f.key]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
        if (f.key !== 'mode') {
          const w = body.querySelector(`.fld[data-k="${f.key}"]`);
          w.hidden = !!(f.when && !f.when(opt)) || (guest());
        }
      }
    };
    const conn = () => {
      const on = !!N.role && api.net.connected;
      cn.classList.toggle('on', on);
      const hn = seats.filter(s => s && s.k === 'human' && s.id).length;
      cn.lastChild.textContent = on ? (N.role === 'host' ? 'Online · ' + hn + ' players' : 'Connected' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '')) : N.role ? 'Reconnecting…' : 'Not connected';
    };
    const seatName = s => seats[s] ? seats[s].n : DB_PAL[s].n;
    const paintCards = () => {
      if (!g) { pcs.innerHTML = ''; return; }
      const np = g.cfg.np;
      pcs.classList.toggle('q', np > 2);
      if (pcs.children.length !== np) pcs.innerHTML = Array.from({ length: np }, () => '<div class="pc"><i class="chip"></i><div><b></b><small></small></div><em></em></div>').join('');
      for (let s = 1; s <= np; s++) {
        const c = pcs.children[s - 1], st = seats[s] || {};
        c.querySelector('.chip').style.background = DB_CHIP[s];
        c.querySelector('b').textContent = s === me ? (online() ? st.n + ' (you)' : 'You') : st.n;
        const sub = st.k === 'ai' ? DB_LEVELS[+opt.level].name + ' AI' : st.k === 'bot' ? 'Bot' : DB_PAL[s].n;
        c.querySelector('small').textContent = sub;
        c.querySelector('em').textContent = g.scores[s];
        c.classList.toggle('cur', !over && g.turn === s);
        c.classList.toggle('on', !over && g.turn === s);
      }
    };
    const paintButtons = () => {
      let list;
      if (over) list = online() ? [['rematch', N.re[api.net.id] ? 'Waiting…' : 'Rematch', { dis: !!N.re[api.net.id] || !N.live }], N.role === 'host' ? ['lobby', 'Lobby', {}] : ['leave', 'Leave', { ghost: 1 }]] : [['new', 'New game', {}]];
      else if (online()) list = N.live ? [['leave', 'Leave', { ghost: 1 }]] : [['leave', 'Leave', { ghost: 1 }]];
      else list = [['undo', 'Undo', { dis: !canUndo() }], ['new', 'New game', { ghost: 1 }]];
      btnsEl.innerHTML = list.map(([id, t, o]) => `<button type="button" class="g-btn sm${o && o.ghost ? ' ghost' : ''}" data-b="${id}"${o && o.dis ? ' disabled' : ''}>${t}</button>`).join('');
    };
    const paintSub = () => {
      let t = '';
      if (guest()) t = 'The host picks the game settings';
      else if (pending) t = 'Setup changes apply to the next game';
      subEl.textContent = t;
    };
    const setStatus = () => {
      if (!g || over) return;
      if (online() && !N.live) { stEl.textContent = N.role ? 'Waiting for the host…' : 'Opening the lobby…'; stEl.className = 'st'; return; }
      const t = g.turn, mine = t === me, again = g.moves.length && g.moves[g.moves.length - 1].got.length && g.moves[g.moves.length - 1].p === t;
      let txt, cls = '';
      if (mine) { txt = again ? 'Box! Go again' : 'Your turn'; cls = 'turn'; }
      else if (kindAI(seats[t])) txt = (seats[t].k === 'bot' ? seats[t].n : seatName(t)) + (ai ? ' is thinking…' : ' plays…');
      else txt = seatName(t) + "'s turn";
      stEl.textContent = txt; stEl.className = 'st' + (cls ? ' ' + cls : '');
    };
    const paint = () => {
      paintSegs(); paintSub();
      cn.hidden = !online();
      if (online()) conn();
      paintCards(); paintButtons(); setStatus();
    };

    const canUndo = () => {
      if (!g || online() || over) return false;
      let n = g.moves.length;
      while (n > 0 && g.moves[n - 1].p !== me) n--;
      return n > 0;
    };
    const doUndo = () => {
      if (!canUndo()) return;
      let n = g.moves.length;
      while (n > 0 && g.moves[n - 1].p !== me) n--;
      while (n > 0 && g.moves[n - 1].p === me) n--;
      cancelAI(); gen++;
      g.undoTo(n);
      ed.fill(-1e9); bt.fill(-1e9);
      lastE = -1; chain = 0;
      afterAct();
    };

    function fxMove(r, delay) {
      const t = now() + (delay || 0);
      ed[r.e] = t; lastE = r.e; lastT = t;
      chain = chainP === r.p && chain > 0 ? chain : 0;
      api.timeout(() => au.pencil(3), delay || 0);
      for (let i = 0; i < r.got.length; i++) {
        bt[r.got[i]] = t + 200 + i * 130;
        const k = chain + i;
        api.timeout(() => au.ping(Math.min(7, k), .9), (delay || 0) + 200 + i * 130);
      }
      if (r.got.length) { chain += r.got.length; chainP = r.p; } else { chain = 0; chainP = 0; }
    }
    function afterAct() {
      if (!g) return;
      paint(); dirtyF = true;
      if (g.res && !over) { end(); return; }
      lastAct = now();
      maybeAI();
    }
    function cancelAI() { if (ai) { try { ai.cancel(); } catch (e) {} } ai = null; }
    function randomLegal() { const l = []; for (let e = 0; e < g.G.E; e++) if (g.edges[e] === 0) l.push(e); return l[(Math.random() * l.length) | 0]; }
    function maybeAI() {
      if (!g || over || ai || ovUp || guest()) return;
      if (online() && !N.live) return;
      const s = seats[g.turn];
      if (!kindAI(s)) return;
      const tok = ++seq, myGen = gen, seat = g.turn, lvl = +opt.level, t0 = now();
      const state = { cfg: g.cfg, moves: g.moves.map(m => m.e) };
      const cfg = { level: s.k === 'bot' ? 3 : lvl, ms: DB_LEVELS[s.k === 'bot' ? 3 : lvl].ms };
      let dead = false;
      const done = r => {
        if (dead || myGen !== gen) return;
        let e = r && typeof r.e === 'number' ? r.e : -1;
        if (!g.legal(e)) e = randomLegal();
        const gap = Math.max(0, 460 - (now() - lastAct), 520 - (now() - t0));
        api.timeout(() => {
          if (dead || myGen !== gen || over) return;
          ai = null;
          perform(seat, { e });
        }, gap);
      };
      ai = { cancel() { dead = true; pend.delete(tok); }, tok };
      const w = getWorker();
      if (w) { pend.set(tok, done); w.postMessage({ id: tok, state, cfg }); }
      else api.timeout(() => { if (!dead) done(E.think(state, { level: cfg.level, ms: Math.min(cfg.ms, 300) })); }, 60);
      paintCards(); setStatus(); paintSub();
    }
    function perform(seat, a) {
      if (over || !g || !a) return false;
      if (guest()) { if (!N.live) return false; send({ t: 'act', a: { e: a.e } }); return true; }
      if (online() && !N.live) return false;
      if (typeof a.e !== 'number') return false;
      const r = g.play(a.e, seat);
      if (!r) return false;
      started = true;
      fxMove(r);
      if (hostRole()) send(snapMsg());
      afterAct();
      return true;
    }
    function end() {
      if (over) return;
      over = true; gen++; cancelAI(); drag = null; sure = false;
      const r = g.res, np = g.cfg.np, md = online() ? 'online' : 'ai';
      const mine = r.winner === me, draw = r.winner === 0;
      let best = false;
      if (md === 'ai') { if (mine) { streak++; best = api.submit(streak); } else if (!draw) streak = 0; api.score(streak); }
      const order = Array.from({ length: np }, (_, i) => i + 1).sort((a, b) => g.scores[b] - g.scores[a]);
      const scoreLine = order.map(s => seatName(s) + ' ' + g.scores[s]).join(' · ');
      stEl.textContent = (draw ? 'Draw' : mine ? 'You win' : seatName(r.winner) + ' wins') + ' · ' + scoreLine;
      stEl.className = 'st' + (mine ? ' win' : draw ? '' : ' loss');
      paint(); dirtyF = true;
      api.timeout(() => au[draw ? 'pass' : mine ? 'win' : 'lose'](), 600);
      const myGen = gen;
      api.timeout(() => {
        if (myGen !== gen || !over) return;
        ovUp = true;
        const stats = order.map(s => [s === me ? (online() ? seatName(s) : 'You') : seatName(s), g.scores[s]]);
        api.overlay({
          kicker: best ? 'New best!' : mine ? 'Victory' : draw ? 'Draw' : 'Defeat',
          title: draw ? (r.tops.length === np ? 'All square' : 'Tied game') : mine ? 'You win!' : md === 'online' ? esc(seatName(r.winner)) + ' wins' : esc(seatName(r.winner)) + ' wins',
          text: `${g.G.nB} boxes: ` + scoreLine + '.' + (md === 'ai' ? (mine ? ` Win streak: ${winsFmt(streak)}.` : draw ? '' : ' Your win streak resets.') : ''),
          stats,
          button: md === 'online' ? 'Rematch' : 'Play again',
          onAction: () => { ovUp = false; if (md === 'online') rematch(); else newGame(); },
          secondary: 'View board', onSecondary: () => { ovUp = false; }
        });
      }, 1500);
    }

    function makeSeats(np, onl) {
      seats = [null];
      if (!onl) {
        for (let s = 1; s <= np; s++) seats.push(s === me ? { n: 'You', k: 'me', id: null } : { n: DB_PAL[s].n, k: 'ai', id: null });
      }
    }
    function newGame() {
      if (!online() && g && !over && started) { if (streak) api.toast('Resigned · streak reset'); streak = 0; }
      cancelAI(); gen++; over = false; ovUp = false; drag = null; hover = -1; sure = false; pending = false; started = false;
      api.hideOverlay();
      const np = +opt.players, w = +opt.size;
      me = opt.first === 'ai' ? np : opt.first === 'random' ? 1 + ((Math.random() * np) | 0) : 1;
      const first = 1;
      g = E.Game({ w, h: w, np, first });
      makeSeats(np, false);
      resetFx();
      api.score(online() ? '—' : streak);
      cursor = null;
      afterAct();
    }
    function resetFx() { ed = new Float64Array(g.G.E).fill(-1e9); bt = new Float64Array(g.G.nB).fill(-1e9); wob = {}; paper = null; seed = 1 + ((Math.random() * 1e6) | 0); lastE = -1; chain = 0; chainP = 0; }

    function snapMsg() { return { t: 'snap', r: N.round, cfg: g.cfg, m: g.save(), seats: seats.slice(1).map(s => ({ n: s.n, k: s.k, id: s.id })), re: Object.keys(N.re).filter(k => N.re[k]) }; }
    function startRound() {
      N.round++; N.live = true; N.re = {};
      cancelAI(); gen++; over = false; ovUp = false; pending = false; started = false; drag = null; sure = false;
      api.hideOverlay();
      const live = api.net.players || [];
      const pl = N.players.filter(p => p.id === api.net.id || live.some(q => q.id === p.id && !q.away)).slice(0, 4);
      let np = N.bots ? Math.max(2, Math.min(4, Math.max(N.size, pl.length))) : Math.max(2, Math.min(4, pl.length));
      if (np < 2) np = 2;
      seats = [null];
      for (let i = 0; i < np; i++) {
        const p = pl[i];
        if (p) seats.push({ n: p.name || 'Player', k: 'human', id: p.id });
        else seats.push({ n: 'Bot ' + (i + 1), k: 'bot', id: null });
      }
      N.ids = seats.slice(1).map(s => s.id);
      me = Math.max(1, seats.findIndex(s => s && s.id === api.net.id));
      g = E.Game({ w: +opt.size, h: +opt.size, np, first: ((N.round - 1) % np) + 1 });
      resetFx();
      send(snapMsg());
      afterAct();
    }
    function onSnap(d) {
      if (!d || !d.cfg || !d.m) return;
      const fresh = d.r !== N.round || !g || g.cfg.w !== d.cfg.w || g.cfg.np !== d.cfg.np;
      let before = 0;
      if (fresh) {
        cancelAI(); gen++; over = false; ovUp = false; drag = null; started = false; hover = -1;
        api.hideOverlay();
        N.round = d.r; N.live = true;
        g = E.Game(d.cfg);
        resetFx();
      } else before = g.moves.length;
      seats = [null, ...d.seats.map(s => ({ n: s.n, k: s.k, id: s.id }))];
      N.ids = d.seats.map(s => s.id);
      const mi = seats.findIndex(s => s && s.id === api.net.id);
      me = mi > 0 ? mi : me;
      N.re = {}; for (const id of d.re || []) N.re[id] = true;
      g.load(d.m);
      const n = g.moves.length;
      if (!fresh && n > before) {
        const skip = n - before > 8;
        for (let i = before; i < n; i++) { const m = g.moves[i]; if (skip) { ed[m.e] = -1e9; for (const b of m.got) bt[b] = -1e9; } else fxMove({ e: m.e, p: m.p, got: m.got }, (i - before) * 260); }
        started = true;
      } else if (fresh && n > 0) { for (let i = 0; i < n; i++) { ed[g.moves[i].e] = -1e9; for (const b of g.moves[i].got) bt[b] = -1e9; } }
      if (over && !g.res) { over = false; ovUp = false; api.hideOverlay(); gen++; }
      afterAct();
    }
    function rematch() {
      if (!online() || !N.live || !over) return;
      const id = api.net.id;
      if (N.re[id]) return;
      N.re[id] = true;
      if (N.role === 'host') {
        const humans = seats.filter(s => s && s.k === 'human' && s.id && (s.id === id || (api.net.players || []).some(p => p.id === s.id && !p.away)));
        if (humans.every(s => N.re[s.id])) return startRound();
        send(snapMsg());
      } else send({ t: 're' });
      paint();
      stEl.textContent = 'Waiting for the other players…';
    }
    function setMode(m) {
      const prev = opt.mode;
      if (prev === 'online' && m !== 'online') { N.role = null; N.live = false; N.tok++; api.net.close(); api.hideOverlay(); }
      opt.mode = m; api.save({ ...opt });
      if (m === 'online') goOnline(); else newGame();
    }
    async function goOnline() {
      hookNet();
      const tok = ++N.tok;
      N.role = null; N.live = false; N.round = 0; N.re = {};
      cancelAI(); gen++; ovUp = false; api.hideOverlay();
      opt.mode = 'online';
      g = E.Game({ w: +opt.size, h: +opt.size, np: 2, first: 1 }); seats = [null, { n: 'You', k: 'human', id: null }, { n: 'Opponent', k: 'human', id: null }]; me = 1; over = false; started = false;
      resetFx();
      paint(); stEl.textContent = 'Opening the lobby…'; dirtyF = true;
      const r = await api.net.room({ title: 'Dots and Boxes', sizes: [2, 3, 4], defaultSize: 2, min: 2, max: 4, bots: true });
      if (!api.alive || tok !== N.tok || !online()) return;
      if (!r) return setMode('ai');
      N.role = r.role; N.live = false; N.players = (r.players || []).slice(); N.size = +r.size || N.players.length; N.bots = !!r.bots;
      if (r.role === 'host') startRound();
      else { paint(); stEl.textContent = 'Connected · waiting for the host…'; send({ t: 'hi' }); }
    }
    function hookNet() {
      if (N.hooked) return;
      N.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || !online() || !N.role) return;
        if (N.role === 'host') {
          if (!g) return;
          if (d.t === 'hi') { if (N.live) api.net.sendTo(from, snapMsg()); }
          else if (d.t === 'act') {
            const seat = N.ids.indexOf(from) + 1;
            if (N.live && !over && seat > 0 && seats[seat] && seats[seat].k === 'human' && d.a && typeof d.a.e === 'number' && perform(seat, { e: d.a.e })) return;
            if (N.live) api.net.sendTo(from, snapMsg());
          } else if (d.t === 're') {
            if (!over || !N.live) return;
            N.re[from] = true;
            const humans = seats.filter(s => s && s.k === 'human' && s.id && (s.id === api.net.id || (api.net.players || []).some(p => p.id === s.id && !p.away)));
            if (humans.every(s => N.re[s.id])) startRound();
            else { send(snapMsg()); paint(); if (N.re[api.net.id]) stEl.textContent = 'Waiting for the other players…'; else { stEl.textContent = 'Your opponent wants a rematch'; stEl.className = 'st turn'; au.pass(); } }
          }
        } else if (d.t === 'snap') onSnap(d);
      });
      api.net.on('leave', p => {
        if (!online() || N.role !== 'host' || !g || !p) return;
        const s = N.ids.indexOf(p.id) + 1;
        if (s <= 0 || !seats[s] || seats[s].k !== 'human') return;
        const who = seats[s].n;
        seats[s] = { n: who + ' (bot)', k: 'bot', id: null };
        N.ids[s - 1] = null;
        delete N.re[p.id];
        api.toast(who + ' left. A bot takes the seat.');
        if (!over) { send(snapMsg()); paint(); maybeAI(); }
        else {
          send(snapMsg()); paint();
          const humans = seats.filter(x => x && x.k === 'human' && x.id);
          if (humans.length && humans.every(x => N.re[x.id])) startRound();
        }
        if (!seats.some((x, i) => i > 0 && x.k === 'human' && x.id && x.id !== api.net.id)) { paint(); }
      });
      api.net.on('rejoin', p => { if (online() && N.role === 'host' && p && N.live && g) api.net.sendTo(p.id, snapMsg()); });
      api.net.on('lobby', () => { if (online() && N.role === 'guest') goOnline(); });
      api.net.on('close', reason => {
        if (!online() || N.role !== 'guest') return;
        N.role = null; N.live = false; gen++; cancelAI(); ovUp = true;
        paint(); stEl.textContent = 'Connection closed'; stEl.className = 'st loss'; au.lose();
        const t = reason === 'kicked' ? 'The host removed you from the game.' : reason === 'host-left' ? 'The host left, so the game ended.' : 'The connection to the host was lost.';
        api.overlay({ kicker: 'Online', title: reason === 'kicked' ? 'Removed' : reason === 'host-left' ? 'Host left' : 'Connection lost', text: t, button: 'New online game', onAction: () => { ovUp = false; goOnline(); }, secondary: 'Play vs AI', onSecondary: () => { ovUp = false; setMode('ai'); } });
      });
      api.interval(() => { if (online()) { conn(); paintSub(); } }, 1000);
    }

    side.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    side.addEventListener('click', e => {
      const bt0 = e.target.closest('button');
      if (!bt0) return;
      au.prime();
      if (bt0.dataset.b) {
        const id = bt0.dataset.b;
        if (id === 'new') newGame();
        else if (id === 'leave') setMode('ai');
        else if (id === 'lobby') goOnline();
        else if (id === 'rematch') rematch();
        else if (id === 'undo') doUndo();
        return;
      }
      const key = bt0.parentNode.dataset.k;
      if (!key || String(opt[key]) === bt0.dataset.v) return;
      api.sfx('tick');
      const f = F.find(x => x.key === key), val = f.opts(opt).find(o => String(o[0]) === bt0.dataset.v)[0];
      if (key === 'mode') return setMode(val);
      opt[key] = val; api.save({ ...opt });
      if (!g || over || !started || (online() && N.role !== 'host')) { paint(); if (online()) { pending = true; paint(); } else newGame(); }
      else { pending = true; paint(); api.toast('Applies to the next game'); }
    });

    const layout = () => {
      const n = g ? g.cfg.w : 4, m = g ? g.cfg.h : 4, sp = 470 / Math.max(n, m);
      return { sp, ox: (SZ - sp * n) / 2 + 6, oy: (SZ - sp * m) / 2, n, m };
    };
    const dotXY = (L, r, c) => [L.ox + c * L.sp, L.oy + r * L.sp];
    const edgePts = (L, e) => {
      const I = g.G.eInfo[e];
      const a = dotXY(L, I.r, I.c), b = I.h ? dotXY(L, I.r, I.c + 1) : dotXY(L, I.r + 1, I.c);
      return [a[0], a[1], b[0], b[1]];
    };
    const hitEdge = (p, touchMode) => {
      if (!g) return -1;
      const L = layout(), lim = L.sp * (touchMode ? .5 : .32);
      let best = -1, bd = lim;
      for (let e = 0; e < g.G.E; e++) {
        if (g.edges[e]) continue;
        const [x1, y1, x2, y2] = edgePts(L, e), dx = x2 - x1, dy = y2 - y1, t = clamp(((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy), .08, .92);
        const d = Math.hypot(p.x - (x1 + dx * t), p.y - (y1 + dy * t));
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    };
    const mayPlay = () => !!g && !over && !ovUp && !ai && (!online() || N.live) && g.turn === me && seats[me] && !kindAI(seats[me]);
    const toE = (e, tch) => hitEdge(cv.toLocal(e), tch);
    cvs.addEventListener('pointerdown', e => {
      if (e.button > 0 || ovUp || !e.isPrimary) return;
      e.preventDefault(); au.prime();
      cursor = null;
      const tch = e.pointerType === 'touch', ed0 = toE(e, tch);
      drag = { id: e.pointerId, e: ed0, touch: tch };
      try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
      hover = ed0; dirtyF = true;
    });
    cvs.addEventListener('pointermove', e => {
      const x = toE(e, e.pointerType === 'touch');
      if (drag && e.pointerId === drag.id) { drag.e = x; hover = x; dirtyF = true; }
      else if (e.pointerType !== 'touch' && x !== hover) { hover = x; dirtyF = true; }
    });
    cvs.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !drag) { hover = -1; dirtyF = true; } });
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag, x = d.touch ? d.e : toE(e, false);
      drag = null;
      if (e.type === 'pointerup' && x >= 0 && !ovUp) clickEdge(x);
      if (d.touch) hover = -1;
      dirtyF = true;
    };
    cvs.addEventListener('pointerup', up);
    cvs.addEventListener('pointercancel', up);
    cvs.addEventListener('contextmenu', e => e.preventDefault());
    function clickEdge(e) {
      if (!mayPlay()) return;
      if (!g.legal(e)) { au.bad(); return; }
      if (!perform(me, { e })) au.bad();
    }
    const curEdge = () => {
      if (!cursor || !g) return -1;
      const w = g.cfg.w, h = g.cfg.h, G = g.G, { r, c } = cursor;
      const cand = [c < w ? r * w + c : -1, r < h ? G.nH + r * (w + 1) + c : -1, c > 0 ? r * w + c - 1 : -1, r > 0 ? G.nH + (r - 1) * (w + 1) + c : -1];
      return cand[cursor.k];
    };
    const fixCursor = () => {
      const G = g.G, w = g.cfg.w, h = g.cfg.h;
      for (let i = 0; i < 4; i++) {
        const k = (cursor.k + i) % 4, { r, c } = cursor;
        const e = [c < w ? r * w + c : -1, r < h ? G.nH + r * (w + 1) + c : -1, c > 0 ? r * w + c - 1 : -1, r > 0 ? G.nH + (r - 1) * (w + 1) + c : -1][k];
        if (e >= 0 && g.edges[e] === 0) { cursor.k = k; return; }
      }
    };
    api.on(window, 'keydown', e => {
      if (ovUp || !g || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) || e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (dir) {
        e.preventDefault();
        if (!cursor) cursor = { r: 0, c: 0, k: 0 };
        else { cursor.c = clamp(cursor.c + dir[0], 0, g.cfg.w); cursor.r = clamp(cursor.r + dir[1], 0, g.cfg.h); }
        cursor.k = dir[0] > 0 ? 0 : dir[1] > 0 ? 1 : dir[0] < 0 ? 2 : 3;
        fixCursor(); hover = -1; dirtyF = true;
      } else if (e.code === 'KeyR' && !e.repeat) {
        if (!cursor) cursor = { r: 0, c: 0, k: 0 };
        cursor.k = (cursor.k + 1) % 4; fixCursor();
        for (let i = 0; i < 4; i++) { if (curEdge() >= 0 && g.edges[curEdge()] === 0) break; cursor.k = (cursor.k + 1) % 4; }
        e.preventDefault(); dirtyF = true;
      } else if ((e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') && cursor) {
        if (e.repeat) return;
        e.preventDefault();
        const ce = curEdge();
        if (ce >= 0) clickEdge(ce);
        fixCursor(); dirtyF = true;
      } else if (e.code === 'KeyU' && !e.repeat) doUndo();
      else if (e.code === 'KeyN' && !e.repeat && !online()) newGame();
    });

    const paperTex = () => {
      if (paper) return paper;
      const d = dprOf(), c = cnv(SZ * d, SZ * d), x = c.getContext('2d'), rand = rng(77);
      x.scale(d, d);
      let gr = x.createLinearGradient(0, 0, SZ, SZ);
      gr.addColorStop(0, '#fbf6e6'); gr.addColorStop(1, '#f1e9d0');
      x.fillStyle = gr; x.fillRect(0, 0, SZ, SZ);
      for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(120,100,60,${(rand() * .05).toFixed(3)})`; x.fillRect(rand() * SZ, rand() * SZ, 1 + rand() * 2, 1); }
      x.strokeStyle = 'rgba(80,130,190,.28)'; x.lineWidth = 1;
      for (let y = 30; y < SZ; y += 29) { x.beginPath(); x.moveTo(0, y + .5); x.lineTo(SZ, y + .5); x.stroke(); }
      x.strokeStyle = 'rgba(210,70,60,.45)'; x.lineWidth = 1.6;
      x.beginPath(); x.moveTo(48.5, 0); x.lineTo(48.5, SZ); x.stroke();
      for (let i = 0; i < 6; i++) {
        const y = 60 + i * 104;
        x.fillStyle = 'rgba(50,40,30,.18)'; x.beginPath(); x.arc(20, y, 8.5, 0, 7); x.fill();
        x.fillStyle = '#26334a'; x.beginPath(); x.arc(20, y, 7, 0, 7); x.fill();
        x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.arc(21, y + 1, 6, 0, 7); x.fill();
      }
      gr = x.createRadialGradient(SZ / 2, SZ / 2, SZ * .35, SZ / 2, SZ / 2, SZ * .8);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(90,60,20,.18)');
      x.fillStyle = gr; x.fillRect(0, 0, SZ, SZ);
      paper = c;
      return c;
    };
    const wobble = (L, e) => {
      let w = wob[e];
      if (!w) { const r = rng(seed * 131 + e * 977 + 13); w = wob[e] = { a: (r() - .5) * 3.2, b: (r() - .5) * 3.2, s: (r() - .5) * 4, t: (r() - .5) * 4, m: (r() - .5) * 3.4 }; }
      return w;
    };
    const strokeEdge = (c, L, e, col, prog, alpha, width) => {
      const [x1, y1, x2, y2] = edgePts(L, e), w = wobble(L, e), dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
      const sx = x1 - ux * w.s + nx * w.a, sy = y1 - uy * w.s + ny * w.a, ex = x2 + ux * w.t + nx * w.b, ey = y2 + uy * w.t + ny * w.b;
      const mx = (sx + ex) / 2 + nx * w.m, my = (sy + ey) / 2 + ny * w.m;
      const steps = 14, k = clamp01(prog);
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (let pass = 0; pass < 2; pass++) {
        c.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = i / steps * k, u = 1 - t, px = u * u * sx + 2 * u * t * mx + t * t * ex + (pass ? nx * .9 : 0), py = u * u * sy + 2 * u * t * my + t * t * ey + (pass ? ny * .9 : 0);
          if (i) c.lineTo(px, py); else c.moveTo(px, py);
        }
        c.strokeStyle = col; c.globalAlpha = alpha * (pass ? .45 : .92); c.lineWidth = pass ? width * .6 : width;
        c.stroke();
      }
      c.globalAlpha = 1;
    };
    const drawBox = (c, L, b, s, t) => {
      const r = (b / g.cfg.w) | 0, cc = b % g.cfg.w, x0 = L.ox + cc * L.sp, y0 = L.oy + r * L.sp, k = clamp01((t - bt[b]) / 420);
      if (k <= 0) return;
      const pal = DB_PAL[s], inset = L.sp * .12, rand = rng(b * 31 + seed);
      c.save();
      c.beginPath(); c.rect(x0 + inset * .6, y0 + inset * .6, L.sp - inset * 1.2, L.sp - inset * 1.2); c.clip();
      c.fillStyle = pal.w; c.globalAlpha = easeOut(k); c.fillRect(x0, y0, L.sp, L.sp);
      c.globalAlpha = .55 * easeOut(k); c.strokeStyle = pal.c; c.lineWidth = Math.max(1.1, L.sp * .014);
      const gap = Math.max(5, L.sp * .085), cnt = Math.ceil(L.sp * 2 / gap), lim = Math.floor(cnt * easeOut(k));
      c.beginPath();
      for (let i = 0; i < lim; i++) { const o = i * gap - L.sp * .1; c.moveTo(x0 + o + (rand() - .5) * 2, y0 - 2); c.lineTo(x0 + o - L.sp * 1.05, y0 + L.sp + 2 + (rand() - .5) * 3); }
      c.stroke();
      c.restore();
      const sc = k < 1 ? .5 + .5 * easeOut(k) + .12 * Math.sin(k * Math.PI) : 1;
      c.save();
      c.translate(x0 + L.sp / 2, y0 + L.sp / 2); c.rotate((rand() - .5) * .18); c.scale(sc, sc);
      c.globalAlpha = clamp01(k * 1.6);
      c.fillStyle = pal.d; c.font = `800 ${Math.round(L.sp * .42)}px "Bradley Hand","Segoe Print","Comic Sans MS","Chalkboard SE",cursive`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const nm = (seats[s] && seats[s].n ? seats[s].n : pal.n).trim(), ch = (s === me && !online() ? 'Y' : nm[0] || pal.n[0]).toUpperCase();
      c.fillText(ch, 0, L.sp * .02);
      c.restore();
      c.globalAlpha = 1;
    };
    const draw = () => {
      const c = cv.ctx, t = now();
      c.clearRect(0, 0, SZ, SZ);
      c.drawImage(paperTex(), 0, 0, SZ, SZ);
      if (!g) return;
      const L = layout(), w = g.cfg.w, h = g.cfg.h;
      c.setLineDash([1.5, 7]); c.lineCap = 'round'; c.strokeStyle = 'rgba(60,60,60,.28)'; c.lineWidth = 1.6;
      c.beginPath();
      for (let e = 0; e < g.G.E; e++) { if (g.edges[e]) continue; const [x1, y1, x2, y2] = edgePts(L, e); c.moveTo(x1, y1); c.lineTo(x2, y2); }
      c.stroke(); c.setLineDash([]);
      for (let b = 0; b < g.G.nB; b++) if (g.own[b]) drawBox(c, L, b, g.own[b], t);
      const cap3 = [];
      for (let b = 0; b < g.G.nB; b++) if (g.cnt[b] === 3 && !g.own[b]) cap3.push(b);
      if (cap3.length && !over) {
        c.fillStyle = 'rgba(255,200,60,.17)';
        for (const b of cap3) { const r = (b / w) | 0, cc = b % w; c.fillRect(L.ox + cc * L.sp + 4, L.oy + r * L.sp + 4, L.sp - 8, L.sp - 8); }
      }
      const lw = clamp(L.sp * .052, 2.6, 4.6);
      for (let e = 0; e < g.G.E; e++) {
        const s = g.edges[e];
        if (!s) continue;
        strokeEdge(c, L, e, DB_PAL[s].c, (t - ed[e]) / 210, 1, lw);
      }
      if (lastE >= 0 && g.edges[lastE] && t - lastT < 1400 && !over) {
        const [x1, y1, x2, y2] = edgePts(L, lastE), k = (t - lastT) / 1400;
        c.strokeStyle = DB_PAL[g.edges[lastE]].c; c.globalAlpha = .28 * (1 - k); c.lineWidth = lw * 3.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.globalAlpha = 1;
      }
      const he = cursor ? curEdge() : hover;
      if (he >= 0 && g.edges[he] === 0 && mayPlay()) {
        strokeEdge(c, L, he, DB_PAL[me].c, 1, cursor ? .8 : .5, lw);
        if (cursor) {
          const [x1, y1, x2, y2] = edgePts(L, he);
          c.strokeStyle = '#ffd35a'; c.lineWidth = 2; c.globalAlpha = .9; c.setLineDash([5, 4]);
          c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
        }
      }
      const rd = clamp(L.sp * .07, 3.6, 6.4);
      for (let r = 0; r <= h; r++) for (let cc = 0; cc <= w; cc++) {
        const [x, y] = dotXY(L, r, cc), rr2 = rng(r * 17 + cc * 5 + seed)();
        c.fillStyle = '#34312d'; c.beginPath(); c.arc(x + (rr2 - .5) * .8, y, rd, 0, 7); c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(x - rd * .3, y - rd * .3, rd * .3, 0, 7); c.fill();
      }
      if (cursor) { const [x, y] = dotXY(L, cursor.r, cursor.c); c.strokeStyle = '#ffd35a'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, rd + 4, 0, 7); c.stroke(); }
    };
    const busy = () => {
      const t = now();
      if (lastE >= 0 && t - lastT < 1500) return true;
      if (!g) return false;
      for (let e = 0; e < g.G.E; e++) if (t - ed[e] < 260) return true;
      for (let b = 0; b < g.G.nB; b++) if (t - bt[b] < 600) return true;
      return false;
    };
    api.loop(() => { if (dirtyF || busy()) { dirtyF = false; draw(); } });
    if (api.net.invite) { opt.mode = 'online'; goOnline(); } else newGame();
    return { destroy() { pend.clear(); if (worker) { try { worker.terminate(); } catch (e) {} } if (wurl) URL.revokeObjectURL(wurl); } };
  }
  Ameplay.register({
    id: 'dots-boxes',
    title: 'Dots and Boxes',
    category: 'Board',
    blurb: 'Draw lines on a pencil-and-paper grid, close boxes and chain them for extra turns. 2 to 4 players.',
    help: DB_HELP,
    better: 'high',
    format: winsFmt,
    width: 760,
    engine: { dotsEngine },
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M14 14h36M14 14v36M50 14v36"/><circle cx="14" cy="14" r="3.5" fill="currentColor"/><circle cx="50" cy="14" r="3.5" fill="currentColor"/><circle cx="14" cy="50" r="3.5" fill="currentColor"/><circle cx="50" cy="50" r="3.5" fill="currentColor"/><circle cx="32" cy="14" r="3.5" fill="currentColor"/><circle cx="32" cy="50" r="3.5" fill="currentColor"/></svg>',
    css: dotsCss,
    mount: mountDots
  });
})();
