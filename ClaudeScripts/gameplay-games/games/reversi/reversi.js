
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

  function chessCore() {
    const INF = 1e9, WIN = 100000, now = () => performance.now();
    const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
    const CV = [0, 100, 320, 330, 500, 900, 0], PHASE = [0, 0, 1, 1, 2, 4, 0], SEEV = [0, 100, 320, 330, 500, 900, 20000];
    const MGV = [0, 86, 325, 345, 480, 1000, 0], EGV = [0, 110, 292, 312, 528, 955, 0];
    const KN = [-33, -31, -18, -14, 14, 18, 31, 33], KG = [-17, -16, -15, -1, 1, 15, 16, 17], DG = [-17, -15, 15, 17], OR = [-16, -1, 1, 16];
    const CM = new Uint8Array(128).fill(15); CM[0] = 13; CM[7] = 14; CM[4] = 12; CM[112] = 7; CM[119] = 11; CM[116] = 3;
    const MGT = [null,
      [0, 0, 0, 0, 0, 0, 0, 0, 42, 46, 46, 50, 50, 46, 46, 42, 10, 14, 20, 30, 30, 20, 14, 10, 0, 4, 9, 22, 22, 9, 4, 0, -4, 0, 5, 18, 18, 5, 0, -4, -4, -2, 2, 6, 6, 0, 0, -4, -6, 0, 0, -14, -14, 6, 10, -4, 0, 0, 0, 0, 0, 0, 0, 0],
      [-60, -30, -20, -15, -15, -20, -30, -60, -30, -15, 0, 5, 5, 0, -15, -30, -20, 5, 15, 20, 20, 15, 5, -20, -15, 10, 20, 28, 28, 20, 10, -15, -15, 5, 18, 24, 24, 18, 5, -15, -20, 0, 12, 14, 14, 12, 0, -20, -30, -15, 0, 5, 5, 0, -15, -30, -55, -25, -20, -15, -15, -20, -25, -55],
      [-20, -8, -10, -10, -10, -10, -8, -20, -10, 5, 0, 0, 0, 0, 5, -10, -6, 8, 10, 10, 10, 10, 8, -6, -4, 4, 12, 14, 14, 12, 4, -4, -4, 10, 10, 14, 14, 10, 10, -4, 0, 10, 10, 10, 10, 10, 10, 0, -4, 15, 4, 4, 4, 4, 15, -4, -20, -6, -12, -8, -8, -12, -6, -20],
      [5, 10, 10, 12, 12, 10, 10, 5, 20, 25, 25, 25, 25, 25, 25, 20, -5, 0, 0, 0, 0, 0, 0, -5, -8, -4, 0, 0, 0, 0, -4, -8, -10, -5, 0, 0, 0, 0, -5, -10, -10, -5, 0, 0, 0, 0, -5, -10, -12, -6, 0, 2, 2, 0, -6, -12, -4, -2, 4, 8, 8, 6, -6, -6],
      [-15, -10, -5, 0, 0, -5, -10, -15, -10, -10, 0, 0, 0, 0, -10, -10, -8, 0, 4, 4, 4, 4, 0, -8, -4, 0, 4, 6, 6, 4, 0, -4, -4, 0, 4, 6, 6, 4, 0, -4, -8, 2, 4, 4, 4, 4, 0, -8, -10, 0, 4, 2, 2, 0, -2, -10, -18, -12, -8, 0, -4, -12, -12, -18],
      [-60, -70, -70, -80, -80, -70, -70, -60, -50, -60, -60, -70, -70, -60, -60, -50, -40, -50, -50, -60, -60, -50, -50, -40, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -25, -25, -20, -20, -10, 10, 10, -5, -15, -15, -10, 12, 10, 15, 30, 8, -15, -5, -10, 32, 18]];
    const EGT = [null,
      [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 30, 30, 30, 30, 30, 30, 30, 30, 15, 15, 15, 15, 15, 15, 15, 15, 6, 6, 6, 6, 6, 6, 6, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [-40, -25, -15, -10, -10, -15, -25, -40, -25, -10, 0, 4, 4, 0, -10, -25, -15, 2, 10, 14, 14, 10, 2, -15, -10, 6, 14, 18, 18, 14, 6, -10, -10, 4, 12, 16, 16, 12, 4, -10, -15, 0, 6, 10, 10, 6, 0, -15, -25, -10, 0, 2, 2, 0, -10, -25, -40, -25, -15, -10, -10, -15, -25, -40],
      [-15, -8, -6, -4, -4, -6, -8, -15, -8, 0, 2, 4, 4, 2, 0, -8, -6, 2, 6, 8, 8, 6, 2, -6, -4, 4, 8, 10, 10, 8, 4, -4, -4, 4, 8, 10, 10, 8, 4, -4, -6, 2, 6, 8, 8, 6, 2, -6, -8, 0, 2, 4, 4, 2, 0, -8, -15, -8, -6, -4, -4, -6, -8, -15],
      [6, 6, 8, 8, 8, 8, 6, 6, 14, 16, 16, 16, 16, 16, 16, 14, 4, 4, 4, 4, 4, 4, 4, 4, 2, 2, 2, 2, 2, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, -2, -2, -2, -2, -2, -2, -2, -2, -4, -4, -4, -4, -4, -4, -4, -4, -6, -4, -2, 0, 0, -2, -4, -6],
      [-20, -12, -8, -5, -5, -8, -12, -20, -12, -4, 4, 8, 8, 4, -4, -12, -8, 4, 12, 16, 16, 12, 4, -8, -5, 8, 16, 22, 22, 16, 8, -5, -5, 8, 16, 22, 22, 16, 8, -5, -8, 4, 12, 16, 16, 12, 4, -8, -12, -4, 4, 8, 8, 4, -4, -12, -20, -12, -8, -5, -5, -8, -12, -20],
      [-50, -35, -25, -20, -20, -25, -35, -50, -30, -12, 0, 5, 5, 0, -12, -30, -25, 0, 18, 25, 25, 18, 0, -25, -20, 5, 25, 35, 35, 25, 5, -20, -20, 5, 25, 35, 35, 25, 5, -20, -25, 0, 18, 25, 25, 18, 0, -25, -30, -15, 0, 5, 5, 0, -15, -30, -50, -35, -25, -20, -20, -25, -35, -50]];
    const TMG = [], TEG = [];
    for (let p = -6; p <= 6; p++) {
      const m = new Int16Array(128), e = new Int16Array(128);
      if (p) for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } const a = Math.abs(p), r = sq >> 4, f = sq & 7, i = p > 0 ? (7 - r) * 8 + f : r * 8 + f, s = Math.sign(p); m[sq] = s * (MGV[a] + MGT[a][i]); e[sq] = s * (EGV[a] + EGT[a][i]); }
      TMG[p + 6] = m; TEG[p + 6] = e;
    }
    const PPM = [0, 0, 4, 10, 20, 34, 54, 0], PPE = [0, 0, 10, 18, 34, 58, 96, 0];
    const MOBM = [0, 0, 4, 5, 2, 1], MOBE = [0, 0, 4, 5, 4, 2], MOB0 = [0, 0, 4, 6, 6, 12], KATW = [0, 0, 2, 2, 3, 5];
    const SAFE = new Int16Array(100);
    for (let i = 0; i < 100; i++) SAFE[i] = Math.min(480, i * i / 4 | 0);
    const LMR = new Int8Array(64 * 64);
    for (let d = 1; d < 64; d++) for (let n = 1; n < 64; n++) LMR[d * 64 + n] = Math.floor(.75 + Math.log(d) * Math.log(n) / 2.25);
    const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    const FILES = 'abcdefgh', PCH = 'kqrbnp.PNBRQK';
    const sqName = sq => FILES[sq & 7] + ((sq >> 4) + 1);
    const ZA = new Int32Array(13 * 128), ZB = new Int32Array(13 * 128), ZCA = new Int32Array(16), ZCB = new Int32Array(16), ZEA = new Int32Array(128), ZEB = new Int32Array(128);
    const zr = rng(918273645), R32 = () => (zr() * 4294967296) | 0;
    for (let i = 0; i < ZA.length; i++) { ZA[i] = R32(); ZB[i] = R32(); }
    for (let i = 0; i < 16; i++) { ZCA[i] = R32(); ZCB[i] = R32(); }
    for (let i = 0; i < 128; i++) { ZEA[i] = R32(); ZEB[i] = R32(); }
    const ZSA = R32(), ZSB = R32();
    const BOOK = [
      'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8 h2h3',
      'e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6 d4e5 d6f5',
      'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8',
      'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8 f1e1 d7d6',
      'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 b2b4 c5b4 c2c3 b4a5 d2d4',
      'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7',
      'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5 f1d3',
      'e2e4 e7e5 b1c3 g8f6 f2f4 d7d5 f4e5 f6e4 g1f3',
      'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5 d4b3 c8e6',
      'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7 f2f3 e8g8 d1d2 b8c6',
      'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 d7d6 c1g5 e7e6',
      'e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d8c7 c1e3 a7a6',
      'e2e4 c7c5 c2c3 g8f6 e4e5 f6d5 d2d4 c5d4 g1f3 b8c6',
      'e2e4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 d2d3 d7d6',
      'e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7 g5e7 d8e7',
      'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6 a2a3',
      'e2e4 e7e6 d2d4 d7d5 b1d2 g8f6 e4e5 f6d7 f1d3 c7c5 c2c3',
      'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6 g1f3 b8d7',
      'e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5',
      'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c8f5 f1c4 e7e6',
      'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8 e1g1',
      'e2e4 g7g6 d2d4 f8g7 b1c3 d7d6 g1f3 g8f6',
      'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3 h7h6 g5h4 b7b6',
      'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5 e1g1 a7a6',
      'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5 e2e3 e7e6',
      'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6 e2e3 c8f5 b1c3 e7e6',
      'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5 e1g1 b8c6',
      'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5 g1f3 c7c5',
      'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4 d1c2 e8g8 a2a3 b4c3 c2c3',
      'd2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7 e1g1 e8g8',
      'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7 g1f3 c7c5',
      'd2d4 g8f6 c2c4 e7e6 g2g3 d7d5 f1g2 f8e7 g1f3 e8g8 e1g1 d5c4',
      'd2d4 g8f6 c2c4 c7c5 d4d5 e7e6 b1c3 e6d5 c4d5 d7d6 e2e4 g7g6',
      'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 c7c5 c2c3 b8c6 b1d2',
      'd2d4 g8f6 c1f4 d7d5 e2e3 c7c5 c2c3 b8c6 g1f3',
      'd2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 f8e7 e1g1 e8g8 c2c4 d7d6',
      'd2d4 d7d5 g1f3 g8f6 c2c4 e7e6 b1c3 c7c6 e2e3 b8d7',
      'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6',
      'c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 e1g1 e8g8',
      'c2c4 g8f6 b1c3 e7e6 e2e4 d7d5 e4e5 d5d4',
      'g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7 d2d3 e8g8 b1d2 c7c5',
      'g1f3 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 d2d4 e8g8'
    ].map(l => l.split(' '));
    const uciSq = s => (s.charCodeAt(1) - 49) * 16 + s.charCodeAt(0) - 97;

    function chessEngine(tb) {
      const b = new Int8Array(128);
      let side = 1, cast = 0, ep = -1, half = 0, kw = 4, kb = 116, sp = 0, hA = 0, hB = 0;
      const U = 4096, uM = new Int32Array(U), uC = new Int8Array(U), uCa = new Uint8Array(U), uEp = new Int16Array(U), uH = new Int16Array(U), uHA = new Int32Array(U), uHB = new Int32Array(U);
      const T = {}, killers = new Int32Array(512), hist = new Int32Array(13 * 128), cmv = new Int32Array(13 * 128), evs = new Int32Array(256), MB = [], SB = [], QB = [];
      for (let i = 0; i < 160; i++) { MB.push([]); SB.push([]); QB.push([]); }
      const TS = 1 << (tb || 19), TMASK = TS - 1, TK = new Int32Array(TS), TV = new Int32Array(TS), TMv = new Int32Array(TS), TD = new Int8Array(TS), TF = new Int8Array(TS);
      const game = [];

      function rehash() {
        hA = 0; hB = 0;
        for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } if (b[sq]) { const z = (b[sq] + 6) * 128 + sq; hA ^= ZA[z]; hB ^= ZB[z]; } }
        hA ^= ZCA[cast]; hB ^= ZCB[cast];
        if (ep >= 0) { hA ^= ZEA[ep]; hB ^= ZEB[ep]; }
        if (side < 0) { hA ^= ZSA; hB ^= ZSB; }
      }
      function load(fen) {
        b.fill(0); sp = 0; game.length = 0;
        const [pl, sd, cs = '-', e = '-', hm = '0'] = fen.trim().split(/\s+/);
        let r = 7, f = 0;
        for (const ch of pl) {
          if (ch === '/') { r--; f = 0; } else if (ch >= '1' && ch <= '8') f += +ch;
          else { const t = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1, sq = r * 16 + f, w = ch < 'a'; b[sq] = w ? t : -t; if (t === 6) { if (w) kw = sq; else kb = sq; } f++; }
        }
        side = sd === 'b' ? -1 : 1;
        cast = (cs.includes('K') ? 1 : 0) | (cs.includes('Q') ? 2 : 0) | (cs.includes('k') ? 4 : 0) | (cs.includes('q') ? 8 : 0);
        ep = e !== '-' ? e.charCodeAt(0) - 97 + (e.charCodeAt(1) - 49) * 16 : -1;
        half = +hm || 0;
        rehash();
      }
      function attacked(sq, by) {
        const pd = sq - 16 * by;
        if (!((pd - 1) & 0x88) && b[pd - 1] === by) return true;
        if (!((pd + 1) & 0x88) && b[pd + 1] === by) return true;
        for (let i = 0; i < 8; i++) { const s = sq + KN[i]; if (!(s & 0x88) && b[s] === 2 * by) return true; }
        for (let i = 0; i < 8; i++) { const s = sq + KG[i]; if (!(s & 0x88) && b[s] === 6 * by) return true; }
        for (let i = 0; i < 4; i++) { const d = DG[i]; let s = sq + d; while (!(s & 0x88)) { const q = b[s]; if (q) { if (q === 3 * by || q === 5 * by) return true; break; } s += d; } }
        for (let i = 0; i < 4; i++) { const d = OR[i]; let s = sq + d; while (!(s & 0x88)) { const q = b[s]; if (q) { if (q === 4 * by || q === 5 * by) return true; break; } s += d; } }
        return false;
      }
      function lva(sq, by) {
        const pd = sq - 16 * by;
        if (!((pd - 1) & 0x88) && b[pd - 1] === by) return pd - 1;
        if (!((pd + 1) & 0x88) && b[pd + 1] === by) return pd + 1;
        for (let i = 0; i < 8; i++) { const s = sq + KN[i]; if (!(s & 0x88) && b[s] === 2 * by) return s; }
        let qq = -1, rq = -1;
        for (let i = 0; i < 4; i++) { const d = DG[i]; let s = sq + d; while (!(s & 0x88)) { const q = b[s]; if (q) { if (q === 3 * by) return s; if (q === 5 * by && qq < 0) qq = s; break; } s += d; } }
        for (let i = 0; i < 4; i++) { const d = OR[i]; let s = sq + d; while (!(s & 0x88)) { const q = b[s]; if (q) { if (q === 4 * by && rq < 0) rq = s; if (q === 5 * by && qq < 0) qq = s; break; } s += d; } }
        if (rq >= 0) return rq;
        if (qq >= 0) return qq;
        for (let i = 0; i < 8; i++) { const s = sq + KG[i]; if (!(s & 0x88) && b[s] === 6 * by) return s; }
        return -1;
      }
      const sw = new Int32Array(40), sR = new Int16Array(40), sP = new Int8Array(40);
      function see(m) {
        const from = m & 127, to = m >> 7 & 127;
        let n = 0, d = 0, s = b[from] > 0 ? 1 : -1, fq = from, av = SEEV[b[from] < 0 ? -b[from] : b[from]];
        sw[0] = m >> 17 === 2 ? 100 : SEEV[b[to] < 0 ? -b[to] : b[to]];
        for (;;) {
          d++;
          sw[d] = av - sw[d - 1];
          if (Math.max(-sw[d - 1], sw[d]) < 0) break;
          sR[n] = fq; sP[n++] = b[fq]; b[fq] = 0;
          s = -s;
          fq = lva(to, s);
          if (fq < 0) break;
          av = SEEV[b[fq] < 0 ? -b[fq] : b[fq]];
        }
        while (--d) sw[d - 1] = -Math.max(-sw[d - 1], sw[d]);
        for (let i = 0; i < n; i++) b[sR[i]] = sP[i];
        return sw[0];
      }
      function gen(out, caps) {
        const us = side;
        for (let sq = 0; sq < 120; sq++) {
          if (sq & 0x88) { sq += 7; continue; }
          const p = b[sq] * us;
          if (p <= 0) continue;
          if (p === 1) {
            const dir = 16 * us, r = sq >> 4, promo = us === 1 ? r === 6 : r === 1, one = sq + dir;
            if (!b[one]) {
              if (promo) { out.push(sq | one << 7 | 5 << 14); if (!caps) for (let z = 4; z >= 2; z--) out.push(sq | one << 7 | z << 14); }
              else if (!caps) { out.push(sq | one << 7); if ((us === 1 ? r === 1 : r === 6) && !b[one + dir]) out.push(sq | (one + dir) << 7 | 1 << 17); }
            }
            for (let k = -1; k <= 1; k += 2) {
              const to = one + k;
              if (to & 0x88) continue;
              const q = b[to];
              if (q * us < 0) {
                if (promo) { out.push(sq | to << 7 | 5 << 14); if (!caps) for (let z = 4; z >= 2; z--) out.push(sq | to << 7 | z << 14); }
                else out.push(sq | to << 7);
              } else if (to === ep && !q) out.push(sq | to << 7 | 2 << 17);
            }
          } else if (p === 2 || p === 6) {
            const D = p === 2 ? KN : KG;
            for (let i = 0; i < 8; i++) {
              const to = sq + D[i];
              if (to & 0x88) continue;
              const q = b[to] * us;
              if (q > 0 || (caps && !q)) continue;
              out.push(sq | to << 7);
            }
            if (p === 6 && !caps) {
              if (us === 1 && sq === 4) {
                if ((cast & 1) && !b[5] && !b[6] && b[7] === 4 && !attacked(4, -1) && !attacked(5, -1)) out.push(4 | 6 << 7 | 3 << 17);
                if ((cast & 2) && !b[3] && !b[2] && !b[1] && b[0] === 4 && !attacked(4, -1) && !attacked(3, -1)) out.push(4 | 2 << 7 | 3 << 17);
              } else if (us === -1 && sq === 116) {
                if ((cast & 4) && !b[117] && !b[118] && b[119] === -4 && !attacked(116, 1) && !attacked(117, 1)) out.push(116 | 118 << 7 | 3 << 17);
                if ((cast & 8) && !b[115] && !b[114] && !b[113] && b[112] === -4 && !attacked(116, 1) && !attacked(115, 1)) out.push(116 | 114 << 7 | 3 << 17);
              }
            }
          } else {
            const D = p === 3 ? DG : p === 4 ? OR : KG, nd = p === 5 ? 8 : 4;
            for (let i = 0; i < nd; i++) {
              const d = D[i];
              let to = sq + d;
              while (!(to & 0x88)) {
                const q = b[to] * us;
                if (q > 0) break;
                if (q < 0) { out.push(sq | to << 7); break; }
                if (!caps) out.push(sq | to << 7);
                to += d;
              }
            }
          }
        }
      }
      function make(m) {
        const from = m & 127, to = m >> 7 & 127, pr = m >> 14 & 7, fl = m >> 17, p = b[from], np = pr ? pr * side : p;
        let cap = b[to];
        uM[sp] = m; uCa[sp] = cast; uEp[sp] = ep; uH[sp] = half; uHA[sp] = hA; uHB[sp] = hB;
        let z = (p + 6) * 128 + from; hA ^= ZA[z]; hB ^= ZB[z];
        z = (np + 6) * 128 + to; hA ^= ZA[z]; hB ^= ZB[z];
        if (cap) { z = (cap + 6) * 128 + to; hA ^= ZA[z]; hB ^= ZB[z]; }
        b[to] = np; b[from] = 0;
        if (fl === 2) { const cs = to - 16 * side; cap = b[cs]; z = (cap + 6) * 128 + cs; hA ^= ZA[z]; hB ^= ZB[z]; b[cs] = 0; }
        else if (fl === 3) {
          const rf = to > from ? from + 3 : from - 4, rt = to > from ? from + 1 : from - 1, rk = b[rf];
          z = (rk + 6) * 128 + rf; hA ^= ZA[z]; hB ^= ZB[z]; z = (rk + 6) * 128 + rt; hA ^= ZA[z]; hB ^= ZB[z];
          b[rt] = rk; b[rf] = 0;
        }
        uC[sp++] = cap;
        if (p === 6) kw = to; else if (p === -6) kb = to;
        if (ep >= 0) { hA ^= ZEA[ep]; hB ^= ZEB[ep]; }
        ep = fl === 1 ? from + 16 * side : -1;
        if (ep >= 0) { hA ^= ZEA[ep]; hB ^= ZEB[ep]; }
        half = p === 1 || p === -1 || cap ? 0 : half + 1;
        hA ^= ZCA[cast]; hB ^= ZCB[cast];
        cast &= CM[from] & CM[to];
        hA ^= ZCA[cast] ^ ZSA; hB ^= ZCB[cast] ^ ZSB;
        side = -side;
      }
      function unmake() {
        const m = uM[--sp], from = m & 127, to = m >> 7 & 127, pr = m >> 14 & 7, fl = m >> 17;
        side = -side;
        const p = pr ? side : b[to];
        b[from] = p;
        if (fl === 2) { b[to] = 0; b[to - 16 * side] = uC[sp]; }
        else {
          b[to] = uC[sp];
          if (fl === 3) { if (to > from) { b[from + 3] = b[from + 1]; b[from + 1] = 0; } else { b[from - 4] = b[from - 1]; b[from - 1] = 0; } }
        }
        if (p === 6) kw = from; else if (p === -6) kb = from;
        cast = uCa[sp]; ep = uEp[sp]; half = uH[sp]; hA = uHA[sp]; hB = uHB[sp];
      }
      function makeNull() {
        uM[sp] = 0; uCa[sp] = cast; uEp[sp] = ep; uH[sp] = half; uHA[sp] = hA; uHB[sp] = hB; uC[sp++] = 0;
        if (ep >= 0) { hA ^= ZEA[ep]; hB ^= ZEB[ep]; ep = -1; }
        hA ^= ZSA; hB ^= ZSB; half = 0; side = -side;
      }
      function unmakeNull() { sp--; side = -side; ep = uEp[sp]; half = uH[sp]; hA = uHA[sp]; hB = uHB[sp]; }
      const inCheck = () => attacked(side === 1 ? kw : kb, -side);
      const illegal = () => attacked(side === 1 ? kb : kw, side);
      function legal() {
        const ms = [], out = [];
        gen(ms, false);
        for (const m of ms) { make(m); if (!illegal()) out.push(m); unmake(); }
        return out;
      }
      function perft(d) {
        if (!d) return 1;
        const ms = [];
        gen(ms, false);
        let n = 0;
        for (const m of ms) { make(m); if (!illegal()) n += d === 1 ? 1 : perft(d - 1); unmake(); }
        return n;
      }
      const wpf = new Int8Array(8), bpf = new Int8Array(8), wMin = new Int8Array(8), wMax = new Int8Array(8), bMin = new Int8Array(8), bMax = new Int8Array(8), wPA = new Uint8Array(128), bPA = new Uint8Array(128);
      const cnt = new Int32Array(14);
      const dist = (a, c) => Math.max(Math.abs((a & 7) - (c & 7)), Math.abs((a >> 4) - (c >> 4)));
      function evaluate() {
        let mg = 0, eg = 0, ph = 0, npw = 0, npb = 0, wbc = 0, bbc = 0;
        wpf.fill(0); bpf.fill(0); wMin.fill(9); bMin.fill(9); wMax.fill(-1); bMax.fill(-1); wPA.fill(0); bPA.fill(0); cnt.fill(0);
        for (let sq = 0; sq < 120; sq++) {
          if (sq & 0x88) { sq += 7; continue; }
          const p = b[sq];
          if (!p) continue;
          mg += TMG[p + 6][sq]; eg += TEG[p + 6][sq];
          cnt[p + 6]++;
          const f = sq & 7, r = sq >> 4;
          if (p === 1) { wpf[f]++; if (r < wMin[f]) wMin[f] = r; if (r > wMax[f]) wMax[f] = r; if (!((sq + 15) & 0x88)) wPA[sq + 15] = 1; if (!((sq + 17) & 0x88)) wPA[sq + 17] = 1; }
          else if (p === -1) { bpf[f]++; if (r < bMin[f]) bMin[f] = r; if (r > bMax[f]) bMax[f] = r; if (!((sq - 15) & 0x88)) bPA[sq - 15] = 1; if (!((sq - 17) & 0x88)) bPA[sq - 17] = 1; }
          else if (p > 0) { if (p < 6) { ph += PHASE[p]; npw += CV[p]; if (p === 3) wbc |= 1 << ((r + f) & 1); } }
          else if (p > -6) { ph += PHASE[-p]; npb += CV[-p]; if (p === -3) bbc |= 1 << ((r + f) & 1); }
        }
        if (ph > 24) ph = 24;
        if (cnt[9] >= 2) { mg += 30; eg += 50; }
        if (cnt[3] >= 2) { mg -= 30; eg -= 50; }
        for (let f = 0; f < 8; f++) {
          const wn = wpf[f], bn = bpf[f];
          if (wn > 1) { mg -= 10 * (wn - 1); eg -= 20 * (wn - 1); }
          if (bn > 1) { mg += 10 * (bn - 1); eg += 20 * (bn - 1); }
          const lw = f > 0 ? wpf[f - 1] : 0, rw = f < 7 ? wpf[f + 1] : 0, lb = f > 0 ? bpf[f - 1] : 0, rb = f < 7 ? bpf[f + 1] : 0;
          if (wn && !lw && !rw) { mg -= 10 * wn; eg -= 12 * wn; }
          if (bn && !lb && !rb) { mg += 10 * bn; eg += 12 * bn; }
          if (wn) {
            const r = wMax[f];
            let free = true;
            for (let g = f > 0 ? f - 1 : 0; g <= (f < 7 ? f + 1 : 7) && free; g++) if (bpf[g] && bMax[g] > r) free = false;
            if (free) {
              const sq = r * 16 + f, fr = sq + 16;
              let e = PPE[r];
              if (r >= 3) e += (dist(kb, fr) * 4 - dist(kw, fr) * 2) * (r - 2);
              if (b[fr]) e -= PPE[r] / 3 | 0;
              else if (!npb && r >= 3) { const pr = 112 + f, dd = 7 - r + (side < 0 ? 1 : 0); if (dist(kb, pr) > dd) e += 300; }
              mg += PPM[r]; eg += e;
            }
          }
          if (bn) {
            const r = bMin[f], rr = 7 - r;
            let free = true;
            for (let g = f > 0 ? f - 1 : 0; g <= (f < 7 ? f + 1 : 7) && free; g++) if (wpf[g] && wMin[g] < r) free = false;
            if (free) {
              const sq = r * 16 + f, fr = sq - 16;
              let e = PPE[rr];
              if (rr >= 3) e += (dist(kw, fr) * 4 - dist(kb, fr) * 2) * (rr - 2);
              if (b[fr]) e -= PPE[rr] / 3 | 0;
              else if (!npw && rr >= 3) { const pr = f, dd = 7 - rr + (side > 0 ? 1 : 0); if (dist(kw, pr) > dd) e += 300; }
              mg -= PPM[rr]; eg -= e;
            }
          }
        }
        if (T.xe) {
          let attW = 0, unW = 0, attB = 0, unB = 0;
          const wkf = kw & 7, wkr = kw >> 4, bkf = kb & 7, bkr = kb >> 4;
          for (let sq = 0; sq < 120; sq++) {
            if (sq & 0x88) { sq += 7; continue; }
            const p = b[sq], a = p < 0 ? -p : p;
            if (a < 2 || a > 5) continue;
            const us = p > 0 ? 1 : -1, pa = us > 0 ? bPA : wPA, ef = us > 0 ? bkf : wkf, er = us > 0 ? bkr : wkr;
            let c = 0, hit = 0;
            if (a === 2) {
              for (let i = 0; i < 8; i++) {
                const to = sq + KN[i];
                if (to & 0x88 || b[to] * us > 0) continue;
                if (!pa[to]) c++;
                const df = (to & 7) - ef, dr = (to >> 4) - er;
                if (df * df < 2 && dr * dr < 2) hit++;
              }
            } else {
              const D = a === 3 ? DG : a === 4 ? OR : KG, nd = a === 5 ? 8 : 4;
              for (let i = 0; i < nd; i++) {
                const dd = D[i];
                let to = sq + dd;
                while (!(to & 0x88)) {
                  const q = b[to];
                  if (q * us > 0) break;
                  if (!pa[to]) c++;
                  const df = (to & 7) - ef, dr = (to >> 4) - er;
                  if (df * df < 2 && dr * dr < 2) hit++;
                  if (q) break;
                  to += dd;
                }
              }
              if (a === 4) {
                const f = sq & 7, own = us > 0 ? wpf[f] : bpf[f], opp = us > 0 ? bpf[f] : wpf[f];
                if (!own) { if (!opp) { mg += 25 * us; eg += 10 * us; } else { mg += 12 * us; eg += 6 * us; } }
              }
            }
            mg += us * MOBM[a] * (c - MOB0[a]); eg += us * MOBE[a] * (c - MOB0[a]);
            if (hit) { if (us > 0) { attW++; unW += KATW[a] * hit + (a === 5 ? 2 : 0); } else { attB++; unB += KATW[a] * hit + (a === 5 ? 2 : 0); } }
          }
          if (attW >= 2 && cnt[11]) mg += SAFE[unW > 99 ? 99 : unW];
          if (attB >= 2 && cnt[1]) mg -= SAFE[unB > 99 ? 99 : unB];
        }
        if (ph > 6) {
          const shield = (k, dir, pawn, pf) => {
            let n = 0;
            const f = k & 7;
            for (let df = -1; df <= 1; df++) {
              const ff = f + df;
              if (ff < 0 || ff > 7) continue;
              const s1 = k + dir + df, s2 = k + 2 * dir + df;
              if (!(s1 & 0x88) && b[s1] === pawn) n += 12; else if (!(s2 & 0x88) && b[s2] === pawn) n += 6; else n -= 8;
              if (!pf[ff]) n -= 10;
            }
            return n;
          };
          if ((kw >> 4) <= 1) mg += shield(kw, 16, 1, wpf);
          else mg -= 20;
          if ((kb >> 4) >= 6) mg -= shield(kb, -16, -1, bpf);
          else mg += 20;
        }
        mg += 12 * side;
        let s = (mg * ph + eg * (24 - ph)) / 24 | 0;
        const wP = cnt[7], bP = cnt[5];
        if (ph < 10 && Math.abs(npw + 100 * wP - npb - 100 * bP) >= 300) {
          const w = npw + 100 * wP > npb + 100 * bP ? 1 : -1, lk = w === 1 ? kb : kw, lf = lk & 7, lr = lk >> 4;
          const kd = Math.abs((kw & 7) - (kb & 7)) + Math.abs((kw >> 4) - (kb >> 4));
          s += w * ((Math.max(3 - lf, lf - 4) + Math.max(3 - lr, lr - 4)) * 14 + (14 - kd) * 6);
        }
        if (s > 0 && !wP && npw - npb < 400) s = npw < 400 ? 0 : s / 8 | 0;
        else if (s < 0 && !bP && npb - npw < 400) s = npb < 400 ? 0 : s / 8 | 0;
        else if (cnt[9] === 1 && cnt[3] === 1 && npw === 330 && npb === 330 && wbc !== bbc) s = s / 2 | 0;
        return s * side;
      }
      function key() {
        let s = '';
        for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } s += PCH[b[sq] + 6]; }
        let e = '-';
        if (ep >= 0) { const ps = ep - 16 * side; if (b[ps - 1] === side || b[ps + 1] === side) e = ep; }
        return s + side + cast + e;
      }
      function insufficient() {
        let minors = 0, knights = 0, bc = 0;
        for (let sq = 0; sq < 120; sq++) {
          if (sq & 0x88) { sq += 7; continue; }
          const p = Math.abs(b[sq]);
          if (!p || p === 6) continue;
          if (p === 1 || p === 4 || p === 5) return false;
          minors++;
          if (p === 2) knights++; else bc |= 1 << (((sq >> 4) + (sq & 7)) & 1);
        }
        return minors <= 1 || (!knights && bc !== 3);
      }
      function canMate(s) {
        let n = 0, kn = 0, bc = 0, opp = 0;
        for (let sq = 0; sq < 120; sq++) {
          if (sq & 0x88) { sq += 7; continue; }
          const p = b[sq] * s;
          if (!p || p === 6 || p === -6) continue;
          if (p < 0) { opp++; continue; }
          if (p === 1 || p === 4 || p === 5) return true;
          n++;
          if (p === 2) kn++; else bc |= 1 << (((sq >> 4) + (sq & 7)) & 1);
        }
        if (!n) return false;
        if (n >= 2) return kn > 0 || bc === 3;
        return opp > 0;
      }
      function san(m, ms) {
        const from = m & 127, to = m >> 7 & 127, pr = m >> 14 & 7, fl = m >> 17, p = Math.abs(b[from]);
        let s;
        if (fl === 3) s = to > from ? 'O-O' : 'O-O-O';
        else {
          const cap = b[to] || fl === 2;
          if (p === 1) s = (cap ? FILES[from & 7] + 'x' : '') + sqName(to) + (pr ? '=' + ' PNBRQ'[pr] : '');
          else {
            let amb = false, sameF = false, sameR = false;
            for (const o of ms) {
              const f2 = o & 127;
              if (f2 !== from && (o >> 7 & 127) === to && Math.abs(b[f2]) === p) { amb = true; if ((f2 & 7) === (from & 7)) sameF = true; if (f2 >> 4 === from >> 4) sameR = true; }
            }
            s = ' PNBRQK'[p] + (amb ? (!sameF ? FILES[from & 7] : !sameR ? String((from >> 4) + 1) : sqName(from)) : '') + (cap ? 'x' : '') + sqName(to);
          }
        }
        make(m);
        if (inCheck()) s += legal().length ? '+' : '#';
        unmake();
        return s;
      }
      function order(ms, ss, ply, ttm) {
        ss.length = ms.length;
        const k1 = killers[ply * 2], k2 = killers[ply * 2 + 1], lm = sp ? uM[sp - 1] : 0, cm = lm ? cmv[(b[lm >> 7 & 127] + 6) * 128 + (lm >> 7 & 127)] : 0;
        for (let i = 0; i < ms.length; i++) {
          const m = ms[i], from = m & 127, to = m >> 7 & 127, cap = b[to], pr = m >> 14 & 7;
          if (m === ttm) ss[i] = 4e6;
          else if (cap) {
            const vv = CV[cap < 0 ? -cap : cap], av = CV[b[from] < 0 ? -b[from] : b[from]];
            ss[i] = (vv >= av || see(m) >= 0 ? 2e6 : -1e6) + vv * 10 - (av >> 4) + (pr === 5 ? 9000 : 0);
          }
          else if (pr) ss[i] = pr === 5 ? 1.9e6 : -1.5e6 + pr;
          else if (m >> 17 === 2) ss[i] = 2e6 + 999;
          else if (m === k1) ss[i] = 1.5e6;
          else if (m === k2) ss[i] = 1.4e6;
          else if (m === cm) ss[i] = 1.3e6;
          else ss[i] = hist[(b[from] + 6) * 128 + to];
        }
      }
      function pick(ms, ss, i) {
        let bi = i, bv = ss[i];
        for (let j = i + 1; j < ms.length; j++) if (ss[j] > bv) { bv = ss[j]; bi = j; }
        if (bi !== i) { const tm = ms[i]; ms[i] = ms[bi]; ms[bi] = tm; const ts = ss[i]; ss[i] = ss[bi]; ss[bi] = ts; }
        return ms[i];
      }
      const tick = () => { if ((++T.nodes & 1023) === 0 && (now() - T.t0 > T.tl || T.nodes > T.max)) T.stop = true; return T.stop; };
      function rep() {
        for (let i = sp - 4; i >= 0 && i >= sp - half; i -= 2) if (uHA[i] === hA && uHB[i] === hB) return true;
        return false;
      }
      const hasPieces = s => { for (let sq = 0; sq < 120; sq++) { if (sq & 0x88) { sq += 7; continue; } const p = b[sq] * s; if (p > 1 && p < 6) return true; } return false; };
      const hb = (i, v) => { hist[i] += v - (hist[i] * (v < 0 ? -v : v) / 16384 | 0); };
      function qs(alpha, beta, ply, qd) {
        if (tick()) return 0;
        if (ply > 120) return evaluate();
        const chk = qd < 2 && inCheck(), ms = MB[ply], ss = SB[ply];
        let best;
        if (chk) {
          best = -WIN + ply;
          ms.length = 0; gen(ms, false); order(ms, ss, ply, 0);
          for (let i = 0; i < ms.length; i++) {
            const m = pick(ms, ss, i);
            make(m);
            if (illegal()) { unmake(); continue; }
            const v = -qs(-beta, -alpha, ply + 1, qd + 1);
            unmake();
            if (T.stop) return 0;
            if (v > best) { best = v; if (v > alpha) { alpha = v; if (v >= beta) return v; } }
          }
          return best;
        }
        const sp0 = evaluate();
        if (sp0 >= beta) return sp0;
        if (sp0 > alpha) alpha = sp0;
        best = sp0;
        ms.length = 0; gen(ms, true); order(ms, ss, ply, 0);
        for (let i = 0; i < ms.length; i++) {
          const m = pick(ms, ss, i);
          if (ss[i] < 0) break;
          const cp = b[m >> 7 & 127];
          if (!(m >> 14 & 7) && sp0 + CV[cp < 0 ? -cp : cp] + 180 < alpha) continue;
          make(m);
          if (illegal()) { unmake(); continue; }
          const v = -qs(-beta, -alpha, ply + 1, qd + 1);
          unmake();
          if (T.stop) return 0;
          if (v > best) { best = v; if (v > alpha) { alpha = v; if (v >= beta) return v; } }
        }
        return best;
      }
      function ab(d, alpha, beta, ply, nullOk) {
        if (tick()) return 0;
        const pv = beta - alpha > 1;
        if (ply) {
          if (half >= 100 || rep()) return 0;
          const ma = -WIN + ply, mb = WIN - ply - 1;
          if (alpha < ma) alpha = ma;
          if (beta > mb) beta = mb;
          if (alpha >= beta) return alpha;
        }
        const chk = inCheck();
        if (chk && ply < 2 * T.rootD + 8) d++;
        if (d <= 0) return qs(alpha, beta, ply, 0);
        if (ply >= 120) return evaluate();
        const ti = hA & TMASK;
        let ttm = 0, ttv = 0, ttf = -1;
        if (TK[ti] === hB) {
          ttm = TMv[ti];
          let v = TV[ti];
          if (v > WIN / 2) v -= ply; else if (v < -WIN / 2) v += ply;
          ttv = v; ttf = TF[ti];
          if (ply && !pv && TD[ti] >= d && (ttf === 0 || (ttf === 1 && v >= beta) || (ttf === 2 && v <= alpha))) return v;
        }
        const X = T.x;
        let st = chk ? -INF : evaluate();
        if (!chk && ttf >= 0 && (ttf === 0 || (ttf === 1 && ttv > st) || (ttf === 2 && ttv < st)) && Math.abs(ttv) < WIN / 2) st = ttv;
        evs[ply] = chk ? (ply >= 2 ? evs[ply - 2] : 0) : st;
        const improving = !chk && ply >= 2 && st > evs[ply - 2];
        if (!pv && !chk && Math.abs(beta) < WIN / 2) {
          if (X && d <= 7 && st - (82 * d - (improving ? 50 : 0)) >= beta) return st;
          if (X && d <= 2 && st + 260 * d < alpha) { const v = qs(alpha, alpha + 1, ply, 0); if (T.stop) return 0; if (v <= alpha) return v; }
          if (nullOk && d >= 3 && st >= beta && hasPieces(side)) {
            const R = 3 + (d >> 2) + Math.min(3, (st - beta) / 200 | 0);
            makeNull();
            const v = -ab(d - 1 - R, -beta, -beta + 1, ply + 1, false);
            unmakeNull();
            if (T.stop) return 0;
            if (v >= beta) return v >= WIN / 2 ? beta : v;
          }
        }
        if (!ttm && d >= 4) d--;
        const ms = MB[ply], ss = SB[ply], qt = QB[ply];
        ms.length = 0; qt.length = 0; gen(ms, false); order(ms, ss, ply, ttm);
        let n = 0, best = -INF, bm = 0;
        const a0 = alpha, k1 = killers[ply * 2], k2 = killers[ply * 2 + 1];
        for (let i = 0; i < ms.length; i++) {
          const m = pick(ms, ss, i), sc = ss[i], to = m >> 7 & 127, hi = (b[m & 127] + 6) * 128 + to;
          const quiet = !b[to] && !(m >> 14 & 7) && m >> 17 !== 2;
          make(m);
          if (illegal()) { unmake(); continue; }
          n++;
          const gc = inCheck();
          if (X && !pv && !chk && !gc && n > 1 && best > -WIN / 2) {
            if (quiet && m !== k1 && m !== k2) {
              if (d <= 5 && n > (improving ? 4 + d * d : 2 + (d * d >> 1))) { unmake(); continue; }
              if (d <= 5 && st + 90 + 100 * d <= alpha) { unmake(); continue; }
              if (d <= 3 && hist[hi] < -3000 * d) { unmake(); continue; }
            } else if (!quiet && sc < 0 && sc > -1.4e6 && d <= 4) { unmake(); continue; }
          }
          let v;
          if (n === 1) v = -ab(d - 1, -beta, -alpha, ply + 1, true);
          else {
            let r = 0;
            if (d >= 3 && n > (pv ? 3 : 2) && (quiet || sc < 0)) {
              r = LMR[(d < 63 ? d : 63) * 64 + (n < 63 ? n : 63)];
              if (!X) r = r > 2 ? 2 : r;
              if (pv) r--;
              if (!improving) r++;
              if (m === k1 || m === k2) r--;
              if (gc || chk) r--;
              if (quiet) r -= hist[hi] / 6000 | 0;
              if (r > d - 2) r = d - 2;
              if (r < 0) r = 0;
            }
            v = -ab(d - 1 - r, -alpha - 1, -alpha, ply + 1, true);
            if (v > alpha && r) v = -ab(d - 1, -alpha - 1, -alpha, ply + 1, true);
            if (v > alpha && v < beta) v = -ab(d - 1, -beta, -alpha, ply + 1, true);
          }
          unmake();
          if (T.stop) return 0;
          if (v > best) {
            best = v; bm = m;
            if (v > alpha) {
              alpha = v;
              if (!ply) T.rootBest = m;
              if (v >= beta) {
                if (quiet) {
                  if (k1 !== m) { killers[ply * 2 + 1] = k1; killers[ply * 2] = m; }
                  const bon = Math.min(1600, 16 * d * d);
                  hb(hi, bon);
                  for (let j = 0; j < qt.length; j++) hb(qt[j], -bon);
                  const lm = sp ? uM[sp - 1] : 0;
                  if (lm) cmv[(b[lm >> 7 & 127] + 6) * 128 + (lm >> 7 & 127)] = m;
                }
                break;
              }
            }
          }
          if (quiet) qt.push(hi);
        }
        if (!n) return chk ? -WIN + ply : 0;
        if (TK[ti] !== hB || TD[ti] <= d || best >= beta) {
          TK[ti] = hB; TD[ti] = d; TMv[ti] = bm;
          TV[ti] = best > WIN / 2 ? best + ply : best < -WIN / 2 ? best - ply : best;
          TF[ti] = best >= beta ? 1 : best > a0 ? 0 : 2;
        }
        return best;
      }
      function bookMove(ms) {
        const opts = [];
        for (const line of BOOK) {
          if (line.length <= game.length) continue;
          let ok = true;
          for (let i = 0; i < game.length && ok; i++) if (line[i] !== game[i]) ok = false;
          if (ok) opts.push(line[game.length]);
        }
        while (opts.length) {
          const i = Math.random() * opts.length | 0, u = opts[i], f = uciSq(u.slice(0, 2)), t = uciSq(u.slice(2, 4));
          const m = ms.find(x => (x & 127) === f && (x >> 7 & 127) === t && !(x >> 14 & 7));
          if (m) return m;
          opts.splice(i, 1);
        }
        return 0;
      }
      function think(o) {
        killers.fill(0);
        for (let i = 0; i < hist.length; i++) hist[i] = hist[i] / 2 | 0;
        const ms = legal();
        if (!ms.length) return null;
        if (o.book) { const bm = bookMove(ms); if (bm) { T.depth = 0; T.book = true; return bm; } }
        T.book = false;
        if (ms.length === 1) { T.depth = 0; return ms[0]; }
        if (o.blunder && Math.random() < o.blunder) return ms[Math.random() * ms.length | 0];
        T.t0 = now(); T.stop = false; T.nodes = 0; T.depth = 0; T.tl = o.time; T.max = o.nodes || 4e7; T.x = !!o.x; T.xe = !!o.xe; T.rootBest = 0; T.score = 0;
        const ti = hA & TMASK, ttm = TK[ti] === hB ? TMv[ti] : 0;
        let best = ms.includes(ttm) ? ttm : ms[0];
        if (!o.noise) {
          let prev = 0;
          for (let d = 1; d <= o.depth; d++) {
            T.rootD = d;
            let delta = 22, a = -INF, bt = INF, v = 0;
            if (d >= 5) { a = prev - delta; bt = prev + delta; }
            for (;;) {
              v = ab(d, a, bt, 0, false);
              if (T.stop) break;
              if (v <= a) { bt = (a + bt) / 2 | 0; a = Math.max(-INF, v - delta); }
              else if (v >= bt) bt = Math.min(INF, v + delta);
              else break;
              delta += delta;
              if (delta > 700) { a = -INF; bt = INF; }
            }
            if (T.rootBest && ms.includes(T.rootBest)) best = T.rootBest;
            if (T.stop) break;
            T.depth = d; T.score = v; prev = v;
            if (Math.abs(v) > WIN / 2 && d >= 8) break;
            if (now() - T.t0 > T.tl * .5) break;
          }
          return best;
        }
        const ss = [];
        order(ms, ss, 0, ttm);
        const idx = ms.map((_, i) => i).sort((a, c) => ss[c] - ss[a]), root = idx.map(i => ms[i]), rs = root.map(() => -INF);
        best = root[0];
        for (let d = 1; d <= o.depth; d++) {
          let alpha = -INF, cur = 0, curV = -INF, done = 0;
          T.rootD = d;
          for (let i = 0; i < root.length; i++) {
            make(root[i]);
            const v0 = -ab(d - 1, -INF, INF, 1, true);
            unmake();
            if (T.stop) break;
            done++;
            const v = v0 + (Math.random() - .5) * 2 * o.noise;
            rs[i] = v;
            if (v > curV) { curV = v; cur = root[i]; if (v > alpha) alpha = v; }
          }
          if (T.stop) break;
          best = cur; T.depth = d; T.score = curV;
          const bi = root.indexOf(cur);
          if (bi > 0) { root.splice(bi, 1); root.unshift(cur); const v = rs.splice(bi, 1)[0]; rs.unshift(v); }
          if (now() - T.t0 > T.tl * .55) break;
        }
        return best;
      }
      function push(m) { game.push(sqName(m & 127) + sqName(m >> 7 & 127) + (m >> 14 & 7 ? 'qrbn'[5 - (m >> 14 & 7)] : '')); make(m); }
      function pop() { game.pop(); unmake(); }
      load(START);
      return { load, perft, legal, make: push, unmake: pop, inCheck, key, san, insufficient, canMate, think, evaluate, see, T, at: sq => b[sq], king: s => s === 1 ? kw : kb, get side() { return side; }, get half() { return half; } };
    }
    return { chessEngine, START, FILES, sqName };
  }
  const { chessEngine, START, FILES, sqName } = chessCore();

  const RV_DR = [-1, -1, -1, 0, 0, 1, 1, 1], RV_DC = [-1, 0, 1, -1, 1, -1, 0, 1];
  const RW = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, -1, -1, -1, -1, -2, 10, 5, -2, -1, -1, -1, -1, -2, 5, 5, -2, -1, -1, -1, -1, -2, 5, 10, -2, -1, -1, -1, -1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100];
  const CORN = [[0, 9, 1, 8], [7, 14, 6, 15], [56, 49, 57, 48], [63, 54, 62, 55]];
  const rvName = i => FILES[i & 7] + ((i >> 3) + 1);
  function reversiEngine() {
    const b = new Int8Array(64), stack = [], T = {};
    let side = 1;
    function reset() { b.fill(0); b[27] = b[36] = -1; b[28] = b[35] = 1; side = 1; stack.length = 0; }
    function flips(i, s, out) {
      if (b[i]) return 0;
      const r = i >> 3, c = i & 7;
      let n = 0;
      for (let k = 0; k < 8; k++) {
        const dr = RV_DR[k], dc = RV_DC[k];
        let rr = r + dr, cc = c + dc, cnt = 0;
        while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === -s) { rr += dr; cc += dc; cnt++; }
        if (cnt && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === s) {
          n += cnt;
          if (out) for (let j = 1; j <= cnt; j++) out.push((r + dr * j) * 8 + c + dc * j);
        }
      }
      return n;
    }
    function moves(s = side) { const out = []; for (let i = 0; i < 64; i++) if (!b[i] && flips(i, s, null)) out.push(i); return out; }
    function make(i) {
      if (i < 0) { stack.push(-1, null); side = -side; return null; }
      const fl = [];
      flips(i, side, fl);
      b[i] = side;
      for (const f of fl) b[f] = side;
      stack.push(i, fl);
      side = -side;
      return fl;
    }
    function unmake() {
      const fl = stack.pop(), i = stack.pop();
      side = -side;
      if (i < 0) return;
      b[i] = 0;
      for (const f of fl) b[f] = -side;
    }
    function count(s) { let n = 0; for (let i = 0; i < 64; i++) if (b[i] === s) n++; return n; }
    function evaluate(mm) {
      let s = 0;
      for (let i = 0; i < 64; i++) if (b[i]) s += b[i] * RW[i];
      for (const [c, x, c1, c2] of CORN) if (b[c]) s -= b[x] * RW[x] + b[c1] * RW[c1] + b[c2] * RW[c2];
      const om = moves(-side).length;
      return s * side + (mm - om) * 7;
    }
    function ab(d, alpha, beta, ply) {
      if ((++T.nodes & 511) === 0 && (now() - T.t0 > T.tl || T.nodes > T.max)) T.stop = true;
      if (T.stop) return 0;
      const ms = moves(side);
      if (!ms.length) {
        if (!moves(-side).length) { const df = count(side) - count(-side); return df > 0 ? WIN + df : df < 0 ? -WIN + df : 0; }
        make(-1);
        const v = -ab(d, -beta, -alpha, ply + 1);
        unmake();
        return v;
      }
      if (d <= 0) return evaluate(ms.length);
      ms.sort((a, c) => RW[c] - RW[a]);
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
    const think = o => deepen(T, moves(side).sort((a, c) => RW[c] - RW[a]), o, make, unmake, ab);
    const snap = () => ({ b: b.slice(), side });
    const restore = s => { b.set(s.b); side = s.side; stack.length = 0; };
    reset();
    return { reset, moves, make, unmake, count, think, snap, restore, T, at: i => b[i], get side() { return side; } };
  }

  function rvCore() {
    const D = [-11, -10, -9, -1, 1, 9, 10, 11], b = new Int8Array(100), fs = new Int8Array(2048), now = () => performance.now();
    const Q = [[100, -20, 10, 5], [-20, -50, -2, -2], [10, -2, 1, 0], [5, -2, 0, 0]], PW = new Int16Array(100), ORD = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const sq = r * 10 + c + 11; PW[sq] = Q[Math.min(r, 7 - r)][Math.min(c, 7 - c)]; ORD.push(sq); }
    ORD.sort((x, y) => PW[y] - PW[x]);
    const EDGE = [[11, 1, 10], [18, -1, 10], [81, 1, -10], [88, -1, -10]], XSQ = [22, 27, 72, 77], CSQ = [[12, 21], [17, 28], [82, 71], [87, 78]];
    let sd = 88172645;
    const r32 = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return sd | 0; };
    const ZA = new Int32Array(200), ZB = new Int32Array(200), FA = new Int32Array(100), FB = new Int32Array(100), SA = r32(), SB = r32();
    for (let i = 0; i < 200; i++) { ZA[i] = r32(); ZB[i] = r32(); }
    for (let i = 0; i < 100; i++) { FA[i] = ZA[i] ^ ZA[i + 100]; FB[i] = ZB[i] ^ ZB[i + 100]; }
    const TS = 1 << 20, TM = TS - 1, TK = new Int32Array(TS), TV = new Int16Array(TS), TD = new Int8Array(TS), TF = new Int8Array(TS), TMv = new Int8Array(TS);
    const ML = [], MS = [];
    for (let i = 0; i < 80; i++) { ML.push(new Int8Array(40)); MS.push(new Int32Array(40)); }
    let diff = 0, emp = 0, hA = 0, hB = 0, sp = 0, nodes = 0, t0 = 0, tl = 0, stop = false;
    function put(sq, s) {
      const o = -s, s0 = sp;
      for (let k = 0; k < 8; k++) {
        const d = D[k];
        let x = sq + d;
        if (b[x] !== o) continue;
        x += d;
        while (b[x] === o) x += d;
        if (b[x] !== s) continue;
        x -= d;
        while (x !== sq) { b[x] = s; fs[sp++] = x; hA ^= FA[x]; hB ^= FB[x]; x -= d; }
      }
      const n = sp - s0;
      if (!n) return 0;
      const z = s > 0 ? sq : sq + 100;
      b[sq] = s; emp--; diff += s * (2 * n + 1); hA ^= ZA[z]; hB ^= ZB[z];
      return n;
    }
    function take(sq, s, n) {
      const z = s > 0 ? sq : sq + 100;
      b[sq] = 0; emp++; diff -= s * (2 * n + 1); hA ^= ZA[z]; hB ^= ZB[z];
      for (let k = 0; k < n; k++) { const x = fs[--sp]; b[x] = -s; hA ^= FA[x]; hB ^= FB[x]; }
    }
    function can(sq, s) {
      const o = -s;
      for (let k = 0; k < 8; k++) { const d = D[k]; let x = sq + d; if (b[x] !== o) continue; x += d; while (b[x] === o) x += d; if (b[x] === s) return true; }
      return false;
    }
    function mob(s) { let n = 0; for (let i = 0; i < 64; i++) { const sq = ORD[i]; if (!b[sq] && can(sq, s)) n++; } return n; }
    function evaluate(s, my) {
      const op = mob(-s);
      let fr = 0, cr = 0, st = 0, xs = 0;
      for (let i = 0; i < 64; i++) {
        const sq = ORD[i], c = b[sq];
        if (c && (!b[sq - 11] || !b[sq - 10] || !b[sq - 9] || !b[sq - 1] || !b[sq + 1] || !b[sq + 9] || !b[sq + 10] || !b[sq + 11])) fr += c;
      }
      for (let k = 0; k < 4; k++) {
        const e = EDGE[k], c = b[e[0]];
        if (c) {
          cr += c;
          let x = e[0] + e[1];
          while (b[x] === c) { st += c; x += e[1]; }
          x = e[0] + e[2];
          while (b[x] === c) { st += c; x += e[2]; }
        } else xs += b[XSQ[k]] * 3 + b[CSQ[k][0]] + b[CSQ[k][1]];
      }
      return (cr * 90 + st * 22 - xs * 16 - fr * 6 + diff * (emp < 14 ? 2 : -1)) * s + (my - op) * 10 + ((my - op) * 60 / (my + op + 2) | 0) + (emp & 1 ? 5 : -5);
    }
    const fin = d => d > 0 ? 20000 + d * 100 : d < 0 ? -20000 + d * 100 : 0;
    function ab(s, d, al, be, ply, passed) {
      if ((++nodes & 1023) === 0 && now() - t0 > tl) stop = true;
      if (stop) return 0;
      const ml = ML[ply], ms = MS[ply];
      let m = 0;
      for (let i = 0; i < 64; i++) { const sq = ORD[i]; if (!b[sq] && can(sq, s)) ml[m++] = sq; }
      if (!m) return passed ? fin(diff * s) : -ab(-s, d, -be, -al, ply + 1, true);
      if (d > emp) d = emp;
      if (d <= 0) return evaluate(s, m);
      const kA = s > 0 ? hA : hA ^ SA, kB = s > 0 ? hB : hB ^ SB, ti = kA & TM, a0 = al;
      let tm = 0;
      if (TK[ti] === kB) {
        tm = TMv[ti];
        if (TD[ti] >= d) { const v = TV[ti], f = TF[ti]; if (f === 0 || (f === 1 && v >= be) || (f === 2 && v <= al)) return v; }
      }
      if (m > 1) for (let i = 0; i < m; i++) {
        const sq = ml[i];
        if (sq === tm) ms[i] = 1 << 20;
        else if (d < 3) ms[i] = PW[sq];
        else { const n = put(sq, s); ms[i] = PW[sq] - 30 * mob(-s); take(sq, s, n); }
      }
      let best = -32000, bm = ml[0];
      for (let i = 0; i < m; i++) {
        let bi = i;
        for (let j = i + 1; j < m; j++) if (ms[j] > ms[bi]) bi = j;
        const sq = ml[bi];
        ml[bi] = ml[i]; ms[bi] = ms[i]; ml[i] = sq;
        const n = put(sq, s);
        let v;
        if (i === 0) v = -ab(-s, d - 1, -be, -al, ply + 1, false);
        else { v = -ab(-s, d - 1, -al - 1, -al, ply + 1, false); if (v > al && v < be && !stop) v = -ab(-s, d - 1, -be, -al, ply + 1, false); }
        take(sq, s, n);
        if (stop) return 0;
        if (v > best) { best = v; bm = sq; if (v > al) { al = v; if (v >= be) break; } }
      }
      if (TK[ti] !== kB || TD[ti] <= d) { TK[ti] = kB; TD[ti] = d; TMv[ti] = bm; TV[ti] = best; TF[ti] = best >= be ? 1 : best > a0 ? 0 : 2; }
      return best;
    }
    function think(cells, side, ms, full, wld) {
      b.fill(2); diff = 0; emp = 0; hA = 0; hB = 0; sp = 0;
      for (let i = 0; i < 64; i++) { const sq = (i >> 3) * 10 + (i & 7) + 11, c = cells[i]; b[sq] = c; if (c) { diff += c; const z = c > 0 ? sq : sq + 100; hA ^= ZA[z]; hB ^= ZB[z]; } else emp++; }
      const root = ORD.filter(sq => !b[sq] && can(sq, side)), out = sq => ((sq / 10 | 0) - 1) * 8 + sq % 10 - 1;
      if (!root.length) return { m: -1, d: 0, v: 0, nodes: 0 };
      if (root.length === 1) return { m: out(root[0]), d: 0, v: 0, nodes: 0 };
      t0 = now(); stop = false; nodes = 0;
      const solve = emp <= (full || 16) ? 2 : emp <= (wld || 19) ? 1 : 0;
      tl = solve ? ms * .25 : ms;
      const run = (d, lo, hi) => {
        let al = lo, cur = 0, curV = -32000;
        for (let i = 0; i < root.length; i++) {
          const sq = root[i], n = put(sq, side);
          let v;
          if (i === 0) v = -ab(-side, d - 1, -hi, -al, 1, false);
          else { v = -ab(-side, d - 1, -al - 1, -al, 1, false); if (v > al && v < hi && !stop) v = -ab(-side, d - 1, -hi, -al, 1, false); }
          take(sq, side, n);
          if (stop) break;
          if (v > curV) { curV = v; cur = sq; if (v > al) al = v; if (v >= hi) break; }
        }
        return [cur, curV];
      };
      let best = root[0], depth = 0, val = 0;
      const front = c => { root.splice(root.indexOf(c), 1); root.unshift(c); };
      for (let d = 1; d <= emp; d++) {
        const [c, v] = run(d, -32000, 32000);
        if (stop) break;
        best = c; val = v; depth = d;
        front(c);
      }
      if (solve && depth < emp) {
        tl = ms; stop = false;
        const [c, v] = run(emp, -1, 1), sure = !stop;
        if (c && (stop ? v > 0 : v >= 0)) { best = c; val = v; depth = emp; front(c); }
        if (sure && v && solve === 2) {
          const [c2, v2] = v > 0 ? run(emp, 0, 32000) : run(emp, -32000, 1);
          if (c2 && !stop) { best = c2; val = v2; depth = emp; }
        }
      }
      return { m: out(best), d: depth, v: val, nodes, exact: depth >= emp };
    }
    return { think };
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
  function discSprite(black, S) {
    const c = cnv(S, S), x = c.getContext('2d');
    x.scale(S / 100, S / 100);
    shadowEll(x, 52, 60, 43, 14, .45);
    x.fillStyle = black ? '#050507' : '#8f8f9b';
    x.beginPath(); x.arc(50, 53, 40, 0, 7); x.fill();
    let g = x.createRadialGradient(37, 33, 3, 50, 48, 44);
    if (black) { g.addColorStop(0, '#6a6a75'); g.addColorStop(.5, '#25252b'); g.addColorStop(1, '#0a0a0c'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#f1f1f5'); g.addColorStop(1, '#c4c4ce'); }
    x.fillStyle = g; x.beginPath(); x.arc(50, 48, 40, 0, 7); x.fill();
    x.strokeStyle = black ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.07)'; x.lineWidth = 2;
    x.beginPath(); x.arc(50, 48, 33, 0, 7); x.stroke();
    g = x.createRadialGradient(37, 32, 1, 37, 32, 22);
    g.addColorStop(0, `rgba(255,255,255,${black ? .4 : .95})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(50, 48, 40, 0, 7); x.fill();
    return c;
  }
  function feltTex() {
    return frameTex(11, (x, rand, d) => {
      const g = x.createRadialGradient(SZ / 2, SZ / 2, 30, SZ / 2, SZ / 2, SZ * .72);
      g.addColorStop(0, '#2fa364'); g.addColorStop(1, '#176a3d');
      x.fillStyle = g; x.fillRect(FR, FR, 8 * SQ, 8 * SQ);
      const px = Math.round(FR * d), pw = Math.round(8 * SQ * d), id = x.getImageData(px, px, pw, pw), a = id.data;
      for (let i = 0; i < a.length; i += 4) { const n = (rand() - .5) * 26; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
      x.putImageData(id, px, px);
      for (let i = 0; i <= 8; i++) {
        const p = FR + i * SQ;
        x.fillStyle = 'rgba(4,36,18,.6)'; x.fillRect(p - 1, FR, 2, 8 * SQ); x.fillRect(FR, p - 1, 8 * SQ, 2);
        x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(p + 1, FR, 1, 8 * SQ); x.fillRect(FR, p + 1, 8 * SQ, 1);
      }
      x.fillStyle = 'rgba(4,36,18,.75)';
      for (const [cx, cy] of [[2, 2], [6, 2], [2, 6], [6, 6]]) { x.beginPath(); x.arc(FR + cx * SQ, FR + cy * SQ, 4, 0, 7); x.fill(); }
    }, x => { for (let i = 0; i < 8; i++) { x.fillText(FILES[i], FR + i * SQ + SQ / 2, SZ - FR / 2 + 1); x.fillText(String(i + 1), FR / 2, FR + i * SQ + SQ / 2); } });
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
  const RV_SRC = () => 'const R=(' + rvCore.toString() + ')();onmessage=e=>{const d=e.data;postMessage({id:d.id,m:R.think(d.b,d.side,d.ms).m});};';

  const RV_AI = { Easy: { depth: 1, minDepth: 1, time: 200, noise: 80, blunder: .1 }, Normal: { depth: 3, minDepth: 3, time: 300, cap: 300, noise: 8 }, Hard: { depth: 30, minDepth: 4, time: 300, cap: 320 } };
  function mountReversi(root, api) {
    const E = reversiEngine(), d = dprOf();
    const spr = { 1: discSprite(true, SQ * d * 1.2), '-1': discSprite(false, SQ * d * 1.2) };
    const tex = feltTex();
    const flipAt = new Float64Array(64), dropAt = new Float64Array(64).fill(-1e9);
    let hist = [], last = -1, thinking = false, legal = [], animEnd = 0, aiTok = 0, core = null;
    const mind = brain(RV_SRC);
    const k = kit(root, api, {
      title: 'Reversi', segs: [{ key: 'side', opts: ['Black', 'White'], only: 'CPU', txt: { Black: 'Play Black', White: 'Play White' } }], cpuSide: () => k.opt.side === 'White' ? -1 : 1, sides: { 1: ['Black', 'radial-gradient(circle at 35% 30%,#6a6a75,#25252b 55%,#050507)'], '-1': ['White', 'radial-gradient(circle at 35% 30%,#fff,#f1f1f5 55%,#9d9da8)'] },
      newGame, undo, draw, down, drop: () => {}, remote, load, ai: aiTurn, ply: () => hist.length, list: () => hist.map(h => h.enc),
      busy: () => now() < animEnd, started: () => hist.some(h => h.by === k.me && !h.pass)
    });
    const ctx = k.ctx;
    const X = i => FR + (i & 7) * SQ, Y = i => FR + (i >> 3) * SQ;
    const myTurn = () => !k.over && !thinking && k.local(E.side);

    function newGame() {
      E.reset(); aiTok++;
      hist = []; last = -1; thinking = false; animEnd = 0; flipAt.fill(-1e9); dropAt.fill(-1e9);
      k.turnTo(E.side, k.mode === 'CPU' ? 'you play ' + (k.me === 1 ? 'Black' : 'White') : '');
      refresh();
    }
    function refresh() {
      k.hist(hist.map(h => h.txt));
      const a = E.count(1), b = E.count(-1);
      k.info(1, `${a} disc${a === 1 ? '' : 's'}`); k.info(-1, `${b} disc${b === 1 ? '' : 's'}`);
      legal = myTurn() ? E.moves(E.side) : [];
      k.setUndo(hist.some(h => !h.pass && (k.mode === '2P' || h.by === k.me)));
      k.dirty();
    }
    function aiTurn() {
      thinking = true; k.turn(-k.me, true); k.status('AI is thinking…');
      if (k.opt.diff === 'Hardest') {
        const tok = ++aiTok, wait = Math.max(420, animEnd - now() + 120), t0 = now(), cells = Array.from(E.snap().b), sd = E.side;
        mind.ask({ b: cells, side: sd, ms: 1400 }, () => { core = core || rvCore(); return core.think(cells, sd, 350, 12, 14).m; }, m => api.timeout(() => {
          if (tok !== aiTok || !thinking || k.over) return;
          thinking = false;
          if (E.moves(E.side).includes(m)) play(m);
          else { const f = E.think(RV_AI.Hard); if (f !== null) play(f); }
        }, Math.max(0, wait - (now() - t0))));
        return;
      }
      k.later(() => {
        const m = E.think(RV_AI[k.opt.diff]);
        thinking = false;
        if (m !== null) play(m);
      }, Math.max(420, animEnd - now() + 120));
    }
    function play(i, remote, quiet) {
      const by = E.side, n = hist.length, snap = E.snap(), fl = E.make(i), t0 = now();
      if (!quiet) {
        dropAt[i] = t0;
        for (const f of fl) flipAt[f] = t0 + 80 + Math.max(Math.abs((f >> 3) - (i >> 3)), Math.abs((f & 7) - (i & 7))) * 70;
        animEnd = Math.max(t0 + 260, ...fl.map(f => flipAt[f] + 340));
        api.sfx('pop');
        api.timeout(() => api.sfx('tick'), 160);
      }
      hist.push({ by, snap, i, enc: i, txt: rvName(i) });
      last = i;
      k.moved(n, i, remote);
      after(quiet);
    }
    function after(quiet) {
      if (!E.moves(E.side).length) {
        if (!E.moves(-E.side).length) {
          const me = k.me, a = E.count(me), b = E.count(-me);
          k.end(a > b ? me : a < b ? -me : 0, `Final count ${a}–${b}`, [[k.label(me), a], [k.label(-me), b]]);
          refresh();
          return;
        }
        if (!quiet) api.toast(k.has(E.side) + ' no legal moves · pass');
        hist.push({ by: E.side, pass: true, txt: 'pass', enc: -1 });
        E.make(-1);
      }
      k.turnTo(E.side);
      refresh();
    }
    function remote(n, i) {
      if (n < hist.length) return hist[n].enc === i;
      if (n !== hist.length || thinking || k.local(E.side) || !E.moves(E.side).includes(i)) return false;
      play(i, true);
      return true;
    }
    function load(list) {
      for (const i of list) { if (i < 0) continue; if (k.over || !E.moves(E.side).includes(i)) break; play(i, true, true); }
    }
    function undo() {
      const two = k.mode === '2P';
      if (k.over || k.mode === 'Online' || !hist.some(h => !h.pass && (two || h.by === k.me))) return;
      k.bump(); thinking = false; aiTok++;
      let h;
      while (hist.length) { h = hist.pop(); if (!h.pass && (two || h.by === k.me)) break; }
      E.restore(h.snap);
      const lh = [...hist].reverse().find(x => !x.pass);
      last = lh ? lh.i : -1;
      flipAt.fill(-1e9); dropAt.fill(-1e9); animEnd = 0;
      api.sfx('tick');
      k.turnTo(E.side);
      if (!two) k.status('Move taken back');
      refresh();
    }
    function down(cell) {
      if (!cell || !myTurn()) return 0;
      const i = cell.r * 8 + cell.c;
      if (legal.includes(i)) play(i);
      else if (!E.at(i)) { api.sfx('bad'); k.status('Not a legal move · try a dot', 'warn'); }
      return 0;
    }
    function draw() {
      const t = now();
      ctx.drawImage(tex, 0, 0, SZ, SZ);
      if (last >= 0) k.shade(X(last), Y(last), 'rgba(255,230,120,.16)');
      if (legal.length && t > animEnd - 150) {
        for (const i of legal) {
          const cx = X(i) + SQ / 2, cy = Y(i) + SQ / 2;
          ctx.fillStyle = 'rgba(0,0,0,.26)'; ctx.beginPath(); ctx.arc(cx, cy, SQ * .13, 0, 7); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, SQ * .13, 0, 7); ctx.stroke();
        }
      }
      for (let i = 0; i < 64; i++) {
        const v = E.at(i);
        if (!v) continue;
        const cx = X(i) + SQ / 2, cy = Y(i) + SQ / 2, z = SQ * 1.04;
        const du = clamp01((t - dropAt[i]) / 220), fu = clamp01((t - flipAt[i]) / 340);
        ctx.save(); ctx.translate(cx, cy);
        if (du < 1) { const s = 1.35 - .35 * easeIO(du); ctx.globalAlpha = Math.min(1, du * 2.5); ctx.scale(s, s); ctx.drawImage(spr[v], -z / 2, -z / 2, z, z); }
        else if (fu < 1) {
          const sx = Math.max(.04, Math.abs(Math.cos(fu * Math.PI))), lift = Math.sin(fu * Math.PI);
          ctx.translate(0, -lift * 8); ctx.scale(sx, 1 + lift * .08);
          ctx.drawImage(spr[fu < .5 ? -v : v], -z / 2, -z / 2, z, z);
        } else ctx.drawImage(spr[v], -z / 2, -z / 2, z, z);
        ctx.restore();
      }
      if (last >= 0 && t > dropAt[last] + 220) { ctx.fillStyle = '#ff5a4f'; ctx.beginPath(); ctx.arc(X(last) + SQ / 2, Y(last) + SQ / 2 - 3, 4.5, 0, 7); ctx.fill(); }
      k.drawCursor();
    }
    k.start();
    return { destroy() { aiTok++; mind.kill(); } };
  }
  Ameplay.register({
    id: 'reversi',
    title: 'Reversi',
    category: 'Board',
    blurb: 'Flank and flip discs to own the board in classic Reversi.',
    help: 'Tap a dot to place a disc · arrows + <kbd>Enter</kbd> · <kbd>U</kbd> undo · <kbd>N</kbd> new game',
    better: 'high',
    format: winsFmt,
    width: 760,
    engine: { reversiEngine, rvCore },
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="48" height="48" rx="8"/><circle cx="23" cy="23" r="8"/><circle cx="41" cy="23" r="8" fill="currentColor"/><circle cx="23" cy="41" r="8" fill="currentColor"/><circle cx="41" cy="41" r="8"/></svg>',
    css: kitCss('.gm-reversi'),
    mount: mountReversi
  });
})();

