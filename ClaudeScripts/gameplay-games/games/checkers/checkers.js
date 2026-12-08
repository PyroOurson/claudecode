
(() => {
  'use strict';
  const DIFFS = ['Easy', 'Normal', 'Hard', 'Hardest'];
  const SZ = 560, FR = 24, SQ = 64, INF = 1e9, WIN = 100000;
  const now = () => performance.now();
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const winsFmt = v => v + (v === 1 ? ' win' : ' wins');
  const tr = (s, o) => window.gpI18n ? gpI18n.t(s, o) : o ? s.replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : s;
  const HELP = 'Tap or drag pieces · arrows + <kbd>Enter</kbd> · <kbd>U</kbd> undo · <kbd>N</kbd> new game';

  function deepen(T, ms, o, make, unmake, ab) {
    if (!ms.length) return null;
    if (o.blunder && Math.random() < o.blunder) return ms[Math.random() * ms.length | 0];
    T.t0 = now(); T.stop = false; T.nodes = 0; T.depth = 0; T.max = o.nodes || 6e6;
    const rs = ms.map(() => 0);
    let best = ms[0];
    for (let d = 1; d <= o.depth; d++) {
      T.tl = d <= o.minDepth ? (o.cap || 1450) : o.time; T.rootD = d;
      let alpha = -INF, cur = null, curV = -INF;
      for (let i = 0; i < ms.length; i++) {
        make(ms[i]);
        let v = -ab(d - 1, -INF, o.noise ? INF : -alpha, 1);
        unmake();
        if (T.stop) break;
        if (o.noise) v += (Math.random() - .5) * o.noise;
        rs[i] = v;
        if (v > curV) { curV = v; cur = ms[i]; if (v > alpha) alpha = v; }
      }
      if (T.stop) { if (cur !== null && !o.noise) best = cur; break; }
      best = cur; T.depth = d; T.score = curV;
      const idx = ms.map((_, i) => i).sort((a, c) => rs[c] - rs[a]), m2 = idx.map(i => ms[i]), r2 = idx.map(i => rs[i]);
      for (let i = 0; i < ms.length; i++) { ms[i] = m2[i]; rs[i] = r2[i]; }
      if (Math.abs(curV) > WIN / 2) break;
    }
    return best;
  }

  const CK_DR = [-1, -1, 1, 1], CK_DC = [-1, 1, -1, 1];
  const ckNum = sq => (sq >> 3) * 4 + ((sq & 7) >> 1) + 1;
  function checkersEngine() {
    const b = new Int8Array(64), stack = [], T = {};
    let side = 1, quiet = 0;
    function reset() {
      b.fill(0); stack.length = 0; side = 1; quiet = 0;
      for (let i = 0; i < 64; i++) if (((i >> 3) + (i & 7)) & 1) { if (i >> 3 < 3) b[i] = -1; else if (i >> 3 > 4) b[i] = 1; }
    }
    function jumps(i, p, path, capd, out) {
      const r = i >> 3, c = i & 7, king = p === 2 || p === -2, fwd = p > 0 ? -1 : 1;
      let any = false;
      for (let k = 0; k < 4; k++) {
        const dr = CK_DR[k], dc = CK_DC[k];
        if (!king && dr !== fwd) continue;
        const r2 = r + 2 * dr, c2 = c + 2 * dc;
        if (r2 < 0 || r2 > 7 || c2 < 0 || c2 > 7) continue;
        const m = i + dr * 8 + dc, to = r2 * 8 + c2;
        if (b[m] * p >= 0 || b[to] || capd.includes(m)) continue;
        any = true;
        path.push(to); capd.push(m);
        if (!king && (r2 === 0 || r2 === 7)) out.push({ path: path.slice(), caps: capd.slice() });
        else jumps(to, p, path, capd, out);
        path.pop(); capd.pop();
      }
      if (!any && capd.length) out.push({ path: path.slice(), caps: capd.slice() });
    }
    function moves() {
      const caps = [], quiets = [];
      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (p * side <= 0) continue;
        b[i] = 0; jumps(i, p, [i], [], caps); b[i] = p;
        if (caps.length) continue;
        const r = i >> 3, c = i & 7, king = p === 2 || p === -2, fwd = p > 0 ? -1 : 1;
        for (let k = 0; k < 4; k++) {
          if (!king && CK_DR[k] !== fwd) continue;
          const r2 = r + CK_DR[k], c2 = c + CK_DC[k];
          if (r2 < 0 || r2 > 7 || c2 < 0 || c2 > 7 || b[r2 * 8 + c2]) continue;
          quiets.push({ path: [i, r2 * 8 + c2], caps: [] });
        }
      }
      return caps.length ? caps : quiets;
    }
    function make(mv) {
      const from = mv.path[0], to = mv.path[mv.path.length - 1], p = b[from];
      stack.push(mv, p, mv.caps.map(s => b[s]), quiet);
      b[from] = 0;
      for (const s of mv.caps) b[s] = 0;
      b[to] = p === 1 && to >> 3 === 0 ? 2 : p === -1 && to >> 3 === 7 ? -2 : p;
      quiet = mv.caps.length || p === 1 || p === -1 ? 0 : quiet + 1;
      side = -side;
    }
    function unmake() {
      const q = stack.pop(), cv = stack.pop(), p = stack.pop(), mv = stack.pop();
      b[mv.path[mv.path.length - 1]] = 0; b[mv.path[0]] = p;
      mv.caps.forEach((s, k) => { b[s] = cv[k]; });
      quiet = q; side = -side;
    }
    const ADV = [0, 2, 4, 6, 9, 13, 18, 0];
    function evaluate() {
      let s = 0, red = 0, wht = 0, mr = 0, mw = 0;
      for (let i = 0; i < 64; i++) {
        const p = b[i];
        if (!p) continue;
        const r = i >> 3, c = i & 7, cen = (c > 1 && c < 6 && r > 1 && r < 6) ? 4 : 0;
        if (p === 1) { red++; mr += 100; s += 100 + ADV[7 - r] + (r === 7 ? 8 : 0) + cen; }
        else if (p === -1) { wht++; mw += 100; s -= 100 + ADV[r] + (r === 0 ? 8 : 0) + cen; }
        else {
          const v = 160 + 10 - (Math.abs(r - 3.5) + Math.abs(c - 3.5)) * 2;
          if (p > 0) { red++; mr += 160; s += v; } else { wht++; mw += 160; s -= v; }
        }
      }
      const diff = mr - mw;
      if (diff) {
        s += diff * (24 - red - wht) / 40;
        if (red + wht <= 10) {
          const w = diff > 0 ? 1 : -1;
          for (let i = 0; i < 64; i++) {
            if (b[i] !== 2 * w) continue;
            let md = 14;
            for (let j = 0; j < 64; j++) if (b[j] * w < 0) md = Math.min(md, Math.max(Math.abs((i >> 3) - (j >> 3)), Math.abs((i & 7) - (j & 7))));
            s -= w * md * 3;
          }
        }
      }
      return s * side;
    }
    function ab(d, alpha, beta, ply) {
      if ((++T.nodes & 511) === 0 && (now() - T.t0 > T.tl || T.nodes > T.max)) T.stop = true;
      if (T.stop) return 0;
      const ms = moves();
      if (!ms.length) return -WIN + ply;
      if (quiet >= 80) return 0;
      const capt = ms[0].caps.length > 0;
      if ((d <= 0 && !capt) || ply > 48) return evaluate();
      if (capt && ms.length > 1) ms.sort((a, c) => c.caps.length - a.caps.length);
      let best = -INF;
      for (const m of ms) {
        make(m);
        const v = -ab(d - 1, -beta, -alpha, ply + 1);
        unmake();
        if (T.stop) return 0;
        if (v > best) { best = v; if (v > alpha) { alpha = v; if (v >= beta) break; } }
      }
      return best;
    }
    const think = o => deepen(T, moves(), o, make, unmake, ab);
    let H = null;
    function think2(ms) {
      const root = moves();
      if (root.length < 2) return root[0] || null;
      if (!H) {
        const r = rng(90210), n = 1 << 19, zs = () => Int32Array.from({ length: 322 }, () => r() * 4294967296 | 0);
        H = { zA: zs(), zB: zs(), k: new Int32Array(n), v: new Int32Array(n), d: new Int8Array(n), f: new Int8Array(n), m: new Int16Array(n), hist: new Int32Array(4096), mask: n - 1 };
      }
      const { zA, zB, k: TK, v: TV, d: TD, f: TF, m: TMv, hist, mask } = H;
      hist.fill(0);
      T.t0 = now(); T.stop = false; T.nodes = 0; T.tl = ms; T.depth = 0;
      const code = m => m.path[0] | m.path[m.path.length - 1] << 6 | m.caps.length << 12;
      function ab2(d, alpha, beta, ply) {
        if ((++T.nodes & 255) === 0 && now() - T.t0 > T.tl) T.stop = true;
        if (T.stop) return 0;
        const ms2 = moves();
        if (!ms2.length) return -WIN + ply;
        if (quiet >= 80) return 0;
        const capt = ms2[0].caps.length > 0;
        if ((d <= 0 && !capt) || ply > 60) return evaluate();
        if (ms2.length === 1) d++;
        let ka = side > 0 ? zA[320] : zA[321], kb = side > 0 ? zB[320] : zB[321];
        for (let i = 0; i < 64; i++) { const p = b[i]; if (p) { const z = i * 5 + p + 2; ka ^= zA[z]; kb ^= zB[z]; } }
        const ti = ka & mask, dd = d < 0 ? 0 : d;
        let tm = -1;
        if (TK[ti] === kb) {
          tm = TMv[ti];
          if (TD[ti] >= dd && quiet < 60) {
            let v = TV[ti];
            if (v > WIN / 2) v -= ply; else if (v < -WIN / 2) v += ply;
            const f = TF[ti];
            if (f === 0 || (f === 1 && v >= beta) || (f === 2 && v <= alpha)) return v;
          }
        }
        if (ms2.length > 1) {
          for (const m of ms2) { const c = code(m); m.s = c === tm ? 1e9 : m.caps.length * 1e7 + hist[c & 4095]; }
          ms2.sort((a, c) => c.s - a.s);
        }
        let best = -INF, bm = -1, n = 0;
        const a0 = alpha;
        for (const m of ms2) {
          n++;
          make(m);
          let v;
          if (n > 3 && d >= 3 && !capt) { v = -ab2(d - 2, -alpha - 1, -alpha, ply + 1); if (v > alpha && !T.stop) v = -ab2(d - 1, -beta, -alpha, ply + 1); }
          else v = -ab2(d - 1, -beta, -alpha, ply + 1);
          unmake();
          if (T.stop) return 0;
          if (v > best) {
            best = v; bm = code(m);
            if (v > alpha) { alpha = v; if (v >= beta) { if (!capt) hist[bm & 4095] += dd * dd + 1; break; } }
          }
        }
        TK[ti] = kb; TD[ti] = dd; TMv[ti] = bm; TF[ti] = best >= beta ? 1 : best > a0 ? 0 : 2;
        TV[ti] = best > WIN / 2 ? best + ply : best < -WIN / 2 ? best - ply : best;
        return best;
      }
      let best = root[0];
      const rs = root.map(() => 0);
      for (let d = 1; d <= 60; d++) {
        let alpha = -INF, cur = null;
        for (let i = 0; i < root.length; i++) {
          make(root[i]);
          const v = -ab2(d - 1, -INF, -alpha, 1);
          unmake();
          if (T.stop) break;
          rs[i] = v;
          if (v > alpha) { alpha = v; cur = root[i]; }
        }
        if (cur) best = cur;
        if (T.stop) break;
        T.depth = d; T.score = alpha;
        const bi = root.indexOf(cur);
        if (bi > 0) { root.splice(bi, 1); root.unshift(cur); }
        if (Math.abs(alpha) > WIN / 2 || now() - T.t0 > T.tl * .6) break;
      }
      return best;
    }
    const snap = () => ({ b: b.slice(), side, quiet });
    const restore = s => { b.set(s.b); side = s.side; quiet = s.quiet; stack.length = 0; };
    reset();
    return { reset, moves, make, unmake, think, think2, snap, restore, evaluate, T, at: i => b[i], set: (i, v) => { b[i] = v; }, get side() { return side; }, set side(v) { side = v; }, get quiet() { return quiet; } };
  }
  function brain(src) {
    let w = null, url = '', id = 0;
    const pend = new Map();
    return {
      ask(msg, local, done) {
        if (w === null) {
          try {
            url = URL.createObjectURL(new Blob([src()], { type: 'text/javascript' }));
            w = new Worker(url);
            w.onmessage = e => { const f = pend.get(e.data.id); pend.delete(e.data.id); if (f) f(e.data.m); };
            w.onerror = () => { const x = w; w = false; try { x.terminate(); } catch (er) {} const list = [...pend.values()]; pend.clear(); list.forEach(f => f(undefined)); };
          } catch (e) { w = false; }
        }
        if (!w) return done(local());
        pend.set(++id, m => done(m === undefined ? local() : m));
        w.postMessage({ id, ...msg });
      },
      kill() { pend.clear(); if (w) { try { w.terminate(); } catch (e) {} } if (url) URL.revokeObjectURL(url); w = false; }
    };
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function shadowEll(x, cx, cy, rx, ry, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.6, `rgba(0,0,0,${a * .55})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }
  function grain(x, X, Y, W, H, base, lines, rand, vert) {
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    x.fillStyle = base; x.fillRect(X, Y, W, H);
    const L = vert ? H : W, Tk = vert ? W : H, n = Math.round(Tk / 1.5);
    for (let i = 0; i < n; i++) {
      const off = rand() * Tk, amp = .5 + rand() * 2.6, fq = .01 + rand() * .03, ph = rand() * 7;
      x.strokeStyle = lines[rand() * lines.length | 0];
      x.globalAlpha = .05 + rand() * .17; x.lineWidth = .35 + rand() * 1.4;
      x.beginPath();
      for (let a = -6; a <= L + 6; a += 5) {
        const q = off + Math.sin(a * fq + ph) * amp + Math.sin(a * fq * 3.1 + ph * 2) * amp * .35;
        if (vert) { if (a === -6) x.moveTo(X + q, Y + a); else x.lineTo(X + q, Y + a); }
        else if (a === -6) x.moveTo(X + a, Y + q); else x.lineTo(X + a, Y + q);
      }
      x.stroke();
    }
    x.restore();
  }
  const FRAME = ['#4a2b17', ['#2b170a', '#6b4125', '#1f1007', '#7a4b2a']];
  function frameTex(seed, squares, labels) {
    const d = dprOf(), c = cnv(SZ * d, SZ * d), x = c.getContext('2d'), rand = rng(seed);
    x.scale(d, d);
    grain(x, 0, 0, SZ, SZ, FRAME[0], FRAME[1], rand, false);
    let g = x.createLinearGradient(0, 0, SZ, SZ);
    g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
    x.fillStyle = g; x.fillRect(0, 0, SZ, SZ);
    x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1.5; x.strokeRect(1.5, 1.5, SZ - 3, SZ - 3);
    x.strokeStyle = 'rgba(255,214,150,.28)'; x.lineWidth = 1; x.strokeRect(FR - 5.5, FR - 5.5, 8 * SQ + 11, 8 * SQ + 11);
    squares(x, rand, d);
    x.save(); x.beginPath(); x.rect(FR, FR, 8 * SQ, 8 * SQ); x.clip();
    x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 10 * d; x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineWidth = 8; x.strokeRect(FR - 4, FR - 4, 8 * SQ + 8, 8 * SQ + 8);
    x.restore();
    g = x.createLinearGradient(FR, FR, FR + 8 * SQ, FR + 8 * SQ);
    g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.1)');
    x.fillStyle = g; x.fillRect(FR, FR, 8 * SQ, 8 * SQ);
    if (labels) {
      x.font = '800 11px Nunito, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,230,190,.78)';
      labels(x);
    }
    return c;
  }
  const woodSquares = (light, dark) => (x, rand) => {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const dk = (r + c) & 1, t = dk ? dark : light;
      grain(x, FR + c * SQ, FR + r * SQ, SQ, SQ, t[0], t[1], rand, !!dk);
      x.fillStyle = `rgba(${rand() < .5 ? '255,255,255' : '0,0,0'},${(rand() * .07).toFixed(3)})`;
      x.fillRect(FR + c * SQ, FR + r * SQ, SQ, SQ);
    }
  };

  function crown(x, cx, cy) {
    const p = new Path2D(`M${cx - 15} ${cy + 8}L${cx - 18} ${cy - 8}L${cx - 8} ${cy - 1}L${cx} ${cy - 13}L${cx + 8} ${cy - 1}L${cx + 18} ${cy - 8}L${cx + 15} ${cy + 8}Z`);
    const g = x.createLinearGradient(0, cy - 13, 0, cy + 9);
    g.addColorStop(0, '#fff4b8'); g.addColorStop(.5, '#f6c234'); g.addColorStop(1, '#c27d0b');
    x.lineJoin = 'round'; x.lineWidth = 3; x.strokeStyle = '#6e4204'; x.stroke(p);
    x.fillStyle = g; x.fill(p);
    x.fillStyle = '#ffe9a0';
    for (const [dx, dy] of [[-18, -8], [0, -13], [18, -8]]) { x.beginPath(); x.arc(cx + dx, cy + dy, 2.6, 0, 7); x.fill(); }
    x.fillStyle = '#c0392b'; x.beginPath(); x.arc(cx, cy + 3, 2.4, 0, 7); x.fill();
  }
  function checkerSprite(red, king, S) {
    const c = cnv(S, S), x = c.getContext('2d');
    const P = red ? { e: '#6e130f', a: '#ff9a86', m: '#de3b33', z: '#981c17' } : { e: '#8f7a55', a: '#ffffff', m: '#f2e8d0', z: '#c4ae84' };
    x.scale(S / 100, S / 100);
    shadowEll(x, 52, king ? 64 : 60, 41, 13, .45);
    const disc = oy => {
      const body = () => { x.beginPath(); x.arc(50, 52 + oy, 37, 0, 7); x.fill(); };
      x.fillStyle = P.e; body();
      let g = x.createLinearGradient(13, 0, 87, 0);
      g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(.33, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
      x.fillStyle = g; body();
      g = x.createRadialGradient(39, 34 + oy, 3, 50, 46 + oy, 40);
      g.addColorStop(0, P.a); g.addColorStop(.45, P.m); g.addColorStop(1, P.z);
      x.fillStyle = g; x.beginPath(); x.arc(50, 46 + oy, 37, 0, 7); x.fill();
      x.lineWidth = 2.2;
      for (const [r, s] of [[30, 'rgba(0,0,0,.22)'], [28, 'rgba(255,255,255,.3)'], [20, 'rgba(0,0,0,.16)'], [18.5, 'rgba(255,255,255,.24)']]) { x.strokeStyle = s; x.beginPath(); x.arc(50, 46 + oy, r, 0, 7); x.stroke(); }
      g = x.createRadialGradient(38, 32 + oy, 1, 38, 32 + oy, 20);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(50, 46 + oy, 37, 0, 7); x.fill();
    };
    if (king) { disc(7); disc(-4); crown(x, 50, 43); } else disc(0);
    return c;
  }

  const kitCss = p => `
${p}{gap:12px}
${p} .main{display:flex;gap:16px;justify-content:center;align-items:stretch;width:100%}
${p} .main>canvas{flex:none;align-self:flex-start;width:min(560px,calc(100% - 200px),calc(100dvh - 250px));min-width:240px;border-radius:14px;background:#3a2213;box-shadow:0 22px 44px -24px rgba(31,29,43,.7),0 4px 10px -4px rgba(31,29,43,.3);cursor:pointer}
${p} .side{flex:1;max-width:184px;min-width:0;display:flex;flex-direction:column;gap:8px}
${p} .seg{display:flex;padding:3px;border-radius:999px;background:var(--sunk)}
${p} .seg button{flex:1;min-width:0;border:0;background:none;padding:8px 4px;border-radius:999px;font:800 12.5px/1.1 var(--sans);color:var(--muted);cursor:pointer;overflow-wrap:anywhere;hyphens:auto;transition:background .2s,color .2s,box-shadow .2s}
${p} .seg button:hover{color:var(--ink)}
${p} .seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 10px -4px rgba(31,29,43,.3)}
${p} .seg[data-k="diff"] button{padding:8px 1px;font-size:11.5px;letter-spacing:-.2px}
${p} .pcs{display:flex;flex-direction:column;gap:8px}
${p} .pc{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:var(--sunk);border:2px solid transparent;transition:border-color .25s,background .25s,box-shadow .25s}
${p} .pc.on{background:#fff;border-color:var(--accent);box-shadow:0 8px 18px -12px rgba(108,92,231,.9)}
${p} .chip{width:26px;height:26px;border-radius:50%;flex:none;box-shadow:inset 0 -3px 0 rgba(0,0,0,.22),0 2px 5px rgba(0,0,0,.3)}
${p} .pc div{min-width:0;flex:1}
${p} .pc b{display:block;font-weight:900;font-size:14px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${p} .pc small{display:flex;flex-wrap:wrap;align-items:center;min-height:17px;font-size:12px;font-weight:800;color:var(--muted);line-height:1.35}
${p} .pc small img{width:17px;height:17px;margin-right:-4px}
${p} .pc small em{font-style:normal;margin-left:7px;color:var(--good)}
${p} .dots{display:none;gap:3px}
${p} .pc.think .dots{display:flex}
${p} .dots i{width:6px;height:6px;border-radius:50%;background:var(--accent);animation:${p.slice(1)}-dot 1s infinite ease-in-out}
${p} .dots i:nth-child(2){animation-delay:.15s}
${p} .dots i:nth-child(3){animation-delay:.3s}
@keyframes ${p.slice(1)}-dot{0%,80%,100%{transform:scale(.5);opacity:.35}40%{transform:none;opacity:1}}
${p} .st{min-height:20px;text-align:center;font-weight:900;font-size:13.5px;line-height:1.35;color:var(--ink-2)}
${p} .st.win{color:var(--good)}
${p} .st.loss{color:var(--bad)}
${p} .st.warn{color:#e2711d}
${p} .hist{flex:1 1 0px;min-height:70px;overflow:auto;padding:8px 10px;border-radius:14px;background:var(--sunk);font:700 12.5px/1.7 var(--mono);color:var(--ink-2);scrollbar-width:thin}
${p} .hist p{margin:0;display:flex;gap:6px}
${p} .hist em{font-style:normal;color:var(--soft);min-width:26px}
${p} .hist span{flex:1;min-width:0;white-space:nowrap}
${p} .hist .cur{color:var(--accent)}
${p} .hist .none{color:var(--soft);font-family:var(--sans)}
${p} .btns{display:flex;flex-wrap:wrap;gap:6px}
${p} .btns .g-btn{flex:1 1 40%;min-width:0;padding:4px 8px;height:auto;min-height:36px;line-height:1.1;white-space:normal}
${p} [hidden]{display:none!important}
${p} .seg button.tb{display:none}
${p}.touch .seg button.tb{display:block}
${p} .elo{display:flex;flex-direction:column;gap:4px;padding:8px 10px 6px;border-radius:14px;background:var(--sunk)}
${p} .elo-h{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:11.5px;font-weight:800;color:var(--muted)}
${p} .elo-h span{white-space:nowrap}
${p} .elo-h b{font-size:12.5px;font-weight:900;color:var(--ink);white-space:nowrap}
${p} .elo input{width:100%;accent-color:var(--accent);margin:2px 0;cursor:pointer}
${p} .elo-s{display:flex;flex-wrap:wrap;justify-content:space-between;column-gap:6px;font-size:9.5px;font-weight:800;color:var(--soft)}
${p} .elo-s i{white-space:nowrap}
${p} .elo-s i{font-style:normal}
${p} .cn{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;font-weight:800;color:var(--muted)}
${p} .cn i{width:8px;height:8px;border-radius:50%;background:var(--bad)}
${p} .cn.on i{background:var(--good);box-shadow:0 0 0 3px rgba(34,176,125,.2)}
${p} .st.turn{align-self:center;padding:4px 14px;border-radius:999px;background:var(--accent);color:#fff;box-shadow:0 6px 14px -8px rgba(108,92,231,.9)}
${p} .p2bar{display:none}
${p}.tbl .p2bar{display:flex;align-items:center;gap:8px;padding:5px 16px 5px 6px;border-radius:999px;background:var(--sunk);font-weight:900;font-size:14px;color:var(--ink-2);transform:rotate(180deg)}
${p}.tbl .p2bar.on{background:var(--accent);color:#fff;box-shadow:0 6px 14px -8px rgba(108,92,231,.9)}
${p}.tbl .p2bar .chip{width:22px;height:22px}
${p}.tbl .pc.ai{transform:rotate(180deg)}
@media (max-width:760px){
  ${p} .main{flex-direction:column;align-items:center;gap:12px}
  ${p} .main>canvas{width:min(100%,560px);min-width:0}
  ${p} .side{max-width:none;width:100%;flex-flow:row wrap}
  ${p} .side>*{flex:1 1 100%;min-width:0}
  ${p} .side>.seg[data-k="diff"]{flex-basis:50%}
  ${p} .side>.seg[data-k="side"]{flex-basis:40%}
  ${p} .side>.st{flex:1 1 0;align-self:center}
  ${p} .side>.st.turn{flex:0 1 auto;margin:0 auto}
  ${p} .pcs{flex-direction:row}
  ${p} .pcs .pc{flex:1;min-width:0}
  ${p} .hist{flex:none;min-height:0;max-height:60px}
  ${p} .side>.pcs{order:-6}
  ${p} .side>.st{order:-5}
  ${p} .side>.btns{order:-4}
  ${p} .side>.hist{order:-3}
  ${p} .side>.tools{order:-2}
}
@media (pointer:coarse){${p} .side{gap:6px}${p} .seg{padding:1px}${p} .seg button{min-height:40px}${p} .btns .g-btn{height:40px}}`;

  const MODE_TXT = { CPU: 'vs CPU', '2P': '2 Players', Online: 'Online' };
  function kit(root, api, o) {
    const saved = api.load() || {}, S = o.sides;
    if (matchMedia('(pointer: coarse)').matches) root.classList.add('touch');
    const touch = () => root.classList.contains('touch');
    const segs = [{ key: 'mode', opts: ['CPU', 'Online'], txt: MODE_TXT }, ...(o.elo ? [] : [{ key: 'diff', opts: DIFFS, only: 'CPU' }]), ...(o.segs || [])], opt = {};
    for (const s of segs) opt[s.key] = s.opts.includes(saved[s.key]) ? saved[s.key] : s.key === 'diff' ? 'Normal' : s.opts[0];
    opt.view = 'Fixed';
    if (o.elo) opt.elo = Number.isFinite(saved.elo) ? Math.max(400, Math.min(2400, Math.round(saved.elo / 50) * 50)) : 1200;
    const main = el('div', 'main'), p2 = el('div', 'p2bar', '<i class="chip"></i><b></b>');
    p2.dataset.i18n = main.dataset.i18n = '';
    root.append(p2, main);
    const cv = api.canvas(SZ, SZ, main), cvs = cv.canvas;
    cvs.style.width = '';
    const side = el('div', 'side', segs.map(s => `<div class="seg" data-k="${s.key}"${s.only ? ` data-only="${s.only}"` : ''} role="radiogroup">${s.opts.map(v => `<button role="radio" data-v="${v}"${v === 'Table' ? ' class="tb"' : ''}>${(s.txt && s.txt[v]) || v}</button>`).join('')}</div>`).join('')
      + '<div class="cn" hidden><i></i><span></span></div>'
      + `<div class="pcs">${['ai', 'you'].map(w => `<div class="pc ${w}"><i class="chip"></i><div><b></b><small></small></div><span class="dots"><i></i><i></i><i></i></span></div>`).join('')}</div>`
      + '<div class="st" role="status"></div><div class="hist"></div><div class="btns"><button class="g-btn ghost sm"></button><button class="g-btn sm"></button><button class="g-btn ghost sm" hidden></button><button class="g-btn ghost sm" hidden></button></div>');
    main.append(side);
    if (o.elo) {
      const ew = el('div', 'elo', `<div class="elo-h"><span>AI strength</span><b></b></div><input type="range" min="400" max="2400" step="50" aria-label="AI strength in Elo"><div class="elo-s"><i>400</i><i>Beginner</i><i>Club</i><i>Master</i><i>Hardest</i></div>`);
      ew.dataset.only = 'CPU';
      side.children[0].after(ew);
      const rg = ew.querySelector('input'), lb = ew.querySelector('b');
      const show = () => { lb.textContent = opt.elo + (opt.elo >= 2400 ? ' · ' : ' Elo · ') + o.elo(opt.elo); };
      rg.value = opt.elo; show();
      rg.addEventListener('input', () => { opt.elo = +rg.value; show(); paint(); });
      rg.addEventListener('change', () => { api.save({ ...opt }); api.sfx('tick'); });
      rg.addEventListener('keydown', e => e.stopPropagation());
    }
    const q = s => side.querySelector(s), pc = { ai: q('.pc.ai'), you: q('.pc.you') }, stEl = q('.st'), histEl = q('.hist'), cn = q('.cn'), [b1, b2, b3, b4] = q('.btns').children;
    const N = { role: null, live: false, round: 0, mine: false, theirs: false, myRe: false, theirRe: false, sure: false, hooked: false };
    let streak = 0, over = false, gen = 0, dirtyF = true, cursor = null, ovUp = false, drag = null, me = 1, toMove = 1, canUndo = false, cur = '';
    const online = () => opt.mode === 'Online';
    const label = s => opt.mode === '2P' ? S[s][0] : s === me ? 'You' : online() ? 'Friend' : 'AI';
    const card = s => s === me ? pc.you : pc.ai;
    const tbl = () => opt.mode === '2P' && opt.view === 'Table' && touch();
    const send = m => api.net.send(m);
    const status = (t, cls) => { stEl.textContent = t; stEl.className = 'st' + (cls ? ' ' + cls : ''); };
    const turn = (s, think) => { pc.you.classList.toggle('on', s === me); pc.ai.classList.toggle('on', s === -me); pc.ai.classList.toggle('think', !!think); };
    const conn = () => { const on = !!N.role && api.net.connected; cn.classList.toggle('on', on); cn.lastChild.textContent = on ? 'Connected' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '') : N.role ? 'Connection lost' : 'Not connected'; };
    const paint = () => {
      side.querySelectorAll('.elo').forEach(sg => { sg.hidden = sg.dataset.only !== opt.mode; });
      side.querySelectorAll('.seg').forEach(sg => {
        sg.hidden = !!sg.dataset.only && sg.dataset.only !== opt.mode;
        sg.querySelectorAll('button').forEach(bt => { const on = opt[sg.dataset.k] === bt.dataset.v; bt.classList.toggle('on', on); bt.setAttribute('aria-checked', String(on)); });
      });
      pc.you.querySelector('b').textContent = label(me);
      pc.ai.querySelector('b').textContent = opt.mode === 'CPU' ? 'AI · ' + (o.elo ? opt.elo : opt.diff) : label(-me);
      pc.you.firstChild.style.background = S[me][1]; pc.ai.firstChild.style.background = S[-me][1]; p2.firstChild.style.background = S[-1][1];
      cn.hidden = !online();
      if (online()) conn();
      root.classList.toggle('tbl', tbl());
    };
    function btns() {
      let a, b;
      if (!online()) { a = ['Undo', 'undo', !canUndo || over]; b = ['New game', 'new']; }
      else if (!N.live) { a = ['vs CPU', 'leave']; b = ['New room', 'room']; }
      else if (over) { a = ['Leave', 'leave']; b = [N.myRe ? 'Waiting…' : 'Rematch', 're', N.myRe]; }
      else if (N.theirs) { a = ['Decline', 'dec']; b = ['Accept draw', 'acc']; }
      else { a = N.role === 'host' && !o.ply() ? ['Swap sides', 'swap'] : [N.mine ? 'Draw offered' : 'Offer draw', 'offer', N.mine]; b = [N.sure ? 'Tap to confirm' : 'Resign', 'resign']; }
      const cp = !online() && !!o.offer, st = !o.started() || over;
      [[b1, a], [b2, b], ...(cp ? [[b3, [N.sure ? 'Sure?' : 'Resign', 'resign0', st]], [b4, ['Offer draw', 'draw0', st]]] : [])].forEach(([bt, [t, act, dis]]) => { bt.textContent = t; bt.dataset.b = act; bt.disabled = !!dis; });
      b3.hidden = b4.hidden = !cp;
    }
    function turnTo(s, note) {
      toMove = s;
      if (opt.mode === 'CPU' && s !== me) { o.ai(); btns(); return; }
      turn(s);
      const nt = note ? ' · ' + note : '';
      if (opt.mode === 'CPU') status('Your move' + nt, note ? 'warn' : '');
      else if (online()) status(!N.live ? 'Not connected' : s === me ? 'Your move' + nt : 'Waiting for your friend…', N.live && s === me ? 'turn' : '');
      else {
        const t = tbl();
        if (t && s === -1) status(S[-1][0] + ' to move'); else status((t ? 'Your move' : S[s][0] + ' to move') + nt, 'turn');
        p2.lastChild.textContent = s === -1 ? 'Your move' + nt : S[1][0] + ' to move';
        p2.classList.toggle('on', s === -1);
        if (o.flip) { if (opt.view !== 'Flip') o.flip(false); else api.timeout(() => { if (opt.mode === '2P' && opt.view === 'Flip') o.flip(toMove === -1); }, 450); }
      }
      btns();
    }
    function end(w, why, stats) {
      if (over) return;
      over = true; gen++; drag = null; N.mine = N.theirs = N.sure = false;
      const md = opt.mode, res = !w ? 'draw' : md === '2P' ? 'two' : w === me ? 'win' : 'loss', who = w ? (res === 'two' ? S[w][0] : label(w)) : '';
      if (o.ended) o.ended(w, why);
      let best = false;
      if (md === 'CPU') { if (res === 'win') { streak++; best = api.submit(streak); } else if (res === 'loss') streak = 0; api.score(streak); }
      turn(null); p2.classList.remove('on');
      status((res === 'win' ? 'You win' : res === 'draw' ? 'Draw' : who + ' wins') + ' · ' + why, res === 'win' ? 'win' : res === 'loss' ? 'loss' : '');
      p2.lastChild.textContent = res === 'draw' ? 'Draw' : who + ' wins';
      btns();
      api.timeout(() => api.sfx(res === 'loss' ? 'lose' : res === 'draw' ? 'pop' : 'win'), 200);
      const g = gen;
      api.timeout(() => {
        if (g !== gen) return;
        ovUp = true;
        api.overlay({
          kicker: best ? 'New best!' : res === 'win' ? 'Victory' : res === 'loss' ? 'Defeat' : res === 'two' ? '2 Players' : 'Draw',
          title: res === 'win' ? 'You win!' : res === 'loss' ? (md === 'CPU' ? 'AI wins' : 'Your friend wins') : res === 'two' ? who + ' wins!' : 'Draw game',
          text: why.split(' · ').map(s => tr(s)).join(' · ') + '.' + (md !== 'CPU' ? '' : ' ' + (res === 'win' ? tr('Win streak: {n}.', { n: tr(winsFmt(streak)) }) : res === 'loss' ? tr('Your win streak resets.') : tr('Your win streak is safe.'))),
          stats: md === 'CPU' ? [...stats, ['Streak', streak]] : stats,
          button: md === 'Online' ? 'Rematch' : 'Play again', onAction: () => { ovUp = false; if (online()) rematch(); else newGame(); },
          secondary: 'View board', onSecondary: () => { ovUp = false; }
        });
      }, 1300);
    }
    function newGame(m) {
      if (cur === 'CPU' && !over && o.started()) { if (streak) api.toast('Resigned · streak reset'); streak = 0; }
      cur = opt.mode; over = false; gen++; drag = null; ovUp = false;
      api.hideOverlay();
      me = m != null ? m : opt.mode === 'CPU' && o.cpuSide ? o.cpuSide() : 1;
      N.mine = N.theirs = N.myRe = N.theirRe = N.sure = false;
      api.score(opt.mode === 'CPU' ? streak : '—');
      paint();
      if (o.flip) o.flip(opt.mode !== '2P' && me === -1);
      o.newGame(me);
      dirtyF = true;
    }
    function setMode(m) {
      const prev = opt.mode;
      if (prev === 'Online') { N.role = null; N.live = false; api.net.close(); }
      opt.mode = m; api.save({ ...opt });
      if (m === 'Online') goOnline(prev); else newGame();
    }
    async function goOnline(prev) {
      if (!N.hooked) hookNet();
      N.role = null; N.live = false; N.round = 0;
      newGame(1);
      const role = await api.net.lobby({ title: 'Play ' + o.title + ' online' });
      if (!api.alive || !online()) return;
      if (!role) return setMode(prev && prev !== 'Online' ? prev : 'CPU');
      N.role = role; paint();
      status(role === 'host' ? 'Your friend joined · starting…' : 'Connected · waiting for the host…');
      if (role === 'guest') send({ t: 'hi' });
    }
    function hookNet() {
      N.hooked = true;
      api.net.on('data', onData);
      api.net.on('close', () => {
        if (!online() || !N.role) return;
        N.role = null; N.live = false; over = true; gen++; drag = null; ovUp = true;
        turn(null); status('Your friend left', 'loss'); btns(); paint(); api.sfx('lose');
        api.overlay({ kicker: 'Online', title: 'Your friend left', text: 'The connection to your friend was lost.', button: 'New room', onAction: () => { ovUp = false; goOnline('CPU'); }, secondary: 'Play vs CPU', onSecondary: () => { ovUp = false; setMode('CPU'); } });
      });
      api.interval(() => { if (online()) conn(); }, 1000);
    }
    const sync = () => ({ t: 'sync', r: N.round, me: -me, ms: o.list(), x: o.extra ? o.extra() : null });
    function startRound() {
      N.round++; N.live = true;
      const hs = N.round % 2 ? 1 : -1;
      send({ t: 'new', r: N.round, me: -hs, x: o.extra ? o.extra() : null });
      newGame(hs);
    }
    function rematch() {
      if (!online() || !N.live || !over || N.myRe) return;
      N.myRe = true; send({ t: 're' });
      if (N.role === 'host' && N.theirRe) return startRound();
      status(N.theirRe ? 'Starting…' : 'Waiting for your friend…'); btns();
    }
    function onData(d) {
      if (!online() || !N.role || !d) return;
      const host = N.role === 'host';
      if (d.t === 'hi') { if (host) { if (N.live) send(sync()); else startRound(); } }
      else if (d.t === 'new' || d.t === 'sync') { if (!host) { N.round = d.r; N.live = true; if (o.sync) o.sync(d.x, 0); newGame(d.me); if (d.ms) o.load(d.ms); if (o.sync) o.sync(d.x, 1); } }
      else if (d.t === 'sync?') { if (host) send(sync()); }
      else if (d.t === 'mv') { if (d.r === N.round && N.live && !over && !o.remote(d.n, d.m, d)) send(host ? sync() : { t: 'sync?' }); }
      else if (d.t === 'resign') { if (N.live) end(me, 'Your friend resigned'); }
      else if (d.t === 'draw?') { if (N.live && !over) { N.theirs = true; status('Your friend offers a draw', 'warn'); api.sfx('pop'); btns(); } }
      else if (d.t === 'draw-') { if (N.mine && !over) { N.mine = false; api.toast('Draw declined'); btns(); } }
      else if (d.t === 'draw!') { if (host && N.mine && !over) { send({ t: 'end', w: 0, why: 'Draw agreed' }); end(0, 'Draw agreed'); } }
      else if (d.t === 'end') { if (!host) end(d.w, d.why); }
      else if (d.t === 're') { if (N.live) N.theirRe = true; if (N.live && over) { if (host && N.myRe) startRound(); else { status(N.myRe ? 'Starting…' : 'Your friend wants a rematch', 'turn'); api.sfx('pop'); btns(); } } }
      else if (o.data && d.r === N.round && N.live) o.data(d, host);
    }
    const undo = () => { if (!online() && canUndo && !over && !ovUp) o.undo(); };
    function act(a) {
      if (a === 'undo') undo();
      else if (a === 'new') newGame();
      else if (a === 'resign0') {
        if (over) return;
        if (!N.sure) { N.sure = true; btns(); const g = gen; api.timeout(() => { if (g === gen && N.sure) { N.sure = false; btns(); } }, 2500); return; }
        end(-me, 'You resigned', o.stats());
      }
      else if (a === 'draw0') {
        if (over) return;
        const why = o.offer();
        if (why) { api.toast(why); api.sfx('bad'); } else end(0, 'Draw agreed', o.stats());
      }
      else if (a === 'room') goOnline('CPU');
      else if (a === 'leave') setMode('CPU');
      else if (a === 're') rematch();
      else if (!N.live || over) return;
      else if (a === 'swap') { if (N.role === 'host' && !o.ply()) startRound(); }
      else if (a === 'offer') { N.mine = true; send({ t: 'draw?' }); api.toast('Draw offered'); btns(); }
      else if (a === 'dec') { N.theirs = false; send({ t: 'draw-' }); turnTo(toMove); }
      else if (a === 'acc') { N.theirs = false; if (N.role === 'host') { send({ t: 'end', w: 0, why: 'Draw agreed' }); end(0, 'Draw agreed'); } else { send({ t: 'draw!' }); status('Draw accepted…'); btns(); } }
      else if (a === 'resign') {
        if (!N.sure) { N.sure = true; btns(); const g = gen; api.timeout(() => { if (g === gen && N.sure) { N.sure = false; btns(); } }, 2500); return; }
        send({ t: 'resign' }); end(-me, 'You resigned');
      }
    }
    root.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch()) { root.classList.add('touch'); paint(); } }, true);
    side.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    side.addEventListener('click', e => {
      const bt = e.target.closest('button');
      if (!bt) return;
      if (bt.dataset.b) return act(bt.dataset.b);
      const key = bt.parentNode.dataset.k;
      if (!key || opt[key] === bt.dataset.v) return;
      api.sfx('tick');
      if (key === 'mode') return setMode(bt.dataset.v);
      opt[key] = bt.dataset.v;
      api.save({ ...opt }); paint();
      if (o.keep && o.keep.includes(key)) { if (o.onOpt) o.onOpt(key); }
      else if (key !== 'diff') newGame();
    });
    const cellAt = (x, y) => { const c = Math.floor((x - FR) / SQ), r = Math.floor((y - FR) / SQ); return c >= 0 && c < 8 && r >= 0 && r < 8 ? { c, r } : null; };
    cvs.addEventListener('pointerdown', e => {
      if (e.button > 0 || ovUp || !e.isPrimary) return;
      e.preventDefault();
      cursor = null;
      const p = cv.toLocal(e), cell = cellAt(p.x, p.y), r = o.down(cell);
      drag = r && cell ? { id: e.pointerId, cell, x: p.x, y: p.y, x0: p.x, y0: p.y, moved: false, again: r === 2 } : null;
      if (drag) try { cvs.setPointerCapture(e.pointerId); } catch (_) {   }
      dirtyF = true;
    });
    cvs.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const p = cv.toLocal(e);
      drag.x = p.x; drag.y = p.y;
      if (!drag.moved && Math.hypot(p.x - drag.x0, p.y - drag.y0) > 7) drag.moved = true;
      if (drag.moved) dirtyF = true;
    });
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag, p = cv.toLocal(e);
      drag = null;
      if (e.type === 'pointerup') {
        if (d.moved) o.drop(cellAt(p.x, p.y), d);
        else if (d.again) o.down(null);
      } else if (d.moved) o.drop(null, d);
      dirtyF = true;
    };
    cvs.addEventListener('pointerup', up);
    cvs.addEventListener('pointercancel', up);
    cvs.addEventListener('contextmenu', e => e.preventDefault());
    api.on(window, 'keydown', e => {
      if (ovUp || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (dir) {
        e.preventDefault();
        cursor = cursor ? { c: Math.max(0, Math.min(7, cursor.c + dir[0])), r: Math.max(0, Math.min(7, cursor.r + dir[1])) } : { c: 4, r: 5 };
        dirtyF = true;
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        if (!cursor || e.repeat) return;
        e.preventDefault();
        o.down(cursor); dirtyF = true;
      } else if (e.code === 'KeyU' && !e.repeat) undo();
      else if (e.code === 'KeyN' && !e.repeat && !online()) newGame();
    });
    api.loop(() => { if (dirtyF || o.busy()) { dirtyF = false; o.draw(); } });
    const k = {
      ctx: cv.ctx, opt, turnTo, end, status, turn, label,
      get over() { return over; }, get drag() { return drag; }, get me() { return me; }, get mode() { return opt.mode; }, get role() { return N.role; }, get round() { return N.round; }, get live() { return N.live; },
      restart: () => newGame(), send, paint,
      local: s => opt.mode === '2P' || (s === me && (opt.mode === 'CPU' || N.live)),
      has(s) { const l = label(s); return l === 'You' ? 'You have' : (l === 'AI' ? 'The AI' : l === 'Friend' ? 'Your friend' : l) + ' has'; },
      moved(n, m, remote, x) { if (online() && N.live && (!remote || N.role === 'host')) send({ t: 'mv', r: N.round, n, m, ...(x || {}) }); },
      dirty() { dirtyF = true; },
      bump() { gen++; },
      later(fn, ms) { const g = gen; api.timeout(() => { if (g === gen && !over) fn(); }, ms); },
      info(s, html) { card(s).querySelector('small').innerHTML = html; },
      setUndo(v) { canUndo = !!v; btns(); },
      hist(list, at) {
        let h = '';
        const c = at == null ? list.length - 1 : at;
        for (let i = 0; i < list.length; i += 2) h += `<p><em>${i / 2 + 1}.</em><span data-i="${i}"${i === c ? ' class="cur"' : ''}>${list[i]}</span><span data-i="${i + 1}"${i + 1 === c ? ' class="cur"' : ''}>${list[i + 1] || ''}</span></p>`;
        histEl.innerHTML = h || '<p class="none">No moves yet</p>';
        const ce = histEl.querySelector('.cur');
        if (at == null || !ce) histEl.scrollTop = histEl.scrollHeight;
        else if (ce.offsetTop < histEl.scrollTop || ce.offsetTop > histEl.scrollTop + histEl.clientHeight - 20) histEl.scrollTop = ce.offsetTop - histEl.clientHeight / 2;
      },
      drawCursor() {
        if (!cursor) return;
        const c = cv.ctx;
        c.save(); c.lineWidth = 4; c.strokeStyle = '#6c5ce7'; c.shadowColor = 'rgba(108,92,231,.7)'; c.shadowBlur = 10;
        rr(c, FR + cursor.c * SQ + 3, FR + cursor.r * SQ + 3, SQ - 6, SQ - 6, 9); c.stroke(); c.restore();
      },
      shade(x, y, col) { cv.ctx.fillStyle = col; cv.ctx.fillRect(x, y, SQ, SQ); },
      dot(x, y, cap) {
        const c = cv.ctx;
        if (cap) { c.lineWidth = 5; c.strokeStyle = 'rgba(20,16,10,.32)'; c.beginPath(); c.arc(x + SQ / 2, y + SQ / 2, SQ / 2 - 5, 0, 7); c.stroke(); }
        else { c.fillStyle = 'rgba(20,16,10,.28)'; c.beginPath(); c.arc(x + SQ / 2, y + SQ / 2, SQ * .15, 0, 7); c.fill(); }
      },
      start() { if (api.net.invite || online()) { opt.mode = 'Online'; goOnline('CPU'); } else newGame(); }
    };
    return k;
  }

  const CK_AI = { Easy: { depth: 2, minDepth: 2, time: 300, noise: 70, blunder: .1 }, Normal: { depth: 5, minDepth: 4, time: 300, cap: 300, noise: 10 }, Hard: { depth: 30, minDepth: 6, time: 300, cap: 320 } };
  const CK_SRC = () => 'const INF=1e9,WIN=100000,now=()=>performance.now(),CK_DR=[-1,-1,1,1],CK_DC=[-1,1,-1,1],rng=' + rng.toString() + ';' + deepen.toString() + checkersEngine.toString() + 'const E=checkersEngine();onmessage=e=>{const d=e.data;E.restore(d.s);const m=E.think2(d.ms);postMessage({id:d.id,m:m?m.path.join("."):""});};';
  function mountCheckers(root, api) {
    const E = checkersEngine(), d = dprOf();
    const spr = { 1: checkerSprite(true, false, SQ * d * 1.2), 2: checkerSprite(true, true, SQ * d * 1.2), '-1': checkerSprite(false, false, SQ * d * 1.2), '-2': checkerSprite(false, true, SQ * d * 1.2) };
    const tex = frameTex(23, woodSquares(['#ecd7a8', ['#d2b47c', '#f8e9c8', '#c19f63']], ['#2e6a47', ['#1f5136', '#3d8059', '#173f29']]));
    let hist = [], sel = -1, cands = [], anims = [], last = null, thinking = false, forced = [], all = [], flip = false, aiTok = 0;
    const mind = brain(CK_SRC);
    const k = kit(root, api, {
      title: 'Checkers', segs: [{ key: 'side', opts: ['Red', 'White'], only: 'CPU', txt: { Red: 'Play Red', White: 'Play White' } }], cpuSide: () => k.opt.side === 'White' ? -1 : 1, sides: { 1: ['Red', 'radial-gradient(circle at 35% 30%,#ff9a86,#de3b33 55%,#7c1a14)'], '-1': ['White', 'radial-gradient(circle at 35% 30%,#fff,#f2e8d0 55%,#a89470)'] },
      flip: f => { if (flip !== f) { flip = f; k.dirty(); } },
      newGame, undo, draw, down, drop, remote, load, ai: aiTurn, ply: () => hist.length, list: () => hist.map(h => h.enc),
      busy: () => anims.length > 0 || forced.length > 0, started: () => hist.some(h => h.by === k.me)
    });
    const ctx = k.ctx, hide = new Uint8Array(64);
    const X = i => FR + (flip ? 7 - (i & 7) : i & 7) * SQ, Y = i => FR + (flip ? 7 - (i >> 3) : i >> 3) * SQ;
    const at = cell => flip ? (7 - cell.r) * 8 + 7 - cell.c : cell.r * 8 + cell.c;
    const myTurn = () => !k.over && !thinking && k.local(E.side);

    function newGame() {
      E.reset(); aiTok++;
      hist = []; sel = -1; cands = []; anims = []; last = null; thinking = false;
      k.turnTo(E.side, k.mode === 'CPU' ? 'you play ' + (k.me === 1 ? 'Red' : 'White') : '');
      refresh();
    }
    function refresh() {
      k.hist(hist.map(h => h.txt));
      const tally = s => { let n = 0, kg = 0; for (let i = 0; i < 64; i++) if (E.at(i) * s > 0) { n++; if (Math.abs(E.at(i)) === 2) kg++; } return `${n} piece${n === 1 ? '' : 's'}${kg ? ` · ${kg} king${kg === 1 ? '' : 's'}` : ''}`; };
      k.info(1, tally(1)); k.info(-1, tally(-1));
      all = myTurn() ? E.moves() : [];
      forced = all.length && all[0].caps.length ? [...new Set(all.map(m => m.path[0]))] : [];
      k.setUndo(k.mode === '2P' ? hist.length > 0 : hist.some(h => h.by === k.me));
      k.dirty();
    }
    function aiTurn() {
      thinking = true; k.turn(-k.me, true); k.status('AI is thinking…');
      if (k.opt.diff === 'Hardest') {
        const tok = ++aiTok, t0 = now(), s0 = E.snap();
        mind.ask({ s: s0, ms: 1400 }, () => { const m = tok === aiTok ? E.think2(350) : null; return m ? m.path.join('.') : ''; }, enc => api.timeout(() => {
          if (tok !== aiTok || !thinking || k.over) return;
          const m = E.moves().find(x => x.path.join('.') === enc) || E.think(CK_AI.Hard);
          thinking = false;
          if (m) play(m, null);
        }, Math.max(0, 420 - (now() - t0))));
        return;
      }
      k.later(() => {
        const m = E.think(CK_AI[k.opt.diff]);
        thinking = false;
        if (m) play(m, null);
      }, 420);
    }
    function play(mv, dr, remote, quiet) {
      const by = E.side, p = E.at(mv.path[0]), capv = mv.caps.map(s => E.at(s)), snap = E.snap(), n = hist.length, enc = mv.path.join('.');
      E.make(mv);
      if (!quiet) {
        const t0 = now(), seg = dr ? 120 : k.local(by) ? 170 : 230;
        const pts = mv.path.map(s => [X(s), Y(s)]);
        if (dr) pts[0] = [dr.x - SQ / 2, dr.y - SQ * .7];
        anims.push({ p, pts, t0, seg, hide: mv.path[mv.path.length - 1], jump: mv.caps.length > 0 });
        mv.caps.forEach((s, i) => anims.unshift({ p: capv[i], x: X(s), y: Y(s), t0: t0 + seg * (i + .55), d: 200, fade: true }));
        api.sfx(mv.caps.length ? 'hit' : 'tap');
        if (Math.abs(E.at(mv.path[mv.path.length - 1])) === 2 && Math.abs(p) === 1) api.timeout(() => api.sfx('good'), seg * (pts.length - 1));
      }
      hist.push({ by, snap, enc, txt: mv.path.map(ckNum).join(mv.caps.length ? 'x' : '-') });
      last = mv.path.slice(); sel = -1; cands = [];
      k.moved(n, enc, remote);
      const ms = E.moves();
      if (!ms.length) k.end(by, k.has(E.side) + ' no moves left', stats());
      else if (E.quiet >= 80) k.end(0, '40 moves without a capture', stats());
      else k.turnTo(E.side, ms[0].caps.length ? 'you must capture' : '');
      refresh();
    }
    function stats() { let a = 0, b = 0; for (let i = 0; i < 64; i++) { if (E.at(i) > 0) a++; else if (E.at(i) < 0) b++; } const me = k.me; return [[k.label(me), me === 1 ? a : b], [k.label(-me), me === 1 ? b : a]]; }
    function remote(n, enc) {
      if (n < hist.length) return hist[n].enc === enc;
      if (n !== hist.length || thinking || k.local(E.side)) return false;
      const mv = E.moves().find(m => m.path.join('.') === enc);
      if (!mv) return false;
      play(mv, null, true);
      return true;
    }
    function load(list) {
      for (const enc of list) { const mv = !k.over && E.moves().find(m => m.path.join('.') === enc); if (!mv) break; play(mv, null, true, true); }
    }
    function undo() {
      const two = k.mode === '2P';
      if (k.over || k.mode === 'Online' || !(two ? hist.length : hist.some(h => h.by === k.me))) return;
      k.bump(); thinking = false; aiTok++;
      let h;
      while (hist.length) { h = hist.pop(); if (two || h.by === k.me) break; }
      E.restore(h.snap);
      last = null; sel = -1; cands = []; anims = [];
      api.sfx('tick');
      k.turnTo(E.side);
      if (!two) k.status('Move taken back');
      refresh();
    }
    function down(cell) {
      if (!cell || !myTurn()) { sel = -1; cands = []; return 0; }
      const sq = at(cell);
      if (sel >= 0) { const c = cands.filter(m => m.path[m.path.length - 1] === sq); if (c.length) { play(c.sort((a, b) => b.caps.length - a.caps.length)[0], null); return 0; } }
      if (E.at(sq) * E.side > 0) {
        const mine = all.filter(m => m.path[0] === sq);
        if (!mine.length) { k.status(forced.length ? 'You must capture · pick a glowing piece' : 'That piece cannot move', 'warn'); api.sfx('bad'); sel = -1; cands = []; return 0; }
        const again = sq === sel;
        sel = sq; cands = mine; api.sfx('tick');
        return again ? 2 : 1;
      }
      sel = -1; cands = [];
      return 0;
    }
    function drop(cell, dr) {
      if (sel < 0 || !myTurn()) return;
      const sq = cell ? at(cell) : -1, c = cands.filter(m => m.path[m.path.length - 1] === sq);
      if (c.length) play(c.sort((a, b) => b.caps.length - a.caps.length)[0], dr);
      else anims.push({ p: E.at(sel), pts: [[dr.x - SQ / 2, dr.y - SQ * .7], [X(sel), Y(sel)]], t0: now(), seg: 150, hide: sel });
    }
    function piece(p, x, y, s, a, lift) {
      const z = SQ * 1.08 * s;
      if (a < 1) ctx.globalAlpha = a;
      ctx.drawImage(spr[p], x + SQ / 2 - z / 2, y + SQ / 2 - z / 2 - (lift || 0), z, z);
      ctx.globalAlpha = 1;
    }
    function draw() {
      const t = now();
      ctx.drawImage(tex, 0, 0, SZ, SZ);
      if (last) for (const s of [last[0], last[last.length - 1]]) k.shade(X(s), Y(s), 'rgba(255,214,70,.3)');
      if (sel >= 0) k.shade(X(sel), Y(sel), 'rgba(140,220,110,.4)');
      if (forced.length && sel < 0) {
        const a = .55 + Math.sin(t / 200) * .3;
        ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,214,64,${a})`;
        for (const s of forced) { ctx.beginPath(); ctx.arc(X(s) + SQ / 2, Y(s) + SQ / 2, SQ * .46, 0, 7); ctx.stroke(); }
      }
      const dg = k.drag && k.drag.moved && sel >= 0 ? k.drag : null;
      hide.fill(0);
      for (const a of anims) if (a.hide != null) hide[a.hide] = 1;
      if (dg) hide[sel] = 1;
      for (let i = 0; i < 64; i++) { const p = E.at(i); if (p && !hide[i]) piece(p, X(i), Y(i), 1, 1); }
      if (dg) piece(E.at(sel), X(sel), Y(sel), 1, .3);
      for (const m of cands) {
        if (m.caps.length) {
          ctx.save(); ctx.setLineDash([3, 7]); ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,240,200,.75)';
          ctx.beginPath(); m.path.forEach((s, i) => { const px = X(s) + SQ / 2, py = Y(s) + SQ / 2; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke(); ctx.restore();
        }
        const e = m.path[m.path.length - 1];
        ctx.fillStyle = 'rgba(255,240,200,.55)'; ctx.beginPath(); ctx.arc(X(e) + SQ / 2, Y(e) + SQ / 2, SQ * .16, 0, 7); ctx.fill();
      }
      let done = 0;
      for (const a of anims) {
        if (a.fade) { const u = clamp01((t - a.t0) / a.d); piece(a.p, a.x, a.y, 1 + u * .15, 1 - u); if (u >= 1) { a.done = 1; done++; } continue; }
        const n = a.pts.length - 1, u = clamp01((t - a.t0) / (a.seg * n)), f = Math.min(n - 1e-9, u * n), i = Math.floor(f), e = easeIO(f - i);
        const [x0, y0] = a.pts[i], [x1, y1] = a.pts[i + 1];
        piece(a.p, x0 + (x1 - x0) * e, y0 + (y1 - y0) * e, 1 + Math.sin(e * Math.PI) * (a.jump ? .14 : .05), 1, a.jump ? Math.sin(e * Math.PI) * 10 : 0);
        if (u >= 1) { a.done = 1; done++; }
      }
      if (done) anims = anims.filter(a => !a.done);
      if (dg) piece(E.at(sel), dg.x - SQ / 2, dg.y - SQ * .7, 1.12, 1);
      k.drawCursor();
    }
    k.start();
    return { destroy() { aiTok++; mind.kill(); } };
  }
  Ameplay.register({
    id: 'checkers',
    title: 'Checkers',
    category: 'Board',
    blurb: 'Jump, chain captures and crown kings against a crafty AI.',
    help: HELP,
    better: 'high',
    format: winsFmt,
    width: 760,
    engine: { checkersEngine },
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="32" cy="44" rx="20" ry="8"/><path d="M12 44v-7M52 44v-7"/><ellipse cx="32" cy="36" rx="20" ry="8"/><path d="M24 35l-2-11 6 5 4-8 4 8 6-5-2 11z"/></svg>',
    css: kitCss('.gm-checkers'),
    mount: mountCheckers
  });
})();

