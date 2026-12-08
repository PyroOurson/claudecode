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

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function grain(x, X, Y, W, H, base, lines, rand, vert, density) {
    x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip();
    x.fillStyle = base; x.fillRect(X, Y, W, H);
    const L = vert ? H : W, Tk = vert ? W : H, n = Math.round(Tk / (density || 1.5));
    for (let i = 0; i < n; i++) {
      const off = rand() * Tk, amp = .5 + rand() * 2.6, fq = .008 + rand() * .03, ph = rand() * 7;
      x.strokeStyle = lines[rand() * lines.length | 0];
      x.globalAlpha = .05 + rand() * .2; x.lineWidth = .35 + rand() * 1.5;
      x.beginPath();
      for (let a = -6; a <= L + 6; a += 6) {
        const q = off + Math.sin(a * fq + ph) * amp + Math.sin(a * fq * 3.1 + ph * 2) * amp * .35;
        if (vert) { if (a === -6) x.moveTo(X + q, Y + a); else x.lineTo(X + q, Y + a); }
        else if (a === -6) x.moveTo(X + a, Y + q); else x.lineTo(X + a, Y + q);
      }
      x.stroke();
    }
    x.restore();
  }
  function shadowEll(x, cx, cy, rx, ry, a) {
    x.save(); x.translate(cx, cy); x.scale(1, ry / rx);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.6, `rgba(0,0,0,${a * .5})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore();
  }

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
  const GO_EMPTY = 0, GO_B = 1, GO_W = 2, GO_WALL = 3;
  function goEngine() {
    const EMPTY = 0, BLK = 1, WHT = 2, WALL = 3;
    let seed = (Math.random() * 4294967296) >>> 0 || 1;
    const rnd = () => { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
    const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const PAT = new Uint8Array(65536);
    (() => {
      const src = [['XOX', '...', '???'], ['XO.', '...', '?.?'], ['XO?', 'X..', 'x.?'], ['XOO', '...', '?.?'], ['XO?', 'O.o', '?o?'], ['XO?', 'O.X', '???'], ['?X?', 'O.O', 'ooo'], ['OX?', 'o.O', '???'], ['X.?', 'O.?', '###'], ['OX?', 'X.O', '###'], ['?X?', 'x.O', '###'], ['?XO', 'x.x', '###'], ['?OX', 'X.O', '###']];
      const cells = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]], forms = [];
      for (const p of src) for (let s = 0; s < 8; s++) {
        const q = cells.map(([r, c]) => {
          let y = r - 1, x = c - 1;
          for (let k = 0; k < (s & 3); k++) { const ty = x; x = -y; y = ty; }
          if (s & 4) x = -x;
          return p[y + 1][x + 1];
        });
        forms.push(q, q.map(ch => ({ X: 'O', O: 'X', x: 'o', o: 'x' }[ch] || ch)));
      }
      const ok = (ch, v) => ch === '?' || (ch === '.' ? v === 0 : ch === '#' ? v === 3 : ch === 'X' ? v === 1 : ch === 'O' ? v === 2 : ch === 'x' ? v === 0 || v === 2 : ch === 'o' ? v === 0 || v === 1 : false);
      for (let code = 0; code < 65536; code++) {
        for (const q of forms) {
          let m = true;
          for (let k = 0; k < 8 && m; k++) if (!ok(q[k], (code >> (k * 2)) & 3)) m = false;
          if (m) { PAT[code] = 1; break; }
        }
      }
    })();

    function Pos(n) {
      const w = n + 2, S = w * w, D = [1, -1, w, -w], G = [w + 1, w - 1, 1 - w, -w - 1];
      const b = new Uint8Array(S), mS = new Int32Array(S), mL = new Int32Array(S), stk = new Int32Array(S), gp = new Int32Array(S);
      const el = new Int32Array(n * n), ep = new Int32Array(S).fill(-1), pts = new Int32Array(n * n);
      const seq = new Int32Array(n * n * 4 + 16), cand = new Int32Array(16), gb = new Int32Array(32), mk = new Int32Array(S), N8 = [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
      let st = 0, gn = 0, lastLib = -1, mst = 0;
      for (let r = 0, i = 0; r < n; r++) for (let c = 0; c < n; c++) pts[i++] = (r + 1) * w + c + 1;
      const P = { n, w, S, b, el, ep, pts, seq, ne: 0, ko: -1, last: -1, turn: BLK, caps: [0, 0, 0], num: 0, passes: 0, rec: null, sn: 0, log: false };
      P.pt = (r, c) => (r + 1) * w + c + 1;
      P.row = p => Math.floor(p / w) - 1;
      P.col = p => p % w - 1;
      P.reset = () => {
        b.fill(WALL); ep.fill(-1); P.ne = 0;
        for (let i = 0; i < pts.length; i++) { const p = pts[i]; b[p] = EMPTY; el[P.ne] = p; ep[p] = P.ne++; }
        P.ko = -1; P.last = -1; P.turn = BLK; P.caps = [0, 0, 0]; P.num = 0; P.passes = 0; P.sn = 0;
      };
      P.put = (p, c) => {
        if (b[p] !== EMPTY) return;
        b[p] = c;
        const i = ep[p], q = el[--P.ne];
        el[i] = q; ep[q] = i; ep[p] = -1;
      };
      P.copyFrom = o => {
        b.set(o.b); el.set(o.el); ep.set(o.ep);
        P.ne = o.ne; P.ko = o.ko; P.last = o.last; P.turn = o.turn; P.caps = o.caps.slice(); P.num = o.num; P.passes = o.passes; P.sn = 0;
      };
      P.key = () => b.join('');
      const groupInfo = (p, cap) => {
        const c = b[p];
        st++;
        let sp = 0, lib = 0;
        gn = 0;
        stk[sp++] = p; mS[p] = st;
        while (sp) {
          const q = stk[--sp];
          gp[gn++] = q;
          for (let k = 0; k < 4; k++) {
            const r = q + D[k], v = b[r];
            if (v === EMPTY) { if (mL[r] !== st) { mL[r] = st; lib++; lastLib = r; } }
            else if (v === c && mS[r] !== st) { mS[r] = st; stk[sp++] = r; }
          }
          if (cap && lib >= cap) break;
        }
        return lib;
      };
      P.libs = p => groupInfo(p, 0);
      P.group = p => { groupInfo(p, 0); return Array.from(gp.subarray(0, gn)); };
      P.lastLib = () => lastLib;
      const play = (p, c) => {
        if (b[p] !== EMPTY || p === P.ko) return false;
        const e = 3 - c;
        let cap = 0, cp = -1;
        b[p] = c;
        for (let k = 0; k < 4; k++) {
          const r = p + D[k];
          if (b[r] === e && groupInfo(r, 1) === 0) {
            cap += gn; cp = r;
            for (let i = 0; i < gn; i++) {
              const q = gp[i];
              b[q] = EMPTY; el[P.ne] = q; ep[q] = P.ne++;
              if (P.rec) P.rec.push(q);
            }
          }
        }
        let ec = 0, fr = 0;
        for (let k = 0; k < 4; k++) { const v = b[p + D[k]]; if (v === EMPTY) ec++; else if (v === c) fr++; }
        if (ec === 0 && (!fr || groupInfo(p, 1) === 0)) { b[p] = EMPTY; return false; }
        const i = ep[p], q = el[--P.ne];
        el[i] = q; ep[q] = i; ep[p] = -1;
        P.ko = cap === 1 && fr === 0 && ec === 1 ? cp : -1;
        P.caps[c] += cap; P.turn = e; P.last = p; P.num++; P.passes = 0;
        if (P.sn < seq.length) seq[P.sn++] = (p << 2) | c;
        return true;
      };
      const pass = () => {
        if (P.sn < seq.length) seq[P.sn++] = P.turn;
        P.turn = 3 - P.turn; P.ko = -1; P.last = -1; P.num++; P.passes++;
      };
      P.play = play; P.pass = pass;
      const isEye = (p, c) => {
        for (let k = 0; k < 4; k++) { const v = b[p + D[k]]; if (v !== c && v !== WALL) return false; }
        let bad = 0;
        for (let k = 0; k < 4; k++) { const v = b[p + G[k]]; if (v === WALL) bad++; else if (v === 3 - c) bad++; }
        return bad < 2;
      };
      P.isEye = isEye;
      P.legal = (p, c) => {
        if (b[p] !== EMPTY || p === P.ko) return false;
        for (let k = 0; k < 4; k++) { if (b[p + D[k]] === EMPTY) return true; }
        b[p] = c;
        let ok = false;
        for (let k = 0; k < 4 && !ok; k++) { const r = p + D[k]; if (b[r] === 3 - c && groupInfo(r, 1) === 0) ok = true; }
        if (!ok) ok = groupInfo(p, 1) > 0;
        b[p] = EMPTY;
        return ok;
      };
      const atari = r => {
        let e = 0;
        for (let k = 0; k < 4; k++) if (b[r + D[k]] === EMPTY && ++e > 1) return false;
        return groupInfo(r, 2) === 1;
      };
      const pcode = q => { let c = 0; for (let k = 0; k < 8; k++) c |= b[q + N8[k]] << (k << 1); return c; };
      const selfAtari = (q, c) => {
        const e = 3 - c;
        let ec = 0;
        for (let k = 0; k < 4; k++) if (b[q + D[k]] === EMPTY && ++ec >= 2) return 0;
        for (let k = 0; k < 4; k++) { const r = q + D[k]; if (b[r] === e && groupInfo(r, 2) === 1) return 0; }
        b[q] = c;
        const l = groupInfo(q, 2), sz = gn;
        b[q] = EMPTY;
        return l < 2 ? sz : 0;
      };
      P.selfAtari = selfAtari;
      const policy = () => {
        const c = P.turn, e = 3 - c, l = P.last;
        if (l >= 0) {
          let nc = 0;
          if (atari(l)) cand[nc++] = lastLib;
          for (let k = 0; k < 4; k++) {
            const r = l + D[k], v = b[r];
            if (v === e) { if (atari(r)) cand[nc++] = lastLib; }
            else if (v === c && atari(r)) {
              const q = lastLib;
              if (!selfAtari(q, c)) cand[nc++] = q;
              groupInfo(r, 0);
              const gs = gn > 32 ? 32 : gn;
              for (let j = 0; j < gs; j++) gb[j] = gp[j];
              for (let j = 0; j < gs && nc < 14; j++) for (let h = 0; h < 4 && nc < 14; h++) { const u = gb[j] + D[h]; if (b[u] === e && atari(u)) cand[nc++] = lastLib; }
            }
          }
          if (nc && rnd() < 0.96) {
            const s = (rnd() * nc) | 0;
            for (let t = 0; t < nc; t++) {
              const q = cand[(s + t) % nc];
              if (!isEye(q, c) && play(q, c)) return q;
            }
          }
          nc = 0;
          for (let k = 0; k < 8; k++) { const q = l + N8[k]; if (b[q] === EMPTY && q !== P.ko && PAT[pcode(q)]) cand[nc++] = q; }
          if (nc && rnd() < 0.9) {
            const s = (rnd() * nc) | 0;
            for (let t = 0; t < nc; t++) {
              const q = cand[(s + t) % nc];
              if (!selfAtari(q, c) && play(q, c)) return q;
            }
          }
        }
        const ne = P.ne;
        if (!ne) return -1;
        let i = (rnd() * ne) | 0;
        for (let t = 0; t < ne; t++, i = i + 1 === ne ? 0 : i + 1) {
          const p = el[i];
          if (isEye(p, c)) continue;
          const sa = selfAtari(p, c);
          if (sa > 1 || (sa === 1 && rnd() < 0.6)) continue;
          if (play(p, c)) return p;
        }
        return -1;
      };
      P.prior = (p, c, last, early) => {
        const e = 3 - c, r = P.row(p), cl = P.col(p), d = Math.min(r, cl, n - 1 - r, n - 1 - cl);
        let v = 0.5, cap = 0, save = 0;
        for (let k = 0; k < 4; k++) {
          const q = p + D[k], u = b[q];
          if (u === e && groupInfo(q, 2) === 1) cap += gn;
          else if (u === c && groupInfo(q, 2) === 1) save += gn;
        }
        const sa = selfAtari(p, c);
        if (cap) v = cap > 2 ? 0.85 : 0.76;
        else if (save && !sa) v = save > 2 ? 0.8 : 0.7;
        else if (sa > 1) v = 0.1;
        else if (sa === 1) v = 0.3;
        if (!sa && last >= 0) {
          const dr = Math.abs(P.row(last) - r), dc = Math.abs(P.col(last) - cl);
          if (dr <= 1 && dc <= 1 && PAT[pcode(p)]) v += 0.1;
          else if (dr + dc <= 2) v += 0.03;
        }
        if (!cap && !save) {
          if (d === 0) v -= early ? 0.25 : 0.12;
          else if (d === 1 && early) v -= 0.08;
          else if (early && (d === 2 || d === 3)) v += 0.06;
        }
        return v < 0.03 ? 0.03 : v > 0.95 ? 0.95 : v;
      };
      P.policy = policy;
      const area = own => {
        st++;
        let B = 0, Wc = 0;
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i], v = b[p];
          if (v === BLK) { B++; if (own) own[p] = BLK; }
          else if (v === WHT) { Wc++; if (own) own[p] = WHT; }
          else if (mS[p] !== st) {
            let sp = 0, sz = 0, fl = 0;
            stk[sp++] = p; mS[p] = st;
            const first = gn;
            gn = 0;
            while (sp) {
              const q = stk[--sp];
              gp[gn++] = q; sz++;
              for (let k = 0; k < 4; k++) {
                const r = q + D[k], u = b[r];
                if (u === EMPTY) { if (mS[r] !== st) { mS[r] = st; stk[sp++] = r; } }
                else if (u !== WALL) fl |= u;
              }
            }
            if (fl === BLK) B += sz; else if (fl === WHT) Wc += sz;
            if (own) { const o = fl === BLK ? BLK : fl === WHT ? WHT : 0; for (let j = 0; j < gn; j++) own[gp[j]] = o; }
          }
        }
        return B - Wc;
      };
      P.area = area;
      P.playout = maxLen => {
        let ps = 0;
        for (let m = 0; m < maxLen; m++) {
          const p = policy();
          if (p < 0) { pass(); if (++ps >= 2) break; } else ps = 0;
        }
        return area();
      };
      P.mark = () => ++mst;
      P.mk = mk;
      P.init = () => P.reset();
      P.reset();
      return P;
    }

    function nearStone(P, p, rad) {
      const n = P.n, r = P.row(p), c = P.col(p);
      for (let dr = -rad; dr <= rad; dr++) {
        const rr = r + dr;
        if (rr < 0 || rr >= n) continue;
        for (let dc = -rad; dc <= rad; dc++) {
          const cc = c + dc;
          if (cc < 0 || cc >= n) continue;
          if (P.b[P.pt(rr, cc)] === GO_B || P.b[P.pt(rr, cc)] === GO_W) return true;
        }
      }
      return false;
    }

    function bookMove(P) {
      const n = P.n, e = n >= 13 ? 3 : 2, f = n - 1 - e, m = (n - 1) >> 1;
      const L = n === 9 ? [[2, 2], [2, 6], [6, 2], [6, 6], [4, 4]] : [[e, e], [e, f], [f, e], [f, f], [e, e], [e, f], [f, e], [f, f], [m, m]];
      for (let t = 0; t < 12; t++) {
        const [r, c] = L[(rnd() * L.length) | 0], p = P.pt(r, c);
        if (P.b[p] === EMPTY) return p;
      }
      return -2;
    }

    function terrMask(P, c, maxSize) {
      const m = new Uint8Array(P.S), seen = new Uint8Array(P.S), b = P.b, w = P.w;
      for (let i = 0; i < P.pts.length; i++) {
        const p = P.pts[i];
        if (b[p] !== GO_EMPTY || seen[p]) continue;
        const st = [p], reg = [];
        let fl = 0;
        seen[p] = 1;
        while (st.length) {
          const q = st.pop();
          reg.push(q);
          for (const d of [1, -1, w, -w]) {
            const r = q + d, u = b[r];
            if (u === GO_EMPTY) { if (!seen[r]) { seen[r] = 1; st.push(r); } }
            else if (u !== GO_WALL) fl |= u;
          }
        }
        if (fl === c && reg.length <= maxSize) for (const q of reg) m[q] = 1;
      }
      return m;
    }

    function Search(root, o) {
      const EXP = o.exp != null ? o.exp : 0.08, n = root.n, P = Pos(n), me = root.turn, komi = o.komi || 0;
      const sparse = n >= 13;
      const R = { mv: -2, par: null, color: 3 - me, n: 0, w: 0, ch: null, rn: 0, rw: 0, pn: 1, pw: .5 }, PN = 14, early = n * 1.2;
      const maxLen = n * n * 2;
      const passOk = !!o.passOk;
      let playouts = 0, t0 = clock(), done = false, wins = 0;
      const expand = (node, last) => {
        const ch = [];
        const c = P.turn, ne = P.ne, tm = o.japanese ? terrMask(P, c, n * 3) : null;
        for (let i = 0; i < ne; i++) {
          const p = P.el[i];
          if (p === P.ko || P.isEye(p, c) || (tm && tm[p])) continue;
          if (sparse && P.num > 0 && !nearStone(P, p, 2)) continue;
          ch.push({ mv: p, par: node, color: c, n: 0, w: 0, ch: null, rn: 0, rw: 0, pn: PN, pw: PN * P.prior(p, c, last, P.num < early) });
        }
        if (node === R && passOk) ch.push({ mv: -1, par: node, color: c, n: 0, w: 0, ch: null, rn: 0, rw: 0, pn: PN, pw: PN * (o.oppPassed ? .62 : .3) });
        node.ch = ch;
      };
      const select = node => {
        const lg = Math.log(node.n + 2);
        let best = null, bv = -1;
        const ch = node.ch;
        for (let i = 0; i < ch.length; i++) {
          const c = ch[i], n0 = c.n + c.pn;
          const q = (c.w + c.pw) / n0, rq = c.rn ? (c.rw + c.pw) / (c.rn + c.pn) : q, beta = c.rn / (c.rn + n0 + c.rn * n0 / 2500);
          const v = beta * rq + (1 - beta) * q + EXP * Math.sqrt(lg / n0);
          if (v > bv) { bv = v; best = c; }
        }
        return best;
      };
      const iterate = () => {
        P.copyFrom(root);
        let node = R;
        const path = [R];
        while (node.ch && node.ch.length) {
          const c = select(node);
          if (c.mv === -1) P.pass();
          else if (!P.play(c.mv, P.turn)) {
            const i = node.ch.indexOf(c);
            node.ch.splice(i, 1);
            continue;
          }
          node = c; path.push(c);
        }
        if (!node.ch && (node.n >= 5 || node === R) && P.passes < 2) expand(node, P.last);
        const res = P.playout(maxLen) - komi;
        const winner = res > 0 ? BLK : WHT;
        const SN = P.sn, seq = P.seq;
        for (let i = 0; i < path.length; i++) {
          const nd = path[i];
          nd.n++;
          if (winner === nd.color) nd.w++;
          if (nd.ch && i < 14) {
            const mover = 3 - nd.color, stamp = ++rv.s;
            for (let j = i; j < SN; j++) { const v = seq[j]; if (v >= 4 && (v & 3) === mover) rv.m[v >> 2] = stamp; }
            const win = winner === mover;
            for (let k = 0; k < nd.ch.length; k++) { const c = nd.ch[k]; if (c.mv >= 0 && rv.m[c.mv] === stamp) { c.rn++; if (win) c.rw++; } }
          }
        }
        if (winner === me) wins++;
        playouts++;
      };
      const rv = { s: 0, m: new Int32Array(P.S) };
      const settled = () => {
        const ch = R.ch;
        if (!o.early || !ch || playouts < 1500) return false;
        let a = 0, b = 0;
        for (let i = 0; i < ch.length; i++) { const v = ch[i].n; if (v > a) { b = a; a = v; } else if (v > b) b = v; }
        const el = clock() - t0;
        return a - b > Math.min(o.maxPlayouts - playouts, playouts / Math.max(1, el) * (o.maxMs - el));
      };
      const finished = () => playouts >= o.maxPlayouts || clock() - t0 >= o.maxMs || settled();
      const api = {
        step(ms) {
          if (done) return true;
          const s = clock();
          do { for (let k = 0; k < 8; k++) iterate(); } while (clock() - s < ms && !finished());
          if (finished()) done = true;
          return done;
        },
        get playouts() { return playouts; },
        get done() { return done; },
        result() {
          const ch = R.ch || [];
          let best = null, pass = null;
          for (const c of ch) { if (c.mv === -1) pass = c; if (!best || c.n > best.n) best = c; }
          const wr = c => c && c.n ? c.w / c.n : 0;
          let move = best ? best.mv : -1, win = best ? wr(best) : wins / Math.max(1, playouts);
          if (pass && best !== pass && o.oppPassed && pass.n >= 10 && wr(pass) >= wr(best) - 0.04) { move = -1; win = wr(pass); }
          if (o.canResign && playouts >= 300 && win < 0.03 && R.n >= 300) move = -3;
          return { move, winrate: win, visits: best ? best.n : 0, playouts, root: wins / Math.max(1, playouts) };
        }
      };
      return api;
    }

    function quickMove(root, level) {
      const P = Pos(root.n), c = root.turn, e = 3 - c, n = root.n;
      let best = -1, bv = -1e9;
      const T = Pos(n);
      const ne = root.ne;
      for (let i = 0; i < ne; i++) {
        const p = root.el[i];
        if (!root.legal(p, c)) continue;
        if (root.isEye(p, c) && root.num > 0) continue;
        T.copyFrom(root);
        T.play(p, c);
        const caps = T.caps[c] - root.caps[c];
        let v = rnd() * (level ? 1.2 : 4);
        v += caps * 6;
        const l = T.libs(p);
        if (l === 1 && !caps) v -= 7;
        let esc = 0, atk = 0;
        for (const k of [1, -1, root.w, -root.w]) {
          const r = p + k, u = root.b[r];
          if (u === c && root.libs(r) === 1) esc += 3;
          if (u === e) { const ll = root.libs(r); if (ll === 1) atk += 4; else if (ll === 2) atk += 1.2; }
        }
        v += esc + atk;
        const row = root.row(p), col = root.col(p), d = Math.min(row, col, n - 1 - row, n - 1 - col);
        v += d === 0 ? -2.5 : d === 1 ? -0.5 : 0.8;
        if (root.last >= 0) { const m = Math.abs(root.row(root.last) - row) + Math.abs(root.col(root.last) - col); if (m <= 2) v += 1.6; else if (m <= 4) v += 0.5; }
        if (!nearStone(root, p, 2) && root.num > 4) v -= 2;
        if (v > bv) { bv = v; best = p; }
      }
      return best;
    }

    function Estimate(root, o) {
      const n = root.n, P = Pos(n), own = new Uint8Array(root.S), sum = new Int32Array(root.S);
      let count = 0, t0 = clock();
      const total = o.playouts, maxMs = o.maxMs;
      return {
        step(ms) {
          const s = clock();
          while (count < total && clock() - s < ms && clock() - t0 < maxMs) {
            P.copyFrom(root);
            P.playout(n * n * 2);
            P.area(own);
            for (let i = 0; i < P.pts.length; i++) { const p = P.pts[i]; sum[p] += own[p] === BLK ? 1 : own[p] === WHT ? -1 : 0; }
            count++;
          }
          return count >= total || clock() - t0 >= maxMs;
        },
        get count() { return count; },
        dead() {
          const dead = [];
          if (!count) return dead;
          const seen = new Set();
          for (let i = 0; i < root.pts.length; i++) {
            const p = root.pts[i], c = root.b[p];
            if (c !== BLK && c !== WHT || seen.has(p)) continue;
            const g = root.group(p);
            let tot = 0;
            for (const q of g) { seen.add(q); tot += sum[q] / count * (c === BLK ? 1 : -1); }
            if (tot / g.length < -0.3) dead.push(...g);
          }
          return dead;
        }
      };
    }

    const handiPts = (n, k) => {
      const e = n >= 13 ? 3 : 2, f = n - 1 - e, m = (n - 1) >> 1;
      const TR = [e, f], BL = [f, e], BR = [f, f], TL = [e, e], L = [m, e], Rt = [m, f], T = [e, m], Bt = [f, m], C = [m, m];
      const orders = { 2: [TR, BL], 3: [TR, BL, BR], 4: [TR, BL, BR, TL], 5: [TR, BL, BR, TL, C], 6: [TR, BL, BR, TL, L, Rt], 7: [TR, BL, BR, TL, L, Rt, C], 8: [TR, BL, BR, TL, L, Rt, T, Bt], 9: [TR, BL, BR, TL, L, Rt, T, Bt, C] };
      return orders[k] || [];
    };
    const maxHandi = n => n === 9 ? 5 : 9;
    const starPts = n => {
      const e = n >= 13 ? 3 : 2, f = n - 1 - e, m = (n - 1) >> 1;
      if (n === 9) return [[2, 2], [2, 6], [6, 2], [6, 6], [4, 4]];
      return n === 13 ? [[e, e], [e, f], [f, e], [f, f], [m, m]] : [[e, e], [e, m], [e, f], [m, e], [m, m], [m, f], [f, e], [f, m], [f, f]];
    };

    function Game(cfg) {
      const n = cfg.n, P = Pos(n), T = Pos(n), num = new Int16Array(P.S), dead = new Uint8Array(P.S), first = cfg.handi > 1 ? WHT : BLK;
      let moves = [], phase = 'play', res = null, seen = new Set(), done = [false, false, false], handi = [];
      const reset = () => {
        P.reset(); num.fill(0); dead.fill(0); moves = []; phase = 'play'; res = null; seen = new Set(); done = [false, false, false]; handi = [];
        if (cfg.handi > 1) for (const [r, c] of handiPts(n, Math.min(cfg.handi, maxHandi(n)))) { const p = P.pt(r, c); P.put(p, BLK); handi.push(p); }
        P.turn = first;
        seen.add(P.key());
      };
      const legal = p => {
        if (phase !== 'play' || P.b[p] !== EMPTY || p === P.ko) return false;
        T.copyFrom(P);
        if (!T.play(p, P.turn)) return false;
        if (cfg.rules === 'C' && seen.has(T.key())) return false;
        return true;
      };
      const play = p => {
        if (!legal(p)) return null;
        const c = P.turn;
        P.rec = [];
        P.play(p, c);
        const caps = P.rec;
        P.rec = null;
        for (const q of caps) num[q] = 0;
        num[p] = moves.length + 1;
        moves.push(p);
        seen.add(P.key());
        return { color: c, caps, p };
      };
      const pass = () => {
        if (phase !== 'play') return null;
        const c = P.turn;
        moves.push(-1);
        P.pass();
        if (moves.length >= 2 && moves[moves.length - 1] === -1 && moves[moves.length - 2] === -1) { phase = 'mark'; done = [false, false, false]; }
        return { color: c, pass: true, phase };
      };
      const score = () => {
        const b2 = P.b.slice(), w = P.w, terr = new Uint8Array(P.S);
        let deadB = 0, deadW = 0, sB = 0, sW = 0, tB = 0, tW = 0;
        for (let i = 0; i < P.pts.length; i++) {
          const p = P.pts[i];
          if (dead[p] && (b2[p] === GO_B || b2[p] === GO_W)) { if (b2[p] === GO_B) deadB++; else deadW++; b2[p] = 0; }
        }
        const mark = new Uint8Array(P.S);
        for (let i = 0; i < P.pts.length; i++) {
          const p = P.pts[i], v = b2[p];
          if (v === GO_B) sB++;
          else if (v === GO_W) sW++;
          else if (!mark[p]) {
            const st = [p], reg = [];
            let fl = 0;
            mark[p] = 1;
            while (st.length) {
              const q = st.pop();
              reg.push(q);
              for (const d of [1, -1, w, -w]) {
                const r = q + d, u = b2[r];
                if (u === 0) { if (!mark[r]) { mark[r] = 1; st.push(r); } }
                else if (u === GO_B || u === GO_W) fl |= u;
              }
            }
            if (fl === GO_B) { tB += reg.length; for (const q of reg) terr[q] = GO_B; }
            else if (fl === GO_W) { tW += reg.length; for (const q of reg) terr[q] = GO_W; }
          }
        }
        const jp = cfg.rules !== 'C';
        const bt = jp ? tB + P.caps[GO_B] + deadW : sB + tB, wt = (jp ? tW + P.caps[GO_W] + deadB : sW + tW) + cfg.komi;
        return { b: { stones: sB, terr: tB, prisoners: P.caps[GO_B] + deadW, dead: deadB, total: bt }, w: { stones: sW, terr: tW, prisoners: P.caps[GO_W] + deadB, dead: deadW, total: wt }, diff: bt - wt, winner: bt > wt ? GO_B : bt < wt ? GO_W : 0, terr, komi: cfg.komi, rules: cfg.rules };
      };
      const finish = () => {
        const s = score();
        phase = 'over';
        res = { winner: s.winner, by: 'score', diff: s.diff, score: { b: s.b, w: s.w, komi: s.komi, rules: s.rules } };
        return res;
      };
      const toggle = p => {
        const v = P.b[p];
        if (phase !== 'mark' || (v !== GO_B && v !== GO_W)) return false;
        const g = P.group(p), nv = dead[p] ? 0 : 1;
        for (const q of g) dead[q] = nv;
        done = [false, false, false];
        return true;
      };
      const setDead = list => { dead.fill(0); for (const q of list) dead[q] = 1; done = [false, false, false]; };
      const resume = () => { if (phase !== 'mark') return false; phase = 'play'; dead.fill(0); done = [false, false, false]; return true; };
      const resign = c => { phase = 'over'; res = { winner: 3 - c, by: 'resign' }; return res; };
      const rebuild = list => {
        reset();
        for (const p of list) {
          const c = P.turn;
          if (p < 0) { moves.push(-1); P.pass(); }
          else { P.rec = []; P.play(p, c); for (const q of P.rec) num[q] = 0; P.rec = null; num[p] = moves.length + 1; moves.push(p); seen.add(P.key()); }
        }
        if (moves.length >= 2 && moves[moves.length - 1] === -1 && moves[moves.length - 2] === -1) phase = 'mark';
      };
      const undo = k => { const l = moves.slice(0, Math.max(0, moves.length - k)); rebuild(l); };
      const save = () => ({ mv: moves.slice(), phase, dead: Array.from(P.pts).filter(p => dead[p]), done: done.slice(), res: res ? JSON.parse(JSON.stringify(res)) : null });
      const load = s => {
        rebuild(s.mv);
        phase = s.phase; res = s.res; done = s.done.slice();
        dead.fill(0);
        for (const p of s.dead) dead[p] = 1;
      };
      reset();
      return {
        cfg, P, num, dead, first, reset, legal, play, pass, score, finish, toggle, setDead, resume, resign, undo, save, load, rebuild,
        get moves() { return moves; }, get phase() { return phase; }, set phase(v) { phase = v; }, get res() { return res; }, set res(v) { res = v; },
        get done() { return done; }, set done(v) { done = v; }, get handi() { return handi; },
        colorAt: i => (first === BLK ? (i % 2 ? WHT : BLK) : (i % 2 ? BLK : WHT))
      };
    }

    const params = [
      { name: 'Beginner', rank: '25 kyu', playouts: 0, ms: 0 },
      { name: 'Easy', rank: '18 kyu', playouts: 220, ms: 1200 },
      { name: 'Medium', rank: '12 kyu', playouts: 3000, ms: 3000 },
      { name: 'Hard', rank: '7 kyu', playouts: 14000, ms: 6000 },
      { name: 'Hardest', rank: '3 kyu', playouts: 60000, ms: 7000, early: true }
    ];

    return { Pos, Game, Search, Estimate, quickMove, bookMove, handiPts, maxHandi, starPts, params, rnd };
  }
  function stoneShell(root, api, S) {
    const saved = api.load() || {};
    const opt = {};
    const fields = [{ key: 'mode', label: '', def: 'ai', opts: () => [['ai', 'vs AI'], ['online', 'Online']] }, ...S.fields];
    const optVal = (f, v) => { const o = f.opts(opt).find(x => String(x[0]) === String(v)); return o ? o[0] : undefined; };
    for (const f of fields) { const v = optVal(f, saved[f.key]); opt[f.key] = v !== undefined ? v : f.def; }
    if (coarse()) root.classList.add('touch');
    const touch = () => root.classList.contains('touch');
    const main = el('div', 'main');
    main.dataset.i18n = '';
    root.append(main);
    const cv = api.canvas(S.SZ, S.SZ, main), cvs = cv.canvas;
    cvs.style.width = '';
    const side = el('div', 'side');
    main.append(side);
    side.innerHTML = '<div class="seg" data-k="mode" role="radiogroup"></div><div class="cn" hidden><i></i><span></span></div>'
      + '<div class="pcs">' + [0, 1].map(() => '<div class="pc"><i class="chip"></i><div><b></b><small></small></div><span class="dots"><i></i><i></i><i></i></span></div>').join('') + '</div>'
      + '<div class="st" role="status"></div><div class="sub"></div><div class="btns"></div>'
      + '<details class="setup"><summary>Game setup</summary><div class="body"></div></details>';
    const q = s => side.querySelector(s);
    const modeSeg = q('.seg[data-k="mode"]'), cn = q('.cn'), cards = [...side.querySelectorAll('.pc')], stEl = q('.st'), subEl = q('.sub'), btnsEl = q('.btns'), setup = q('details.setup'), body = q('.body');
    if (innerWidth > 760 || root.clientWidth > 700) setup.open = true;
    for (const f of S.fields) {
      const w = el('div', 'fld', `<label>${f.label}</label><div class="seg" data-k="${f.key}" role="radiogroup"></div>`);
      w.dataset.k = f.key;
      body.append(w);
    }
    const N = { role: null, live: false, round: 0, hostColor: 1, myRe: false, theirRe: false, hooked: false, names: {}, tok: 0 };
    let model = null, me = 1, over = false, gen = 0, ai = null, ovUp = false, streak = 0, hover = -1, cursor = -1, drag = null, dirtyF = true, pending = false, sure = false, lastMode = opt.mode, aiInfo = '', started = false;
    const online = () => opt.mode === 'online';
    const guest = () => online() && N.role === 'guest';
    const hostRole = () => online() && N.role === 'host';
    const aiColor = () => 3 - me;
    const send = m => api.net.send(m);
    const sh = {
      api, opt, S, au: S.audio,
      get model() { return model; }, get me() { return me; }, get over() { return over; }, get thinking() { return !!ai; }, get hover() { return hover; }, get cursor() { return cursor; },
      get drag() { return drag; }, get touch() { return touch(); }, get online() { return online(); }, get guest() { return guest(); }, get streak() { return streak; },
      dirty() { dirtyF = true; },
      later(fn, ms) { const g = gen; api.timeout(() => { if (g === gen) fn(); }, ms); },
      status: (t, cls) => { stEl.textContent = t; stEl.className = 'st' + (cls ? ' ' + cls : ''); },
      sub: t => { subEl.textContent = t || ''; },
      act: a => perform(me, a),
      actAs: (c, a) => perform(c, a),
      refresh: () => afterAct(false),
      setPending: v => { pending = v; paintSub(); },
      aiInfo: t => { aiInfo = t; }
    };
    const nameOf = c => {
      if (online()) return N.names[c] || (c === me ? 'You' : 'Opponent');
      return c === me ? 'You' : 'AI · ' + S.aiName(opt);
    };
    const paintSegs = () => {
      for (const f of fields) {
        const seg = f.key === 'mode' ? modeSeg : side.querySelector(`.seg[data-k="${f.key}"]`);
        const list = f.opts(opt);
        if (!list.some(o => String(o[0]) === String(opt[f.key]))) opt[f.key] = list[0][0];
        const sig = list.map(o => o[0] + ':' + o[1]).join('|');
        if (seg.dataset.sig !== sig) { seg.dataset.sig = sig; seg.innerHTML = list.map(([v, t]) => `<button type="button" role="radio" data-v="${v}">${t}</button>`).join(''); }
        seg.querySelectorAll('button').forEach(b => { const on = String(opt[f.key]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
        if (f.key !== 'mode') {
          const w = body.querySelector(`.fld[data-k="${f.key}"]`);
          w.hidden = !!(f.when && !f.when(opt)) || (guest() && !f.live);
        }
      }
    };
    const paintSub = () => {
      let t = '';
      if (guest()) t = 'The host picks the game settings';
      else if (pending) t = 'Setup changes apply to the next game';
      else if (ai && aiInfo) t = aiInfo;
      subEl.textContent = t;
    };
    const conn = () => {
      const on = !!N.role && api.net.connected;
      cn.classList.toggle('on', on);
      cn.lastChild.textContent = on ? 'Connected' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '') : N.role ? 'Reconnecting…' : 'Not connected';
    };
    const paintCards = () => {
      if (!model) return;
      const mine = cards[0], theirs = cards[1], t = model.turnColor ? model.turnColor() : 0;
      [[mine, me], [theirs, 3 - me]].forEach(([c, col]) => {
        c.querySelector('b').textContent = nameOf(col);
        c.querySelector('.chip').style.background = S.chip[col];
        c.querySelector('small').innerHTML = S.cardSub(model, col);
        c.classList.toggle('on', !over && t === col);
        c.classList.toggle('think', !over && !!ai && col === aiColor());
      });
    };
    const paintButtons = () => {
      let list;
      if (over) list = online() ? [['rematch', N.myRe ? 'Waiting…' : N.theirRe ? 'Accept rematch' : 'Rematch', { dis: N.myRe || !N.live }], N.role === 'host' ? ['lobby', 'Lobby', {}] : ['leave', 'Leave', { ghost: 1 }]] : [['new', 'New game', {}]];
      else list = S.buttons({ model, me, online: online(), guest: guest(), ai: !online(), sure, thinking: !!ai, live: !online() || N.live, pending });
      if (online() && !over && !N.live) list = [['leave', 'Leave', { ghost: 1 }]];
      btnsEl.innerHTML = list.map(([id, t, o]) => `<button type="button" class="g-btn sm${o && o.ghost ? ' ghost' : ''}" data-b="${id}"${o && o.dis ? ' disabled' : ''}>${t}</button>`).join('');
    };
    const paint = () => {
      paintSegs(); paintSub();
      cn.hidden = !online();
      if (online()) conn();
      paintCards(); paintButtons();
    };
    function setStatus() {
      if (!model || over) return;
      if (online() && !N.live) { sh.status(N.role ? 'Waiting for the host…' : 'Opening the lobby…'); return; }
      const s = S.status(model, { me, online: online(), thinking: !!ai, ai: !online() });
      sh.status(s[0], s[1]);
    }
    function afterAct(initial) {
      if (!model) return;
      setStatus(); paint(); dirtyF = true;
      if (model.phase() === 'over' && !over) { end(); return; }
      if (S.after) S.after(sh, initial);
      if (!online() && !over && !ai && S.aiNeeded(model, aiColor())) startAI();
    }
    function cancelAI() { if (ai) { try { ai.cancel(); } catch (e) {} } ai = null; aiInfo = ''; }
    function startAI() {
      cancelAI();
      const g = gen, col = aiColor();
      ai = S.ai(model, col, opt, a => {
        if (g !== gen || over) return;
        ai = null; aiInfo = '';
        perform(col, a);
        paintCards();
      }, sh);
      paintCards(); setStatus(); paintSub();
    }
    function perform(color, a) {
      if (over || !model) return false;
      if (guest()) { if (!N.live) return false; send({ t: 'act', a }); return true; }
      if (online() && !N.live) return false;
      const r = model.act(color, a);
      if (!r) return false;
      started = true;
      S.fx(sh, r, color, a);
      if (hostRole()) send(snapMsg());
      afterAct(false);
      return true;
    }
    function end() {
      if (over) return;
      over = true; gen++; cancelAI(); drag = null; sure = false;
      const r = S.result(model, me), md = online() ? 'online' : 'ai', mine = r.winner === me, draw = !r.winner;
      let best = false;
      if (md === 'ai') { if (mine) { streak++; best = api.submit(streak); } else if (!draw) streak = 0; api.score(streak); }
      sh.status((draw ? 'Draw' : mine ? 'You win' : (md === 'online' ? nameOf(r.winner) : 'AI') + ' wins') + ' · ' + r.why, mine ? 'win' : draw ? '' : 'loss');
      paint(); dirtyF = true;
      api.timeout(() => S.audio[draw ? 'pass' : mine ? 'win' : 'lose'](), 250);
      const g = gen;
      api.timeout(() => {
        if (g !== gen || !over) return;
        ovUp = true;
        api.overlay({
          kicker: best ? 'New best!' : mine ? 'Victory' : draw ? 'Draw' : 'Defeat',
          title: draw ? 'Draw game' : mine ? 'You win!' : md === 'online' ? esc(nameOf(r.winner)) + ' wins' : 'AI wins',
          text: r.text + (md === 'ai' ? (mine ? ` Win streak: ${winsFmt(streak)}.` : draw ? '' : ' Your win streak resets.') : ''),
          stats: r.stats || [],
          button: md === 'online' ? 'Rematch' : 'Play again',
          onAction: () => { ovUp = false; if (md === 'online') rematch(); else newGame(); },
          secondary: 'View board', onSecondary: () => { ovUp = false; }
        });
      }, r.delay || 1100);
    }
    function pickSide() { return opt.side === 'white' ? 2 : opt.side === 'random' ? 1 + (Math.random() < .5 ? 1 : 0) : 1; }
    function newGame(m) {
      if (!online() && model && !over && started && S.ranked && S.ranked(model)) { if (streak) api.toast('Resigned · streak reset'); streak = 0; }
      cancelAI(); gen++; over = false; ovUp = false; drag = null; hover = -1; sure = false; pending = false; started = false;
      api.hideOverlay();
      model = S.newModel(S.cfgOf(opt));
      me = m || (online() ? 1 : pickSide());
      N.myRe = N.theirRe = false;
      api.score(online() ? '—' : streak);
      if (S.start) S.start(sh);
      afterAct(true);
    }
    function snapMsg() { return { t: 'snap', r: N.round, hc: N.hostColor, cfg: S.cfgOf(opt), m: model.save(), re: [N.myRe, N.theirRe], names: N.names }; }
    function startRound() {
      N.round++; N.live = true;
      N.hostColor = N.round === 1 ? pickSide() : 3 - N.hostColor;
      N.myRe = N.theirRe = false;
      cancelAI(); gen++; over = false; ovUp = false; pending = false; started = false; drag = null; sure = false;
      api.hideOverlay();
      model = S.newModel(S.cfgOf(opt)); me = N.hostColor;
      setNames();
      if (S.start) S.start(sh);
      send(snapMsg());
      afterAct(true);
    }
    function setNames() {
      const pl = api.net.players || [], hn = (pl[0] && pl[0].name) || 'Host', gn = (pl[1] && pl[1].name) || 'Guest';
      N.names = {}; N.names[N.hostColor] = hn; N.names[3 - N.hostColor] = gn;
      if (guest()) { const my = N.names[me]; N.names[me] = my; }
    }
    function onSnap(d) {
      if (!d || !d.cfg) return;
      const fresh = d.r !== N.round || !model;
      if (fresh) {
        cancelAI(); gen++; over = false; ovUp = false; drag = null; sure = false; started = false; hover = -1;
        api.hideOverlay();
        N.round = d.r; N.hostColor = d.hc; me = 3 - d.hc; N.live = true;
        model = S.newModel(d.cfg);
        if (S.start) S.start(sh);
      }
      N.names = d.names || N.names; N.myRe = !!d.re[1]; N.theirRe = !!d.re[0];
      const before = model.count();
      model.load(d.m);
      if (!fresh && model.count() > before) { S.fxLoad(sh, before); started = true; }
      if (over && model.phase() !== 'over') { over = false; ovUp = false; api.hideOverlay(); gen++; }
      afterAct(fresh);
    }
    function rematch() {
      if (!online() || !N.live || !over || N.myRe) return;
      N.myRe = true;
      if (N.role === 'host') { if (N.theirRe) return startRound(); send(snapMsg()); }
      else send({ t: 're' });
      paint();
      sh.status(N.theirRe ? 'Starting…' : 'Waiting for your opponent…');
    }
    function setMode(m) {
      const prev = opt.mode;
      if (prev === 'online' && m !== 'online') { N.role = null; N.live = false; N.tok++; api.net.close(); api.hideOverlay(); }
      opt.mode = m; api.save({ ...opt });
      if (m === 'online') goOnline(prev); else { lastMode = m; newGame(); }
    }
    async function goOnline() {
      hookNet();
      const tok = ++N.tok;
      N.role = null; N.live = false; N.round = 0; N.myRe = N.theirRe = false;
      cancelAI(); gen++; ovUp = false; api.hideOverlay();
      opt.mode = 'online';
      model = S.newModel(S.cfgOf(opt)); me = 1; over = false; started = false;
      paint(); sh.status('Opening the lobby…'); dirtyF = true;
      const r = await api.net.room({ title: S.title, sizes: [2], defaultSize: 2, min: 2, max: 2 });
      if (!api.alive || tok !== N.tok || !online()) return;
      if (!r) return setMode('ai');
      N.role = r.role; N.live = false;
      if (r.role === 'host') { startRound(); }
      else { paint(); sh.status('Connected · waiting for the host…'); send({ t: 'hi' }); }
    }
    function hookNet() {
      if (N.hooked) return;
      N.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || !online() || !N.role) return;
        if (N.role === 'host') {
          if (d.t === 'hi') { if (N.live) api.net.sendTo(from, snapMsg()); }
          else if (d.t === 'act') { if (N.live && !over) perform(3 - N.hostColor, d.a); else if (N.live) api.net.sendTo(from, snapMsg()); }
          else if (d.t === 're') { N.theirRe = true; if (over && N.myRe) startRound(); else if (over) { paint(); sh.status('Your opponent wants a rematch', 'turn'); S.audio.pass(); } }
        } else if (d.t === 'snap') onSnap(d);
      });
      api.net.on('leave', () => {
        if (!online() || N.role !== 'host') return;
        N.live = false; cancelAI(); gen++; ovUp = true; N.theirRe = false;
        paint(); sh.status('Your opponent left', 'loss'); S.audio.lose();
        api.overlay({ kicker: 'Online', title: 'Opponent left', text: 'Your opponent left the game.', button: 'Wait for a player', onAction: () => { ovUp = false; goOnline(); }, secondary: 'Play vs AI', onSecondary: () => { ovUp = false; setMode('ai'); } });
      });
      api.net.on('rejoin', p => { if (online() && N.role === 'host' && p && N.live) api.net.sendTo(p.id, snapMsg()); });
      api.net.on('lobby', () => { if (online() && N.role === 'guest') goOnline(); });
      api.net.on('close', reason => {
        if (!online() || N.role !== 'guest') return;
        N.role = null; N.live = false; gen++; cancelAI(); ovUp = true;
        paint(); sh.status('Connection closed', 'loss'); S.audio.lose();
        const t = reason === 'kicked' ? 'The host removed you from the game.' : reason === 'host-left' ? 'The host left, so the game ended.' : 'The connection to the host was lost.';
        api.overlay({ kicker: 'Online', title: reason === 'kicked' ? 'Removed' : reason === 'host-left' ? 'Host left' : 'Connection lost', text: t, button: 'New online game', onAction: () => { ovUp = false; goOnline(); }, secondary: 'Play vs AI', onSecondary: () => { ovUp = false; setMode('ai'); } });
      });
      api.interval(() => { if (online()) { conn(); paintSub(); } }, 1000);
    }
    function onButton(id) {
      S.audio.prime();
      if (id === 'new') { sure = false; newGame(); }
      else if (id === 'leave') setMode('ai');
      else if (id === 'lobby') goOnline();
      else if (id === 'rematch') rematch();
      else if (id === 'undo') { if (!online() && !over && S.undo && S.undo(model, me)) { cancelAI(); gen++; started = true; afterAct(false); } }
      else if (id === 'resign') {
        if (!sure) { sure = true; paintButtons(); const g = gen; api.timeout(() => { if (g === gen && sure) { sure = false; paintButtons(); } }, 2600); return; }
        sure = false; perform(me, { k: 'resign' });
      }
      else if (S.onButton) S.onButton(id, sh);
    }
    side.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    side.addEventListener('click', e => {
      const bt = e.target.closest('button');
      if (!bt) return;
      if (bt.dataset.b) return onButton(bt.dataset.b);
      const key = bt.parentNode.dataset.k;
      if (!key || String(opt[key]) === bt.dataset.v) return;
      S.audio.prime(); api.sfx('tick');
      const f = fields.find(x => x.key === key), val = optVal(f, bt.dataset.v);
      if (key === 'mode') return setMode(val);
      opt[key] = val; api.save({ ...opt });
      if (f.onChange) f.onChange(opt, key);
      if (f.live) { paint(); dirtyF = true; return; }
      if (!model || over || !started || (online() && N.role !== 'host')) { paint(); if (online() && N.role === 'host' && (over || !started) && !N.live) return; if (online()) { pending = true; paint(); } else newGame(); }
      else { pending = true; paint(); api.toast('Applies to the next game'); }
    });
    const mayPlay = () => !!model && !over && !ovUp && !ai && (!online() || N.live) && S.canAct(model, me);
    const toPt = (e, down) => { const p = cv.toLocal(e); return S.pick(p, e.pointerType === 'touch', model); };
    cvs.addEventListener('pointerdown', e => {
      if (e.button > 0 || ovUp || !e.isPrimary) return;
      e.preventDefault(); S.audio.prime();
      cursor = -1;
      const tch = e.pointerType === 'touch';
      const pt = toPt(e, true);
      drag = { id: e.pointerId, pt, touch: tch, moved: false };
      try { cvs.setPointerCapture(e.pointerId); } catch (_) {}
      hover = pt; dirtyF = true;
    });
    cvs.addEventListener('pointermove', e => {
      const pt = toPt(e);
      if (drag && e.pointerId === drag.id) { drag.pt = pt; drag.moved = true; hover = pt; dirtyF = true; }
      else if (e.pointerType !== 'touch' && pt !== hover) { hover = pt; dirtyF = true; }
    });
    cvs.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !drag) { hover = -1; dirtyF = true; } });
    const up = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag, pt = toPt(e);
      drag = null;
      if (e.type === 'pointerup') {
        const p = d.touch ? d.pt : pt;
        if (p >= 0 && !ovUp) clickAt(p);
      }
      if (d.touch) hover = -1;
      dirtyF = true;
    };
    cvs.addEventListener('pointerup', up);
    cvs.addEventListener('pointercancel', up);
    cvs.addEventListener('contextmenu', e => e.preventDefault());
    function clickAt(pt) {
      if (!model || over) return;
      if (!mayPlay() && !(model.phase() === 'mark' && !ai && (!online() || N.live))) return;
      const a = S.click(model, pt, me, sh);
      if (!a) { if (S.reject) S.reject(sh, pt); return; }
      if (!perform(me, a)) { S.audio.bad(); }
    }
    api.on(window, 'keydown', e => {
      if (ovUp || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) || e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (dir) {
        e.preventDefault();
        cursor = S.step(cursor, dir[0], dir[1], model);
        hover = -1; dirtyF = true;
      } else if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') {
        if (cursor < 0 || e.repeat) return;
        e.preventDefault(); clickAt(cursor);
      } else if (e.code === 'KeyU' && !e.repeat) onButton('undo');
      else if (e.code === 'KeyN' && !e.repeat && !online()) onButton('new');
      else if (S.key && S.key(e, sh)) e.preventDefault();
    });
    api.loop(() => {
      if (dirtyF || (S.busy && S.busy(sh))) { dirtyF = false; S.draw(cv.ctx, sh); }
    });
    api.interval(() => { if (ai) { aiInfo = ai.info ? ai.info() : ''; paintSub(); } }, 300);
    return {
      start() { if (api.net.invite) { opt.mode = 'online'; goOnline(); } else newGame(); },
      sh, newGame, setMode
    };
  }
  const BSZ = 640, FACE = { x: 20, y: 12, s: 600 };
  const geo = (n, pad) => {
    const p = pad || 40, span = FACE.s - 2 * p, cell = span / (n - 1);
    return { n, x0: FACE.x + p, y0: FACE.y + p, cell, span };
  };
  const LETTERS = 'ABCDEFGHJKLMNOPQRST';
  const WOOD = {
    kaya: { base: '#e2b565', lines: ['#c58d3f', '#f1cf8c', '#b27a30', '#d8a557'], edge: '#a9772f', edge2: ['#8c5f22', '#c99a52', '#775019'], line: '#33230f', lab: 'rgba(66,42,16,.72)' },
    shin: { base: '#ecc27a', lines: ['#d29d4f', '#f7dca0', '#be8a3d', '#e3b569'], edge: '#b8853a', edge2: ['#946729', '#d2a65f', '#7e5a22'], line: '#2f2111', lab: 'rgba(70,46,18,.7)' }
  };
  function boardTexture(g, hoshi, wood, seed, letters) {
    const d = dprOf(), W = WOOD[wood] || WOOD.kaya, c = cnv(BSZ * d, BSZ * d), x = c.getContext('2d'), rand = rng(seed || 7);
    x.scale(d, d);
    let gr = x.createRadialGradient(BSZ / 2, BSZ / 2, 80, BSZ / 2, BSZ / 2, BSZ * .78);
    gr.addColorStop(0, '#3a332c'); gr.addColorStop(1, '#171411');
    x.fillStyle = gr; x.fillRect(0, 0, BSZ, BSZ);
    x.save(); x.globalAlpha = .08;
    for (let i = 0; i < 60; i++) { x.fillStyle = rand() < .5 ? '#fff' : '#000'; x.fillRect(rand() * BSZ, rand() * BSZ, 40 + rand() * 120, 1); }
    x.restore();
    const F = FACE, T = 14;
    x.save(); x.shadowColor = 'rgba(0,0,0,.65)'; x.shadowBlur = 26; x.shadowOffsetY = 12;
    x.fillStyle = '#000'; rr(x, F.x, F.y + 4, F.s, F.s + T - 4, 5); x.fill(); x.restore();
    grain(x, F.x, F.y + F.s - 4, F.s, T + 4, W.edge, W.edge2, rand, false, 1.2);
    gr = x.createLinearGradient(0, F.y + F.s, 0, F.y + F.s + T);
    gr.addColorStop(0, 'rgba(0,0,0,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.5)');
    x.fillStyle = gr; x.fillRect(F.x, F.y + F.s, F.s, T);
    x.save(); rr(x, F.x, F.y, F.s, F.s, 4); x.clip();
    grain(x, F.x, F.y, F.s, F.s, W.base, W.lines, rand, false, 1.3);
    for (let i = 0; i < 7; i++) {
      const yy = F.y + rand() * F.s, hh = 18 + rand() * 60;
      gr = x.createLinearGradient(0, yy, 0, yy + hh);
      gr.addColorStop(0, 'rgba(120,70,20,0)'); gr.addColorStop(.5, `rgba(${rand() < .5 ? '120,70,20' : '255,235,190'},${(.05 + rand() * .07).toFixed(3)})`); gr.addColorStop(1, 'rgba(120,70,20,0)');
      x.fillStyle = gr; x.fillRect(F.x, yy, F.s, hh);
    }
    gr = x.createLinearGradient(F.x, F.y, F.x + F.s, F.y + F.s);
    gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(60,30,0,.22)');
    x.fillStyle = gr; x.fillRect(F.x, F.y, F.s, F.s);
    gr = x.createRadialGradient(F.x + F.s / 2, F.y + F.s / 2, F.s * .35, F.x + F.s / 2, F.y + F.s / 2, F.s * .75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,30,0,.25)');
    x.fillStyle = gr; x.fillRect(F.x, F.y, F.s, F.s);
    x.restore();
    x.strokeStyle = 'rgba(255,240,200,.5)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(F.x + 3, F.y + F.s - 2); x.lineTo(F.x + 3, F.y + 3); x.lineTo(F.x + F.s - 2, F.y + 3); x.stroke();
    x.strokeStyle = 'rgba(40,20,0,.4)'; x.beginPath(); x.moveTo(F.x + F.s - 1.5, F.y + 3); x.lineTo(F.x + F.s - 1.5, F.y + F.s - 1.5); x.lineTo(F.x + 3, F.y + F.s - 1.5); x.stroke();
    const { n, x0, y0, cell } = g, ax = i => x0 + i * cell, ay = i => y0 + i * cell;
    x.lineCap = 'square';
    x.strokeStyle = W.line;
    for (let i = 0; i < n; i++) {
      const edge = i === 0 || i === n - 1;
      x.lineWidth = edge ? 1.9 : n > 15 ? 1 : 1.2;
      x.beginPath(); x.moveTo(ax(i) + .5, y0 - (edge ? .9 : 0)); x.lineTo(ax(i) + .5, y0 + (n - 1) * cell + (edge ? .9 : 0)); x.stroke();
      x.beginPath(); x.moveTo(x0 - (edge ? .9 : 0), ay(i) + .5); x.lineTo(x0 + (n - 1) * cell + (edge ? .9 : 0), ay(i) + .5); x.stroke();
    }
    x.fillStyle = W.line;
    for (const [r, cc] of hoshi) { x.beginPath(); x.arc(ax(cc) + .5, ay(r) + .5, Math.max(2.6, cell * .1), 0, 7); x.fill(); }
    x.font = `800 ${n > 15 ? 12 : 13}px Nunito, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = W.lab;
    for (let i = 0; i < n; i++) {
      const l = (letters || LETTERS)[i];
      x.fillText(l, ax(i), F.y + 21); x.fillText(l, ax(i), F.y + F.s - 21);
      x.fillText(String(n - i), F.x + 21, ay(i) + 1); x.fillText(String(n - i), F.x + F.s - 21, ay(i) + 1);
    }
    return c;
  }
  function stoneSprite(kind, black, cell, d) {
    const S = Math.ceil(cell * 1.5 * d), c = cnv(S, S), x = c.getContext('2d'), R = cell * .485 * d, cx = S / 2, cy = S / 2;
    x.save();
    shadowEll(x, cx + R * .1, cy + R * .3, R * 1.12, R * 1.0, black ? .5 : .42);
    x.restore();
    let g;
    if (kind === 'glass') {
      x.fillStyle = black ? '#050507' : '#a9a9b6';
      x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .35, cy - R * .4, R * .05, cx, cy, R);
      if (black) { g.addColorStop(0, '#8a8a99'); g.addColorStop(.28, '#34343c'); g.addColorStop(.7, '#0b0b0e'); g.addColorStop(1, '#000'); }
      else { g.addColorStop(0, '#ffffff'); g.addColorStop(.5, '#f2f2f7'); g.addColorStop(.85, '#cfcfda'); g.addColorStop(1, '#9d9dab'); }
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .4, cy - R * .45, 0, cx - R * .4, cy - R * .45, R * .42);
      g.addColorStop(0, `rgba(255,255,255,${black ? .65 : 1})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      x.strokeStyle = black ? 'rgba(255,255,255,.12)' : 'rgba(0,0,40,.12)'; x.lineWidth = d; x.beginPath(); x.arc(cx, cy, R - d * .8, 0, 7); x.stroke();
      return c;
    }
    if (black) {
      g = x.createRadialGradient(cx - R * .32, cy - R * .38, R * .05, cx, cy, R * 1.02);
      g.addColorStop(0, '#55555c'); g.addColorStop(.35, '#26262a'); g.addColorStop(.8, '#0e0e11'); g.addColorStop(1, '#050506');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .38, cy - R * .42, 0, cx - R * .38, cy - R * .42, R * .45);
      g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = d; x.beginPath(); x.arc(cx, cy, R - d, 0, 7); x.stroke();
    } else {
      x.fillStyle = '#b5b0a0'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      g = x.createRadialGradient(cx - R * .3, cy - R * .34, R * .05, cx, cy, R);
      g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#f4f1e7'); g.addColorStop(.9, '#dcd7c8'); g.addColorStop(1, '#bfb9a6');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip();
      x.lineWidth = d * .9;
      for (let i = 1; i <= 4; i++) { x.strokeStyle = `rgba(120,110,85,${(.05 + i * .008).toFixed(3)})`; x.beginPath(); x.arc(cx + R * .12, cy + R * .1, R * (.2 + i * .19), .2 * i, 4.5 + .1 * i); x.stroke(); }
      g = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(70,60,40,.2)');
      x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2);
      x.restore();
      x.strokeStyle = 'rgba(90,80,55,.25)'; x.lineWidth = d; x.beginPath(); x.arc(cx, cy, R - d * .5, 0, 7); x.stroke();
    }
    return c;
  }
  const GO_NAMES = { 1: 'Black', 2: 'White' };
  const GO_CHIP = { 1: 'radial-gradient(circle at 35% 30%,#6a6a72,#1c1c20 55%,#050507)', 2: 'radial-gradient(circle at 35% 30%,#fff,#ece8dc 55%,#b9b3a0)' };
  const GO_THEME = { bg: '#2b241d', pn: '#3a3027', pn2: '#4a3e32', ink: '#f3eadb', mut: '#bdae94', acc: '#d9a441', acc2: '#9c7424', accInk: '#2a1c06', ln: '#5a4a3a', cv: '#201a14' };
  const goCss = kitCss('.gm-go', GO_THEME);

  function goModel(E, cfg) {
    const g = E.Game(cfg);
    const m = {
      g, cfg, aiProposed: false,
      turnColor: () => g.phase === 'play' ? g.P.turn : 0,
      phase: () => g.phase,
      count: () => g.moves.length,
      save: () => g.save(),
      load: s => { g.load(s); },
      act(color, a) {
        if (!a || typeof a !== 'object') return null;
        if (a.k === 'p') {
          if (g.phase !== 'play' || g.P.turn !== color || g.P.b[a.p] !== 0) return null;
          const r = g.play(a.p);
          return r ? { k: 'move', ...r } : null;
        }
        if (a.k === 'pass') {
          if (g.phase !== 'play' || g.P.turn !== color) return null;
          const r = g.pass();
          return r ? { k: 'pass', color, phase: g.phase } : null;
        }
        if (a.k === 'resign') {
          if (g.phase === 'over') return null;
          g.resign(color);
          return { k: 'resign', color };
        }
        if (g.phase !== 'mark') return null;
        if (a.k === 'dead') return g.toggle(a.p) ? { k: 'mark' } : null;
        if (a.k === 'deadset') {
          if (!Array.isArray(a.list) || a.list.length > g.P.pts.length) return null;
          const ok = a.list.filter(p => g.P.b[p] === 1 || g.P.b[p] === 2);
          g.setDead(ok);
          if (a.ai) m.aiProposed = true;
          return { k: 'mark', set: true };
        }
        if (a.k === 'done') {
          g.done[color] = true;
          if (cfg.ai || (g.done[1] && g.done[2])) g.finish();
          return { k: 'done', color };
        }
        if (a.k === 'resume') { m.aiProposed = false; return g.resume() ? { k: 'resume', color } : null; }
        return null;
      }
    };
    return m;
  }

  function mountGo(root, api) {
    const E = goEngine(), au = audioKit(api);
    const texs = {}, sprs = {};
    let snapB = null, pl = {}, capA = [];
    const getTex = n => texs[n] || (texs[n] = boardTexture(geo(n), E.starPts(n), 'kaya', 11 + n));
    const getSpr = cell => {
      const key = Math.round(cell * 10);
      if (!sprs[key]) { const d = dprOf(); sprs[key] = { 1: stoneSprite('slate', true, cell, d), 2: stoneSprite('slate', false, cell, d), s: cell * 1.5 }; }
      return sprs[key];
    };
    const lastPass = g => g.moves.length > 0 && g.moves[g.moves.length - 1] === -1;
    let wk = null, wurl = '', wid = 0;
    const killWk = () => { if (wk) { try { wk.terminate(); } catch (e) {} } wk = null; };
    const getWk = () => {
      if (wk === false) return null;
      if (wk) return wk;
      try {
        if (!wurl) wurl = URL.createObjectURL(new Blob(['const GO_EMPTY=0,GO_B=1,GO_W=2,GO_WALL=3;const E=(' + goEngine.toString() + ')();onmessage=e=>{const d=e.data,g=E.Game(d.cfg);g.rebuild(d.moves);const r=E.Pos(d.cfg.n);r.copyFrom(g.P);const s=E.Search(r,d.so);let t=0;while(!s.step(100)){if(++t%3===0)postMessage({id:d.id,prog:s.playouts});}postMessage({id:d.id,res:s.result()});};'], { type: 'text/javascript' }));
        wk = new Worker(wurl);
      } catch (e) { wk = false; return null; }
      return wk;
    };
    function aiGo(model, col, opt, cb, sh) {
      const g = model.g, n = g.cfg.n, lv = +opt.level, pr = E.params[lv] || E.params[2];
      let dead = false, s = null, est = null, info = '', busy = false;
      const t0 = now(), tm = api.timeout;
      const root0 = E.Pos(n);
      root0.copyFrom(g.P);
      const done = a => { const wait = Math.max(0, (lv ? 450 : 700) - (now() - t0)); tm(() => { if (!dead) cb(a); }, wait); };
      const toAct = mv => {
        if (mv === -3) return { k: 'resign' };
        if (mv < 0) return { k: 'pass' };
        if (g.legal(mv)) return { k: 'p', p: mv };
        const q = E.quickMove(root0, 1);
        return q >= 0 && g.legal(q) ? { k: 'p', p: q } : { k: 'pass' };
      };
      if (g.phase === 'mark') {
        est = E.Estimate(root0, { playouts: n === 9 ? 700 : n === 13 ? 500 : 350, maxMs: 2200 });
        const tick = () => {
          if (dead) return;
          if (est.step(8)) done({ k: 'deadset', list: est.dead(), ai: true });
          else { info = 'Counting the board…'; tm(tick, 2); }
        };
        tick();
      } else if (lv === 0) {
        const q = E.quickMove(root0, 0);
        done(q >= 0 ? { k: 'p', p: q } : { k: 'pass' });
      } else {
        let stones = 0;
        for (let i = 0; i < g.P.pts.length; i++) if (g.P.b[g.P.pts[i]] > 0) stones++;
        const bk = stones <= 1 && g.moves.length <= 1 ? E.bookMove(root0) : -2;
        if (bk >= 0 && g.legal(bk)) done({ k: 'p', p: bk });
        else {
          const sc = n === 9 ? 1 : n === 13 ? 1.5 : 2.2;
          const so = { komi: g.cfg.komi, maxPlayouts: Math.round(pr.playouts * (n === 9 ? 1 : n === 13 ? .8 : .5)), maxMs: pr.ms * sc, passOk: g.moves.length >= n, oppPassed: lastPass(g), japanese: g.cfg.rules === 'J', canResign: lv >= 2 && g.moves.length > n * 2, early: !!pr.early };
          const settle = cb => {
            const e2 = E.Estimate(root0, { playouts: n === 9 ? 500 : n === 13 ? 350 : 250, maxMs: 1500 });
            const tick = () => {
              if (dead) return;
              if (!e2.step(8)) { info = 'Counting the board…'; tm(tick, 2); return; }
              const tg = E.Game(g.cfg);
              tg.rebuild(g.moves); tg.setDead(e2.dead());
              const r = tg.score();
              let open = 0;
              for (let i = 0; i < tg.P.pts.length; i++) { const p = tg.P.pts[i]; if (!r.terr[p] && (tg.P.b[p] === 0 || tg.dead[p])) open++; }
              cb(open <= 3 || g.moves.length > n * n * 2 || (r.winner !== col && open <= n));
            };
            tick();
          };
          const think = so => {
            const w = getWk(), id = ++wid;
            const got = mv => {
              if (mv === -1 && so.passOk && so.oppPassed && so.japanese) settle(ok => { if (ok) done({ k: 'pass' }); else think({ ...so, passOk: false }); });
              else done(toAct(mv));
            };
            const local = () => {
              s = E.Search(root0, so);
              const tick = () => {
                if (dead) return;
                const fin = s.step(7);
                info = 'Thinking… ' + s.playouts.toLocaleString('en-US') + ' playouts';
                if (fin) got(s.result().move); else tm(tick, 2);
              };
              tick();
            };
            if (!w) return local();
            info = 'Thinking…';
            w.onmessage = e => {
              const d = e.data;
              if (dead || d.id !== id) return;
              if (d.res) { busy = false; got(d.res.move); }
              else info = 'Thinking… ' + d.prog.toLocaleString('en-US') + ' playouts';
            };
            w.onerror = () => { busy = false; wk = false; if (!dead) local(); };
            busy = true;
            w.postMessage({ id, cfg: g.cfg, moves: g.moves.slice(), so });
          };
          think(so);
        }
      }
      return { cancel() { if (!dead && busy) killWk(); dead = true; }, info: () => info };
    }
    function runEstimate(sh) {
      const g = sh.model.g, n = g.cfg.n, root0 = E.Pos(n);
      root0.copyFrom(g.P);
      const est = E.Estimate(root0, { playouts: n === 9 ? 700 : 450, maxMs: 2200 });
      const g0 = sh.model;
      sh.status('Counting the board…');
      const tick = () => {
        if (sh.model !== g0 || sh.model.phase() !== 'mark') return;
        if (est.step(8)) sh.act({ k: 'deadset', list: est.dead() });
        else api.timeout(tick, 2);
      };
      tick();
    }
    const canUndo = (g, me) => { for (let k = 1; k <= g.moves.length; k++) if (g.colorAt(g.moves.length - k) === me) return true; return false; };
    const SP = {
      title: 'Go', SZ: BSZ, audio: au,
      fields: [
        { key: 'size', label: 'Board size', def: 9, opts: () => [[9, '9×9'], [13, '13×13'], [19, '19×19']], onChange: o => { const mx = E.maxHandi(+o.size); if (o.handi > mx) o.handi = mx; } },
        { key: 'rules', label: 'Scoring', def: 'J', opts: () => [['J', 'Japanese'], ['C', 'Chinese']], onChange: o => { o.komi = o.rules === 'C' ? 7.5 : 6.5; } },
        { key: 'komi', label: 'Komi', def: 6.5, opts: () => [[0.5, '0.5'], [5.5, '5.5'], [6.5, '6.5'], [7.5, '7.5']], when: o => !(o.handi > 1) },
        { key: 'handi', label: 'Handicap', def: 0, opts: o => { const l = [[0, 'None']]; for (let k = 2; k <= E.maxHandi(+o.size); k++) l.push([k, String(k)]); return l; } },
        { key: 'side', label: 'You play', def: 'black', opts: () => [['black', 'Black'], ['white', 'White'], ['random', 'Random']] },
        { key: 'level', label: 'AI strength', def: 2, opts: () => E.params.map((p, i) => [i, p.name]), when: o => o.mode === 'ai' },
        { key: 'nums', label: 'Move numbers', def: 0, opts: () => [[0, 'Off'], [1, 'On']], live: true }
      ],
      chip: GO_CHIP,
      cfgOf: o => ({ n: +o.size, rules: o.rules, komi: o.handi > 1 ? 0.5 : +o.komi, handi: +o.handi, ai: o.mode === 'ai' }),
      newModel: cfg => goModel(E, cfg),
      aiName: o => { const p = E.params[+o.level] || E.params[2]; return p.name + ' (' + p.rank + ')'; },
      ranked: m => m.g.moves.length > 0 && m.g.phase !== 'over',
      canAct: (m, me) => m.g.phase === 'play' && m.g.P.turn === me,
      aiNeeded: (m, col) => (m.g.phase === 'play' && m.g.P.turn === col) || (m.g.phase === 'mark' && !m.aiProposed),
      ai: aiGo,
      undo: (m, me) => {
        const g = m.g;
        for (let k = 1; k <= g.moves.length; k++) if (g.colorAt(g.moves.length - k) === me) { g.undo(k); m.aiProposed = false; return true; }
        return false;
      },
      cardSub: (m, col) => `${GO_NAMES[col]} · captured ${m.g.P.caps[col]}${col === 2 ? ' · komi ' + m.g.cfg.komi : ''}`,
      status(m, c) {
        const g = m.g;
        if (g.phase === 'mark') {
          const s = g.score();
          return ['Mark dead stones, then press Done · B ' + s.b.total + ' · W ' + s.w.total, 'warn'];
        }
        const t = g.P.turn;
        const note = lastPass(g) ? ' · opponent passed' : '';
        if (t === c.me) return ['Your move' + note, 'turn'];
        return [c.online ? 'Waiting for your opponent…' : 'AI is thinking…'];
      },
      buttons(c) {
        const g = c.model.g;
        if (g.phase === 'mark') return [['auto', 'Auto-mark', {}], ['done', g.done[c.me] ? 'Waiting…' : 'Done', { dis: g.done[c.me] }], ['resume', 'Resume play', { ghost: 1 }], c.online ? ['resign', c.sure ? 'Sure?' : 'Resign', { ghost: 1 }] : ['new', 'New game', { ghost: 1 }]];
        const mine = g.P.turn === c.me;
        if (c.online) return [['pass', 'Pass', { dis: !mine }], ['resign', c.sure ? 'Sure?' : 'Resign', { ghost: 1 }]];
        return [['undo', 'Undo', { dis: !canUndo(g, c.me) }], ['pass', 'Pass', { dis: !mine || c.thinking }], ['resign', c.sure ? 'Sure?' : 'Resign', { ghost: 1 }], ['new', 'New game', { ghost: 1 }]];
      },
      onButton(id, sh) {
        if (id === 'pass') sh.act({ k: 'pass' });
        else if (id === 'done') sh.act({ k: 'done' });
        else if (id === 'resume') sh.act({ k: 'resume' });
        else if (id === 'auto') runEstimate(sh);
      },
      key(e, sh) {
        if (e.code === 'KeyP' && !e.repeat) { SP.onButton('pass', sh); return true; }
        return false;
      },
      pick(p, touchMode, m) {
        if (!m) return -1;
        const n = m.cfg.n, G = geo(n);
        let y = p.y;
        if (touchMode) y -= G.cell * 1.5 * clamp01((G.y0 + G.span - p.y) / (G.cell * 3));
        const c = Math.round((p.x - G.x0) / G.cell), r = Math.round((y - G.y0) / G.cell);
        if (c < 0 || c >= n || r < 0 || r >= n) return -1;
        if (Math.hypot(p.x - (G.x0 + c * G.cell), p.y - (G.y0 + r * G.cell)) > G.cell * 1.7 && !touchMode) return -1;
        return m.g.P.pt(r, c);
      },
      step(cur, dx, dy, m) {
        const P = m.g.P, n = P.n;
        if (cur < 0) return P.pt((n - 1) >> 1, (n - 1) >> 1);
        return P.pt(clamp(P.row(cur) + dy, 0, n - 1), clamp(P.col(cur) + dx, 0, n - 1));
      },
      click(m, pt, me) {
        const g = m.g;
        if (g.phase === 'mark') return g.P.b[pt] > 0 ? { k: 'dead', p: pt } : null;
        if (g.phase !== 'play' || g.P.turn !== me) return null;
        return g.legal(pt) ? { k: 'p', p: pt } : null;
      },
      reject(sh, pt) {
        const m = sh.model, g = m.g;
        if (g.phase !== 'play' || g.P.turn !== sh.me || sh.thinking) return;
        const b = g.P.b[pt];
        if (b > 0) return;
        au.bad();
        if (pt === g.P.ko) api.toast('Ko: you cannot retake immediately');
        else if (g.cfg.rules === 'C' && g.P.b[pt] === 0) {
          const T = E.Pos(g.cfg.n); T.copyFrom(g.P);
          if (T.play(pt, g.P.turn)) api.toast('That would repeat an earlier position'); else api.toast('Suicide is not allowed');
        } else api.toast('Suicide is not allowed');
      },
      start(sh) { const g = sh.model.g; snapB = g.P.b.slice(); pl = {}; capA = []; },
      fx(sh, r, color) {
        const g = sh.model.g, t = now();
        if (r.k === 'move') {
          au.stone(color);
          pl[r.p] = t;
          for (let i = 0; i < r.caps.length; i++) capA.push({ p: r.caps[i], c: 3 - color, t0: t + 40 + i * 28 });
          if (r.caps.length) api.timeout(() => au.capture(r.caps.length), 90);
        } else if (r.k === 'pass') { au.pass(); api.toast(GO_NAMES[color] + ' passes'); }
        else if (r.k === 'mark' || r.k === 'done' || r.k === 'resume') api.sfx('tick');
        snapB = g.P.b.slice();
        sh.dirty();
      },
      fxLoad(sh, before) {
        const g = sh.model.g, b = g.P.b, t = now();
        let added = 0, removed = 0;
        if (snapB && snapB.length === b.length) {
          for (let i = 0; i < b.length; i++) {
            if (b[i] > 0 && snapB[i] !== b[i]) { pl[i] = t; added++; }
            else if (b[i] === 0 && snapB[i] > 0) { capA.push({ p: i, c: snapB[i], t0: t + 40 + removed * 28 }); removed++; }
          }
        }
        const lastMv = g.moves[g.moves.length - 1];
        if (added) au.stone(g.colorAt(g.moves.length - 1)); else if (lastMv === -1) { au.pass(); api.toast(GO_NAMES[g.colorAt(g.moves.length - 1)] + ' passes'); }
        if (removed) api.timeout(() => au.capture(removed), 90);
        snapB = b.slice();
        sh.dirty();
      },
      busy(sh) {
        const t = now();
        let any = false;
        for (const k in pl) { if (t - pl[k] > 260) delete pl[k]; else any = true; }
        capA = capA.filter(a => t - a.t0 < 420);
        return any || capA.length > 0;
      },
      result(m, me) {
        const g = m.g, r = g.res, mv = g.moves.length;
        if (r.by === 'resign') {
          const loser = 3 - r.winner;
          return { winner: r.winner, why: GO_NAMES[loser] + ' resigned', text: GO_NAMES[loser] + ' resigned after ' + mv + ' moves.', stats: [['Moves', mv], ['Captured B', g.P.caps[1]], ['Captured W', g.P.caps[2]]], delay: 900 };
        }
        const s = r.score, d = Math.abs(r.diff);
        const fmt = v => Number.isInteger(v) ? v : v.toFixed(1);
        const why = r.winner ? GO_NAMES[r.winner] + ' wins by ' + fmt(d) : 'Jigo';
        const text = (g.cfg.rules === 'C' ? 'Chinese area scoring' : 'Japanese territory scoring') + `: Black ${fmt(s.b.total)}, White ${fmt(s.w.total)} (komi ${s.komi}).`;
        const stats = g.cfg.rules === 'C'
          ? [['Black', fmt(s.b.total)], ['White', fmt(s.w.total)], ['Komi', s.komi]]
          : [['Black', fmt(s.b.total)], ['White', fmt(s.w.total)], ['Territory', s.b.terr + ' / ' + s.w.terr], ['Prisoners', s.b.prisoners + ' / ' + s.w.prisoners]];
        return { winner: r.winner, why, text, stats, delay: 1300 };
      },
      draw(c, sh) {
        const m = sh.model;
        if (!m) return;
        const g = m.g, P = g.P, n = g.cfg.n, G = geo(n), cell = G.cell, sp = getSpr(cell), t = now();
        c.drawImage(getTex(n), 0, 0, BSZ, BSZ);
        const px = p => G.x0 + P.col(p) * cell, py = p => G.y0 + P.row(p) * cell, half = sp.s / 2;
        const put = (p, col, a, sc, ox, oy) => {
          c.globalAlpha = a;
          const x = px(p) + (ox || 0), y = py(p) + (oy || 0), w = sp.s * sc;
          c.drawImage(sp[col], x - w / 2, y - w / 2, w, w);
          c.globalAlpha = 1;
        };
        const jit = p => (((p * 2654435761) >>> 0) / 4294967296 - .5) * .8;
        const marking = g.phase === 'mark' || (g.phase === 'over' && g.res && g.res.by === 'score');
        const sc = marking ? g.score() : null;
        if (sc) {
          for (let i = 0; i < P.pts.length; i++) {
            const p = P.pts[i], o = sc.terr[p];
            if (!o || P.b[p] > 0 && !g.dead[p]) continue;
            const s = cell * .3, x = px(p), y = py(p);
            c.fillStyle = o === 1 ? '#111' : '#f6f2e6'; c.strokeStyle = o === 1 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.55)'; c.lineWidth = 1.2;
            c.fillRect(x - s / 2, y - s / 2, s, s); c.strokeRect(x - s / 2, y - s / 2, s, s);
          }
        }
        for (const a of capA) {
          if (t < a.t0) { put(a.p, a.c, 1, 1); continue; }
          const k = clamp01((t - a.t0) / 360);
          if (k < 1) put(a.p, a.c, 1 - k, 1 - .3 * easeOut(k), 0, -k * 6);
        }
        for (let i = 0; i < P.pts.length; i++) {
          const p = P.pts[i], v = P.b[p];
          if (!v) continue;
          const dd = g.dead[p] && marking;
          let sc2 = 1, al = 1;
          if (pl[p] != null) { const k = clamp01((t - pl[p]) / 170); sc2 = 1 + .2 * (1 - easeOut(k)); al = .45 + .55 * easeOut(k); }
          put(p, v, dd ? .4 : al, sc2, jit(p), jit(p * 7 + 3));
        }
        if (marking) {
          for (let i = 0; i < P.pts.length; i++) {
            const p = P.pts[i];
            if (P.b[p] > 0 && g.dead[p]) {
              const x = px(p), y = py(p), s = cell * .2;
              c.strokeStyle = P.b[p] === 1 ? '#ffd9d9' : '#a3261c'; c.lineWidth = 2.2; c.lineCap = 'round';
              c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke();
            }
          }
        }
        if (+sh.opt.nums) {
          c.font = `800 ${Math.max(9, Math.round(cell * (n > 13 ? .4 : .36)))}px Nunito, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          for (let i = 0; i < P.pts.length; i++) {
            const p = P.pts[i], v = P.b[p], nm = g.num[p];
            if (!v || !nm) continue;
            c.fillStyle = v === 1 ? '#f1ede2' : '#1c1a17';
            c.fillText(String(nm), px(p) + jit(p), py(p) + jit(p * 7 + 3) + 1);
          }
        }
        const lm = g.moves.length ? g.moves[g.moves.length - 1] : -1;
        if (lm >= 0 && g.phase !== 'mark' && !(+sh.opt.nums)) {
          c.strokeStyle = P.b[lm] === 1 ? '#f3f0e6' : '#202020'; c.lineWidth = Math.max(1.6, cell * .06);
          c.beginPath(); c.arc(px(lm) + jit(lm), py(lm) + jit(lm * 7 + 3), cell * .2, 0, 7); c.stroke();
        } else if (lm >= 0 && g.phase !== 'mark') {
          c.strokeStyle = '#e0473a'; c.lineWidth = 2.2;
          c.beginPath(); c.arc(px(lm), py(lm), cell * .44, 0, 7); c.stroke();
        }
        if (g.phase === 'play' && P.ko >= 0 && P.b[P.ko] === 0) {
          const s = cell * .26;
          c.strokeStyle = '#d8362b'; c.lineWidth = 2.4; c.strokeRect(px(P.ko) - s, py(P.ko) - s, s * 2, s * 2);
        }
        const h = sh.hover;
        if (h >= 0 && !sh.over) {
          if (g.phase === 'play' && P.turn === sh.me && !sh.thinking) {
            if (P.b[h] === 0) {
              const ok = g.legal(h);
              if (ok) put(h, sh.me, .55, 1);
              else if (sh.drag) {
                c.strokeStyle = '#d8362b'; c.lineWidth = 3; c.lineCap = 'round'; const x = px(h), y = py(h), s = cell * .22;
                c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke();
              }
            }
          } else if (g.phase === 'mark' && P.b[h] > 0) {
            c.strokeStyle = '#d9a441'; c.lineWidth = 2.2;
            for (const q of P.group(h)) { c.beginPath(); c.arc(px(q), py(q), cell * .5, 0, 7); c.stroke(); }
          }
        }
        if (sh.cursor >= 0) {
          const x = px(sh.cursor), y = py(sh.cursor), s = cell * .5;
          c.save(); c.strokeStyle = '#4aa8ff'; c.lineWidth = 2.6; c.shadowColor = 'rgba(74,168,255,.8)'; c.shadowBlur = 8;
          rr(c, x - s, y - s, s * 2, s * 2, 6); c.stroke(); c.restore();
        }
      }
    };
    stoneShell(root, api, SP).start();
    return { destroy() { killWk(); if (wurl) URL.revokeObjectURL(wurl); } };
  }
  const GO_HELP = 'Click or tap an intersection · drag on touch to aim · arrows + <kbd>Enter</kbd> · <kbd>P</kbd> pass · <kbd>U</kbd> undo · <kbd>N</kbd> new game';
  Ameplay.register({
    id: 'go',
    title: 'Go',
    category: 'Board',
    blurb: 'Surround territory on a wooden goban with real Go rules and a Monte Carlo AI.',
    help: GO_HELP,
    better: 'high',
    format: winsFmt,
    width: 760,
    engine: { goEngine },
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20h48M8 44h48M20 8v48M44 8v48"/><circle cx="20" cy="20" r="7" fill="currentColor"/><circle cx="44" cy="44" r="7" fill="var(--bg,#fff)"/><circle cx="44" cy="20" r="2" fill="currentColor"/></svg>',
    css: goCss,
    mount: mountGo
  });
})();
