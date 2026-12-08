
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const font = (s, w = 800) => `${w} ${s}px Nunito, system-ui, sans-serif`;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const easeOut = t => 1 - (1 - t) * (1 - t) * (1 - t);
  const easeBack = t => { const u = t - 1; return 1 + 2.70158 * u * u * u + 1.70158 * u * u; };
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const tint = (h, k) => { const t = k > 0 ? 255 : 0, a = Math.abs(k); return `rgb(${rgb(h).map(v => Math.round(v + (t - v) * a)).join(',')})`; };
  const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
  const fmtN = v => v == null ? '—' : Number(v).toLocaleString('en-US');

  function sprite(w, h, dpr, draw) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const x = c.getContext('2d'); x.scale(dpr, dpr); draw(x, w, h);
    return c;
  }
  function sparkle(x, cx, cy, r, a = 1) {
    x.save(); x.globalAlpha *= a; x.fillStyle = '#fff'; x.beginPath();
    x.moveTo(cx, cy - r); x.quadraticCurveTo(cx, cy, cx + r, cy); x.quadraticCurveTo(cx, cy, cx, cy + r);
    x.quadraticCurveTo(cx, cy, cx - r, cy); x.quadraticCurveTo(cx, cy, cx, cy - r); x.fill(); x.restore();
  }
  function blobs(x, W, H, list) {
    for (const [bx, by, br, bc, a] of list) {
      const g = x.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, rgba(bc, a)); g.addColorStop(1, rgba(bc, 0));
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
  }

  function makeFx() {
    const parts = [], rings = [], texts = [], beams = [], zaps = [];
    let shake = 0;
    return {
      burst(x, y, color, n, sp = 240, size = 4, grav = 700, life = .7) {
        for (let i = 0; i < n && parts.length < 900; i++) {
          const a = Math.random() * TAU, v = sp * (.25 + Math.random() * .75);
          parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, s: size * (.6 + Math.random() * .8), c: color, t: 0, l: life * (.6 + Math.random() * .7), g: grav, st: Math.random() < .2 });
        }
      },
      ring(x, y, c, r = 40, l = .45, w = 6) { rings.push({ x, y, c, r, t: 0, l, w }); },
      beam(x, y, w, h, c, l = .4) { beams.push({ x, y, w, h, c, t: 0, l }); },
      zap(x1, y1, x2, y2, c, l = .35) { zaps.push({ x1, y1, x2, y2, c, t: 0, l }); },
      text(x, y, s, c, z = 28, l = 1.1) { texts.push({ x, y, s, c, z, t: 0, l }); },
      kick(v) { shake = Math.max(shake, v); },
      fade() { for (const t of texts) t.t = Math.max(t.t, t.l * .8); },
      shake(ctx, dt) { shake = Math.max(0, shake - dt * 28); if (shake > .1) ctx.translate((Math.random() * 2 - 1) * shake, (Math.random() * 2 - 1) * shake); },
      clear() { parts.length = rings.length = texts.length = beams.length = zaps.length = 0; shake = 0; },
      update(dt) {
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          if ((p.t += dt) >= p.l) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; }
          p.vy += p.g * dt; p.vx *= 1 - 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        }
        for (const L of [rings, texts, beams, zaps]) for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) >= L[i].l) L.splice(i, 1);
      },
      draw(ctx) {
        for (const b of beams) {
          const k = b.t / b.l, a = 1 - k;
          ctx.globalAlpha = a * .85; ctx.fillStyle = b.c;
          if (b.w >= b.h) {
            const h = b.h * (1 - k * .6);
            ctx.fillRect(b.x, b.y + (b.h - h) / 2, b.w, h); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(b.x, b.y + b.h / 2 - h * .2, b.w, h * .4);
          } else {
            const w = b.w * (1 - k * .6);
            ctx.fillRect(b.x + (b.w - w) / 2, b.y, w, b.h); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(b.x + b.w / 2 - w * .2, b.y, w * .4, b.h);
          }
        }
        ctx.lineCap = 'round';
        for (const z of zaps) {
          const k = z.t / z.l;
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = z.c; ctx.lineWidth = 3.5 * (1 - k) + 1; ctx.beginPath(); ctx.moveTo(z.x1, z.y1);
          for (let i = 1; i < 6; i++) { const f = i / 6; ctx.lineTo(lerp(z.x1, z.x2, f) + rand(-7, 7), lerp(z.y1, z.y2, f) + rand(-7, 7)); }
          ctx.lineTo(z.x2, z.y2); ctx.stroke();
        }
        for (const r of rings) {
          const k = r.t / r.l;
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = r.w * (1 - k) + .5;
          ctx.beginPath(); ctx.arc(r.x, r.y, r.r * (.25 + .75 * easeOut(k)), 0, TAU); ctx.stroke();
        }
        for (const p of parts) {
          const a = 1 - p.t / p.l;
          ctx.globalAlpha = a;
          if (p.st) sparkle(ctx, p.x, p.y, p.s * 1.6);
          else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (.5 + .5 * a), 0, TAU); ctx.fill(); }
        }
        ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        for (const t of texts) {
          const k = t.t / t.l, sc = easeBack(Math.min(1, t.t / .2));
          ctx.globalAlpha = k > .65 ? (1 - k) / .35 : 1;
          ctx.save(); ctx.translate(t.x, t.y - 36 * easeOut(k)); ctx.scale(sc, sc);
          ctx.font = font(t.z, 900); ctx.lineWidth = t.z * .22; ctx.strokeStyle = 'rgba(35,18,70,.6)';
          ctx.strokeText(t.s, 0, 0); ctx.fillStyle = t.c; ctx.fillText(t.s, 0, 0); ctx.restore();
        }
        ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
      }
    };
  }

  const T_COLS = 10, T_ROWS = 22, T_HID = 2;
  const T_COL = { I: '#31c7ef', O: '#f7d308', T: '#ad4d9c', S: '#42b642', Z: '#ef2029', J: '#5a65ad', L: '#ef7921' };
  const T_SHAPE = { I: ['....', 'XXXX', '....', '....'], J: ['X..', 'XXX', '...'], L: ['..X', 'XXX', '...'], O: ['XX', 'XX'], S: ['.XX', 'XX.', '...'], T: ['.X.', 'XXX', '...'], Z: ['XX.', '.XX', '...'] };
  const TP = {};
  for (const k in T_SHAPE) {
    let m = T_SHAPE[k].map(r => [...r].map(ch => ch === 'X'));
    TP[k] = [];
    for (let s = 0; s < 4; s++) {
      const cells = [];
      m.forEach((row, y) => row.forEach((v, x) => v && cells.push([x, y])));
      TP[k].push(cells);
      m = m.map((row, r) => row.map((_, c) => m[m.length - 1 - c][r]));
    }
  }

  const KJ = { '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]] };
  const KI = { '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]] };
  const tNewBoard = () => Array.from({ length: T_ROWS }, () => Array(T_COLS).fill(0));
  function tCollide(b, type, rot, x, y) {
    for (const [cx, cy] of TP[type][rot]) {
      const bx = x + cx, by = y + cy;
      if (bx < 0 || bx >= T_COLS || by >= T_ROWS || (by >= 0 && b[by][bx])) return true;
    }
    return false;
  }
  function tRotate(b, p, dir) {
    if (p.type === 'O') return -1;
    const to = (p.rot + dir + 4) % 4, tbl = (p.type === 'I' ? KI : KJ)[p.rot + '>' + to];
    for (let i = 0; i < tbl.length; i++) {
      const nx = p.x + tbl[i][0], ny = p.y - tbl[i][1];
      if (!tCollide(b, p.type, to, nx, ny)) { p.x = nx; p.y = ny; p.rot = to; return i; }
    }
    return -1;
  }
  function tSpin(b, p, kick) {
    if (p.type !== 'T' || kick < 0) return 0;
    const occ = (x, y) => x < 0 || x >= T_COLS || y >= T_ROWS || (y >= 0 && !!b[y][x]);
    const cx = p.x + 1, cy = p.y + 1, c = [occ(cx - 1, cy - 1), occ(cx + 1, cy - 1), occ(cx + 1, cy + 1), occ(cx - 1, cy + 1)];
    if (c.filter(Boolean).length < 3) return 0;
    const f = [[0, 1], [1, 2], [2, 3], [3, 0]][p.rot];
    return (c[f[0]] && c[f[1]]) || kick === 4 ? 2 : 1;
  }
  const tFullRows = b => b.reduce((a, row, y) => (row.every(Boolean) && a.push(y), a), []);
  function tClear(b, rows) { for (const y of rows) { b.splice(y, 1); b.unshift(Array(T_COLS).fill(0)); } }
  function tScore(st, lines, ts, pc) {
    let pts, label, hard;
    if (ts === 2) { pts = [400, 800, 1200, 1600][lines]; label = ['T-SPIN', 'T-SPIN SINGLE', 'T-SPIN DOUBLE', 'T-SPIN TRIPLE'][lines]; hard = lines > 0; }
    else if (ts === 1) { pts = [100, 200, 400, 400][lines]; label = ['MINI T-SPIN', 'MINI T-SPIN SINGLE', 'MINI T-SPIN DOUBLE', 'MINI T-SPIN'][lines]; hard = lines > 0; }
    else { pts = [0, 100, 300, 500, 800][lines]; label = ['', '', 'DOUBLE', 'TRIPLE', 'TETRIS'][lines]; hard = lines === 4; }
    pts *= st.level;
    let b2b = false;
    if (lines) {
      if (hard && st.b2b) { pts = Math.round(pts * 1.5); b2b = true; }
      st.b2b = hard; st.combo++;
      if (st.combo > 0) pts += 50 * st.combo * st.level;
      if (pc) pts += [0, 800, 1200, 1800, 2000][lines] * st.level;
    } else st.combo = -1;
    return { pts, label, b2b };
  }
  function drawBlock(x, s, col) {
    const e = s * .16;
    x.fillStyle = col; x.fillRect(0, 0, s, s);
    x.fillStyle = tint(col, .45); x.beginPath(); x.moveTo(0, 0); x.lineTo(s, 0); x.lineTo(s - e, e); x.lineTo(e, e); x.lineTo(e, s - e); x.lineTo(0, s); x.fill();
    x.fillStyle = tint(col, -.38); x.beginPath(); x.moveTo(s, s); x.lineTo(0, s); x.lineTo(e, s - e); x.lineTo(s - e, s - e); x.lineTo(s - e, e); x.lineTo(s, 0); x.fill();
    const g = x.createLinearGradient(0, e, 0, s - e);
    g.addColorStop(0, tint(col, .14)); g.addColorStop(1, tint(col, -.1));
    x.fillStyle = g; x.fillRect(e, e, s - 2 * e, s - 2 * e);
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.strokeRect(.5, .5, s - 1, s - 1);
  }

  const PAD_SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  function tBag() { const a = [...'IJLOSTZ']; for (let i = 6; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  Ameplay.register({
    id: 'tetra',
    title: 'Tetra Blocks',
    category: 'Puzzle',
    blurb: 'Stack falling blocks, clear lines and chase T-spins.',
    help: '<kbd>←</kbd> <kbd>→</kbd> move · <kbd>↓</kbd> soft drop · <kbd>Space</kbd> hard drop · <kbd>↑</kbd> <kbd>X</kbd> rotate · <kbd>Z</kbd> rotate left · <kbd>C</kbd> hold · <kbd>P</kbd> pause · touch: tap to rotate, drag to move, flick down to drop, or use the button pad; tap PAUSE on the board',
    better: 'high',
    format: v => fmtN(v),
    width: 720,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="38" width="14" height="14" rx="3"/><rect x="25" y="38" width="14" height="14" rx="3"/><rect x="41" y="38" width="14" height="14" rx="3"/><rect x="25" y="22" width="14" height="14" rx="3"/><rect x="41" y="8" width="14" height="14" rx="3" fill="currentColor" opacity=".3"/></svg>',
    css: `.gm-tetra .tpad{display:none;gap:6px;width:100%;max-width:560px}
.gm-tetra .tpad button{flex:1;min-width:0;height:54px;border:0;border-radius:14px;padding:0;display:grid;place-items:center;color:#fff;font:900 12px/1 var(--sans);letter-spacing:.06em;background:linear-gradient(#3a4566,#232b45);box-shadow:0 4px 0 #11162a,0 8px 16px rgba(10,16,40,.3);touch-action:none;-webkit-tap-highlight-color:transparent;cursor:pointer}
.gm-tetra .tpad button.on{transform:translateY(3px);box-shadow:0 1px 0 #11162a}
.gm-tetra .tpad svg{width:24px;height:24px}
@media (hover:none),(pointer:coarse),(max-width:640px){.gm-tetra .tpad{display:flex}}
`,
    mount(root, api) {
      const W = 560, H = 640, CS = 30, WX = 130, WY = 24, WW = CS * T_COLS, WH = CS * (T_ROWS - T_HID);
      const DAS = 150, ARR = 30, LOCK = .5, MAXRESET = 15, CLEAR_T = .2, DROP_T = .14, PB = [440, 540, 104, 76];
      const { canvas, ctx, toLocal } = api.canvas(W, H);
      canvas.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px) - 60px) * ${(W / H).toFixed(4)}))`;
      const dpr = canvas.width / W, fx = makeFx();
      const spr = {};
      for (const k in T_COL) spr[k] = sprite(CS, CS, dpr, x => drawBlock(x, CS, T_COL[k]));
      const grey = sprite(CS, CS, dpr, x => drawBlock(x, CS, '#6c6c74'));
      const bg = sprite(W, H, dpr, x => {
        let g = x.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#0d1a3a'); g.addColorStop(.55, '#0a1026'); g.addColorStop(1, '#160b2c');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        blobs(x, W, H, [[60, 560, 220, '#2b6cff', .18], [520, 110, 220, '#31c7ef', .14], [280, 320, 300, '#5a2bd0', .12]]);
        const panel = (px, py, pw, ph, label) => {
          x.fillStyle = 'rgba(0,0,0,.72)'; x.beginPath(); x.roundRect(px, py, pw, ph, 6); x.fill();
          x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 1.5; x.stroke();
          if (label) { x.font = font(14, 900); x.letterSpacing = '3px'; x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.fillText(label, px + pw / 2, py + 21); x.letterSpacing = '0px'; }
        };
        panel(16, WY, 104, 96, 'HOLD');
        panel(16, 136, 104, 206, '');
        panel(440, WY, 104, 330, 'NEXT');
        panel(PB[0], PB[1], PB[2], PB[3], '');
        x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.roundRect(PB[0] + 38, PB[1] + 16, 8, 26, 3); x.roundRect(PB[0] + 50, PB[1] + 16, 8, 26, 3); x.fill();
        x.font = font(11, 900); x.letterSpacing = '2px'; x.fillStyle = 'rgba(255,255,255,.6)'; x.textAlign = 'center'; x.fillText('PAUSE', PB[0] + PB[2] / 2, PB[1] + 62); x.letterSpacing = '0px';
        x.font = font(11, 900); x.letterSpacing = '2px'; x.fillStyle = 'rgba(255,255,255,.6)'; x.textAlign = 'center';
        [['SCORE', 160], ['LEVEL', 226], ['LINES', 292]].forEach(([t, y]) => x.fillText(t, 68, y));
        x.letterSpacing = '0px';
        x.save(); x.shadowColor = 'rgba(10,5,40,.6)'; x.shadowBlur = 24; x.shadowOffsetY = 8;
        x.fillStyle = '#cfd6e6'; x.fillRect(WX - 5, WY - 5, WW + 10, WH + 10); x.restore();
        x.fillStyle = '#000'; x.fillRect(WX, WY, WW, WH);
        x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 1; x.beginPath();
        for (let i = 1; i < T_COLS; i++) { x.moveTo(WX + i * CS + .5, WY); x.lineTo(WX + i * CS + .5, WY + WH); }
        for (let j = 1; j < 20; j++) { x.moveTo(WX, WY + j * CS + .5); x.lineTo(WX + WW, WY + j * CS + .5); }
        x.stroke();
        x.strokeStyle = '#6f7a94'; x.lineWidth = 1; x.strokeRect(WX - 5.5, WY - 5.5, WW + 11, WH + 11);
      });

      let board = tNewBoard(), cur = null, hold = null, holdUsed = false, queue = [], st = { level: 1, b2b: false, combo: -1 };
      let score = 0, lines = 0, startLevel = 1, state = 'ready', acc = 0, lockT = 0, resets = 0, lowest = 0, lastRot = -1;
      let mode = 'marathon', runT = 0, pieces = 0, tetrises = 0, maxCombo = 0, tspins = 0;
      const tsave = Object.assign({ sprint: 0, ultra: 0 }, (api.load() || {}).modes || {});
      const fmtT = s => Math.floor(s / 60) + ':' + (s % 60).toFixed(2).padStart(5, '0');
      let clearRows = [], clearT = 0, drop = null, dropT = 0, overT = 0, softAcc = 0, dasDir = 0, dasT = 0;
      const held = { L: false, R: false, D: false }, flash = [], trails = [];

      const grav = () => Math.pow(Math.max(.05, .8 - (st.level - 1) * .007), Math.min(st.level, 20) - 1);
      const hits = (dx, dy, rot = cur.rot) => tCollide(board, cur.type, rot, cur.x + dx, cur.y + dy);
      const grounded = () => hits(0, 1);
      function nextType() { while (queue.length < 7) queue.push(...tBag()); return queue.shift(); }
      function spawn(type) {
        type = type || nextType();
        cur = { type, rot: 0, x: type === 'O' ? 4 : 3, y: 0 };
        if (hits(0, 0)) { gameOver(); return; }
        if (!hits(0, 1)) cur.y++;
        lowest = cur.y; lockT = 0; resets = 0; acc = 0; lastRot = -1;
      }
      function resetLock() { if (resets < MAXRESET) { if (lockT > 0 || grounded()) resets++; lockT = 0; } }
      function shift(dx) {
        if (!cur || hits(dx, 0)) return false;
        cur.x += dx; lastRot = -1; resetLock(); return true;
      }
      function fall() {
        if (hits(0, 1)) return false;
        cur.y++; lastRot = -1;
        if (cur.y > lowest) { lowest = cur.y; lockT = 0; resets = 0; }
        return true;
      }
      function softStep() { if (!fall()) return false; score++; api.score(score); return true; }
      function rot(dir) {
        const k = tRotate(board, cur, dir);
        if (k < 0) return;
        lastRot = k; resetLock(); api.sfx('tick');
      }
      function ghostY() { let d = 0; while (!hits(0, d + 1)) d++; return cur.y + d; }
      function hardDrop() {
        const d = ghostY() - cur.y;
        if (d > 0) {
          for (const [cx, cy] of TP[cur.type][cur.rot]) trails.push({ x: WX + (cur.x + cx) * CS, y0: WY + (cur.y + cy - T_HID) * CS, y1: WY + (cur.y + cy + d - T_HID) * CS, c: T_COL[cur.type], t: 0 });
          cur.y += d; lastRot = -1; score += 2 * d; api.score(score);
        }
        fx.kick(3); api.sfx('hit'); lock();
      }
      function doHold() {
        if (holdUsed) return;
        const t = cur.type;
        holdUsed = true; api.sfx('tap');
        if (hold) { const h = hold; hold = t; spawn(h); } else { hold = t; spawn(); }
      }
      function lock() {
        const ts = tSpin(board, cur, lastRot), cells = TP[cur.type][cur.rot];
        pieces++;
        let out = true;
        for (const [cx, cy] of cells) {
          const x = cur.x + cx, y = cur.y + cy;
          if (y >= 0) board[y][x] = cur.type;
          if (y >= T_HID) out = false;
          flash.push({ x, y, t: 0 });
        }
        const rows = tFullRows(board), n = rows.length;
        const pc = n > 0 && board.every((row, y) => rows.includes(y) || row.every(v => !v));
        const lv = st.level, r = tScore(st, n, ts, pc);
        score += r.pts; api.score(score);
        const cx = WX + WW / 2;
        if (r.label || n) fx.fade();
        if (r.label) fx.text(cx, WY + 230, r.label, ts ? '#e9b6ff' : n === 4 ? '#7ff0ff' : '#ffffff', r.label.length > 12 ? 22 : 30, 1.3);
        if (r.b2b) fx.text(cx, WY + 196, 'BACK-TO-BACK', '#ffd23f', 18, 1.3);
        if (n && st.combo > 0) fx.text(cx, WY + 266, 'COMBO ' + st.combo, '#ffd23f', 22, 1.1);
        if (pc) fx.text(cx, WY + 300, 'PERFECT CLEAR', '#7dffb0', 26, 1.6);
        if (n) fx.text(cx, WY + 160, '+' + fmtN(r.pts), '#fff', 18, .9);
        cur = null; holdUsed = false;
        if (n === 4) tetrises++;
        if (ts === 2 && n) tspins++;
        if (st.combo > maxCombo) maxCombo = st.combo;
        if (n) {
          lines += n;
          if (mode === 'sprint' && lines >= 40) { endMode(); return; }
          const nl = Math.max(startLevel, 1 + Math.floor(lines / 10));
          if (nl > lv) { st.level = nl; fx.text(cx, WY + 340, 'LEVEL ' + nl, '#7ff0ff', 28, 1.4); }
          state = 'clear'; clearT = 0; clearRows = rows;
          for (const y of rows) {
            fx.beam(WX, WY + (y - T_HID) * CS, WW, CS, n === 4 || ts ? '#c9a6ff' : '#ffffff', .45);
            for (let x = 0; x < T_COLS; x++) fx.burst(WX + x * CS + CS / 2, WY + (y - T_HID) * CS + CS / 2, T_COL[board[y][x]], n >= 3 ? 3 : 2, 300, 4, 600, .8);
          }
          fx.kick(n === 4 || ts ? 7 : 2 + n);
          api.sfx(n === 4 || ts || pc ? 'win' : 'good');
        } else if (out) gameOver();
        else { if (ts) api.sfx('good'); spawn(); }
      }
      function finishClear() {
        const rows = clearRows;
        tClear(board, rows); clearRows = [];
        drop = new Array(T_ROWS).fill(0);
        for (let yo = 0; yo < T_ROWS; yo++) {
          if (rows.includes(yo)) continue;
          let n = 0; for (const r of rows) if (r > yo) n++;
          drop[yo + n] = n;
        }
        dropT = DROP_T; state = 'play'; spawn();
      }
      function endMode() {
        if (state === 'over') return;
        state = 'over'; overT = 0; cur = null; api.sfx('win'); fx.kick(4);
        const S = api.load() || {};
        const pps = pieces / Math.max(1, runT);
        let nb = false, head, main;
        if (mode === 'sprint') { nb = !tsave.sprint || runT < tsave.sprint; if (nb) tsave.sprint = runT; head = '40 lines'; main = ['Time', fmtT(runT)]; }
        else { nb = score > (tsave.ultra || 0); if (nb) tsave.ultra = score; head = 'Time up'; main = ['Score', fmtN(score)]; }
        api.save(Object.assign(S, { modes: tsave }));
        const best = mode === 'sprint' ? fmtT(tsave.sprint) : fmtN(tsave.ultra);
        api.timeout(() => api.overlay({ kicker: nb ? 'New best!' : mode === 'sprint' ? 'Sprint' : 'Ultra', title: head, text: `${pieces} pieces · ${pps.toFixed(2)} per second · ${tetrises} Tetris${tetrises === 1 ? '' : 'es'} · ${tspins} T-spins · best combo ${Math.max(0, maxCombo)}`, stats: [main, ['Lines', lines], ['PPS', pps.toFixed(2)], ['Best', best]], button: 'Play again', onAction: () => start(1, mode), secondary: 'Other modes', onSecondary: modes }), 700);
      }
      function gameOver() {
        if (state === 'over') return;
        if (mode !== 'marathon') { endMode(); return; }
        state = 'over'; overT = 0; cur = null; api.sfx('lose'); fx.kick(8);
        const nb = api.submit(score);
        api.timeout(() => api.overlay({ kicker: nb ? 'New best!' : 'Game over', title: 'Topped out', text: `${pieces} pieces · ${(pieces / Math.max(1, runT)).toFixed(2)} per second · ${tetrises} Tetris${tetrises === 1 ? '' : 'es'} · ${tspins} T-spins · best combo ${Math.max(0, maxCombo)}`, stats: [['Score', fmtN(score)], ['Lines', lines], ['Level', st.level], ['Best', fmtN(api.best)]], button: 'Play again', onAction: () => start(startLevel), secondary: 'Other modes', onSecondary: modes }), 1000);
      }
      function start(L, m) {
        mode = m || 'marathon'; runT = 0; pieces = 0; tetrises = 0; maxCombo = 0; tspins = 0;
        startLevel = L; board = tNewBoard(); queue = []; hold = null; holdUsed = false; score = 0; lines = 0;
        st = { level: L, b2b: false, combo: -1 }; fx.clear(); trails.length = 0; flash.length = 0; clearRows = []; drop = null; dropT = 0; softAcc = 0;
        api.score(0); state = 'play'; spawn();
      }
      function togglePause() {
        if (state === 'play') { state = 'pause'; api.overlay({ kicker: 'Paused', title: 'Tetris', text: 'Take a breather.', button: 'Resume', onAction: () => { if (state === 'pause') state = 'play'; } }); }
        else if (state === 'pause') { api.hideOverlay(); state = 'play'; }
      }

      const live = () => state === 'play' && cur;
      function down(a) {
        if (a === 'P') { togglePause(); return; }
        if (a === 'L' || a === 'R') { held[a] = true; dasDir = a === 'L' ? -1 : 1; dasT = 0; if (live()) shift(dasDir); return; }
        if (a === 'D') { held.D = true; softAcc = 0; if (live()) softStep(); return; }
        if (!live()) return;
        if (a === 'H') hardDrop(); else if (a === 'CW') rot(1); else if (a === 'CCW') rot(-1); else if (a === 'HOLD') doHold();
      }
      function up(a) {
        if (a === 'L' || a === 'R') {
          held[a] = false;
          const o = a === 'L' ? 'R' : 'L';
          if (dasDir === (a === 'L' ? -1 : 1)) { if (held[o]) { dasDir = -dasDir; dasT = 0; } else dasDir = 0; }
        } else if (a === 'D') held.D = false;
      }
      const KM = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowDown: 'D', KeyS: 'D', Space: 'H', ArrowUp: 'CW', KeyX: 'CW', KeyW: 'CW', KeyZ: 'CCW', ControlLeft: 'CCW', ControlRight: 'CCW', KeyC: 'HOLD', ShiftLeft: 'HOLD', ShiftRight: 'HOLD', KeyP: 'P' };
      api.on(window, 'keydown', e => {
        const a = KM[e.code];
        if (!a || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
        if ((e.ctrlKey || e.metaKey || e.altKey) && e.code.startsWith('Key')) return;
        e.preventDefault();
        if (!e.repeat) down(a);
      });
      api.on(window, 'keyup', e => { const a = KM[e.code]; if (a) up(a); });
      api.on(window, 'blur', () => { up('L'); up('R'); up('D'); });
      api.on(document, 'visibilitychange', () => { if (document.hidden && state === 'play') togglePause(); });

      let tp = null;
      canvas.addEventListener('pointerdown', e => {
        e.preventDefault();
        const p = toLocal(e);
        if (e.pointerType === 'touch') pad.style.display = 'flex';
        if (p.x >= PB[0] && p.y >= PB[1] && p.y <= PB[1] + PB[3]) { down('P'); return; }
        if (p.x < 124 && p.y < 124) { down('HOLD'); return; }
        tp = { id: e.pointerId, x0: e.clientX, y0: e.clientY, ax: e.clientX, ay: e.clientY, t0: e.timeStamp, lt: e.timeStamp, ly: e.clientY, vy: 0, axis: '', moved: false };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {   }
      });
      canvas.addEventListener('pointermove', e => {
        if (!tp || e.pointerId !== tp.id) return;
        const step = Math.max(14, canvas.getBoundingClientRect().width / W * CS * .9);
        const dt = Math.max(1, e.timeStamp - tp.lt);
        tp.vy = tp.vy * .4 + (e.clientY - tp.ly) / dt * .6; tp.lt = e.timeStamp; tp.ly = e.clientY;
        const tx = e.clientX - tp.x0, ty = e.clientY - tp.y0;
        if (!tp.axis && Math.max(Math.abs(tx), Math.abs(ty)) > 10) tp.axis = Math.abs(tx) > Math.abs(ty) ? 'x' : 'y';
        if (!live()) return;
        if (tp.axis === 'x') {
          while (e.clientX - tp.ax >= step) { shift(1); tp.ax += step; tp.moved = true; }
          while (e.clientX - tp.ax <= -step) { shift(-1); tp.ax -= step; tp.moved = true; }
        } else if (tp.axis === 'y' && tp.vy < 1.1) {
          while (e.clientY - tp.ay >= step) { softStep(); tp.ay += step; tp.moved = true; }
        }
      });
      const endTouch = e => {
        if (!tp || e.pointerId !== tp.id) return;
        const t = tp; tp = null;
        if (e.type !== 'pointerup' || !live()) return;
        const dx = e.clientX - t.x0, dy = e.clientY - t.y0, dur = e.timeStamp - t.t0;
        if (t.axis === 'y' && dy > 40 && (t.vy > .9 || dy / Math.max(1, dur) > .9)) hardDrop();
        else if (t.axis === 'y' && dy < -40) doHold();
        else if (!t.moved && Math.hypot(dx, dy) < 12 && dur < 350) rot(1);
      };
      canvas.addEventListener('pointerup', endTouch);
      canvas.addEventListener('pointercancel', endTouch);

      const pad = document.createElement('div');
      pad.className = 'tpad';
      [['HOLD', 'HOLD'], ['L', PAD_SVG('<path d="M15 5l-7 7 7 7"/>')], ['CCW', PAD_SVG('<path d="M4.5 13a7.5 7.5 0 1 0 2.4-6.2"/><path d="M5 3.5v4.2h4.2"/>')], ['CW', PAD_SVG('<path d="M19.5 13a7.5 7.5 0 1 1-2.4-6.2"/><path d="M19 3.5v4.2h-4.2"/>')], ['R', PAD_SVG('<path d="M9 5l7 7-7 7"/>')], ['D', PAD_SVG('<path d="M5 9l7 7 7-7"/>')], ['H', PAD_SVG('<path d="M6 4l6 6 6-6M6 11l6 6 6-6M5 21h14"/>')]].forEach(([a, html]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.innerHTML = html; b.setAttribute('aria-label', { HOLD: 'Hold', L: 'Left', CCW: 'Rotate left', CW: 'Rotate right', R: 'Right', D: 'Soft drop', H: 'Hard drop' }[a]);
        b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (err) {   } b.classList.add('on'); down(a); });
        const rel = () => { b.classList.remove('on'); up(a); };
        b.addEventListener('pointerup', rel); b.addEventListener('pointercancel', rel); b.addEventListener('lostpointercapture', rel);
        pad.append(b);
      });
      root.append(pad);

      function update(dt) {
        fx.update(dt);
        const ms = dt * 1000;
        if (dropT > 0) dropT = Math.max(0, dropT - dt);
        for (let i = flash.length - 1; i >= 0; i--) if ((flash[i].t += dt) > .18) flash.splice(i, 1);
        for (let i = trails.length - 1; i >= 0; i--) if ((trails[i].t += dt) > .28) trails.splice(i, 1);
        const rn = performance.now(), rg = (rn - (update.ln || rn)) / 1000, rd = rg > .4 ? dt : rg; update.ln = rn;
        if (state === 'play' || state === 'clear') { runT += rd; if (mode === 'ultra' && runT >= 120) { endMode(); return; } }
        if (state === 'clear' && (clearT += dt) >= CLEAR_T) finishClear();
        if (state === 'over') overT += dt;
        if (dasDir && (state === 'play' || state === 'clear')) {
          const prev = dasT; dasT += ms;
          if (live() && dasT >= DAS) {
            let n = prev < DAS ? 1 + Math.floor((dasT - DAS) / ARR) : Math.floor((dasT - DAS) / ARR) - Math.floor((prev - DAS) / ARR);
            while (n-- > 0 && shift(dasDir));
          }
        }
        if (!live()) return;
        if (held.D) {
          softAcc += dt;
          const si = Math.min(grav() / 20, .05);
          while (softAcc >= si && cur) { softAcc -= si; if (!softStep()) { softAcc = 0; break; } }
        }
        if (grounded()) { if ((lockT += dt) >= LOCK) lock(); }
        else { acc += dt; const gi = grav(); while (acc >= gi && cur) { acc -= gi; if (!fall()) { acc = 0; break; } } }
      }

      function mini(type, cx, cy, cs, a = 1) {
        const cells = TP[type][0];
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (const [x, y] of cells) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const ox = cx - (x1 - x0 + 1) * cs / 2, oy = cy - (y1 - y0 + 1) * cs / 2;
        ctx.globalAlpha = a;
        for (const [x, y] of cells) ctx.drawImage(spr[type], ox + (x - x0) * cs, oy + (y - y0) * cs, cs, cs);
        ctx.globalAlpha = 1;
      }
      function pill(text, x, y, bgc, fg) {
        ctx.font = font(12, 900); const w = ctx.measureText(text).width + 18;
        ctx.fillStyle = bgc; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 11, w, 22, 11); ctx.fill();
        ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 1); ctx.textBaseline = 'alphabetic';
      }
      function draw(dt) {
        ctx.save(); fx.shake(ctx, dt);
        ctx.drawImage(bg, 0, 0, W, H);
        ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.font = font(score > 999999 ? 17 : 22, 900); ctx.fillText(fmtN(score), 68, 188);
        ctx.font = font(24, 900); ctx.fillText(st.level, 68, 254); ctx.fillText(lines, 68, 320);
        if (st.b2b) pill('B2B', 68, 372, '#ffd23f', '#3a2470');
        if (st.combo > 0) pill('COMBO ' + st.combo, 68, 404, '#ff7ac8', '#fff');
        if (mode !== 'marathon' && state !== 'ready') {
          ctx.font = font(12, 900); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText(mode === 'sprint' ? 'SPRINT' : 'ULTRA', 68, 448);
          ctx.font = font(20, 900); ctx.fillStyle = '#fff'; ctx.fillText(mode === 'sprint' ? fmtT(runT) : fmtT(Math.max(0, 120 - runT)), 68, 474);
          if (mode === 'sprint') { ctx.font = font(13, 800); ctx.fillStyle = '#7ff0ff'; ctx.fillText(Math.max(0, 40 - lines) + ' to go', 68, 496); }
          ctx.fillStyle = '#fff';
        }
        if (hold) mini(hold, 68, 76, 22, holdUsed ? .35 : 1);
        if (queue.length >= 5) { mini(queue[0], 492, 74, 22); for (let i = 1; i < 5; i++) mini(queue[i], 492, 96 + i * 54, 16, .9); }

        ctx.save(); ctx.beginPath(); ctx.rect(WX, 0, WW, WY + WH); ctx.clip();
        const dk = dropT > 0 ? 1 - Math.pow(1 - dropT / DROP_T, 2) : 0;
        const greyFrom = state === 'over' ? T_ROWS - overT * 34 : 99;
        for (let y = 0; y < T_ROWS; y++) {
          const row = board[y];
          if (state === 'clear' && clearRows.includes(y)) continue;
          const py = WY + (y - T_HID) * CS - (dk && drop ? drop[y] * CS * dk : 0);
          for (let x = 0; x < T_COLS; x++) if (row[x]) ctx.drawImage(y >= greyFrom ? grey : spr[row[x]], WX + x * CS, py, CS, CS);
        }
        if (state === 'clear') {
          const k = clearT / CLEAR_T, s = CS * (1 - .7 * easeOut(k));
          for (const y of clearRows) {
            const py = WY + (y - T_HID) * CS;
            ctx.globalAlpha = 1 - k * .8;
            for (let x = 0; x < T_COLS; x++) if (board[y][x]) ctx.drawImage(spr[board[y][x]], WX + x * CS + (CS - s) / 2, py + (CS - s) / 2, s, s);
            ctx.globalAlpha = .75 * (1 - k); ctx.fillStyle = '#fff'; ctx.fillRect(WX, py + 2, WW, CS - 4);
          }
          ctx.globalAlpha = 1;
        }
        for (const t of trails) {
          const k = t.t / .28, g = ctx.createLinearGradient(0, t.y0, 0, t.y1 + CS);
          g.addColorStop(0, rgba(t.c, 0)); g.addColorStop(1, rgba(t.c, .55 * (1 - k)));
          ctx.fillStyle = g; ctx.fillRect(t.x + 3, t.y0, CS - 6, t.y1 - t.y0 + CS);
        }
        if (cur && state === 'play') {
          const gy = ghostY(), col = T_COL[cur.type], cells = TP[cur.type][cur.rot];
          ctx.lineWidth = 2; ctx.strokeStyle = rgba(col, .9); ctx.fillStyle = rgba(col, .22);
          for (const [cx, cy] of cells) { ctx.fillRect(WX + (cur.x + cx) * CS + 1, WY + (gy + cy - T_HID) * CS + 1, CS - 2, CS - 2); ctx.strokeRect(WX + (cur.x + cx) * CS + 2, WY + (gy + cy - T_HID) * CS + 2, CS - 4, CS - 4); }
          const lk = grounded() ? lockT / LOCK : 0;
          for (const [cx, cy] of cells) {
            const x = WX + (cur.x + cx) * CS, y = WY + (cur.y + cy - T_HID) * CS;
            ctx.drawImage(spr[cur.type], x, y, CS, CS);
            if (lk) { ctx.fillStyle = `rgba(255,255,255,${.3 * lk})`; ctx.fillRect(x, y, CS, CS); }
          }
        }
        for (const f of flash) { ctx.fillStyle = `rgba(255,255,255,${.8 * (1 - f.t / .18)})`; ctx.fillRect(WX + f.x * CS, WY + (f.y - T_HID) * CS, CS, CS); }
        ctx.restore();
        fx.draw(ctx);
        ctx.restore();
      }
      function intro() {
        api.overlay({
          kicker: 'Puzzle', title: 'Tetris',
          text: 'Move and rotate the falling blocks to fill rows. Full rows vanish; four at once is a Tetris. Marathon speeds up every 10 lines.',
          button: 'Marathon', onAction: () => start(1),
          secondary: 'Sprint and Ultra', onSecondary: modes
        });
      }
      function modes() {
        api.overlay({
          kicker: 'Modes', title: 'Race the clock',
          text: `Sprint: clear 40 lines as fast as you can${tsave.sprint ? ' (best ' + fmtT(tsave.sprint) + ')' : ''}. Ultra: score as much as you can in 2 minutes${tsave.ultra ? ' (best ' + fmtN(tsave.ultra) + ')' : ''}.`,
          button: 'Sprint 40 lines', onAction: () => start(1, 'sprint'),
          secondary: 'Ultra 2 minutes', onSecondary: () => start(1, 'ultra')
        });
      }
      api.loop(dt => { update(dt); draw(dt); });
      intro();
    }
  });
})();

