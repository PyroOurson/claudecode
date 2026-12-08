
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const font = (s, w = 800) => `${w} ${s}px Nunito, system-ui, sans-serif`;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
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

  const B_COL = ['#ff4d6d', '#ff9f2e', '#ffd23f', '#2fcf78', '#3d96ff', '#b25cff'];
  const BR = 20, BD = 40, BRH = BR * Math.sqrt(3), BNC = 12, BMAXR = 16, BOMB = 6, RAIN = 7;
  const bLen = r => r & 1 ? BNC - 1 : BNC;
  const bOff = r => r & 1 ? BR : 0;
  function bNbrs(r, c) {
    const cand = r & 1
      ? [[r, c - 1], [r, c + 1], [r - 1, c], [r - 1, c + 1], [r + 1, c], [r + 1, c + 1]]
      : [[r, c - 1], [r, c + 1], [r - 1, c - 1], [r - 1, c], [r + 1, c - 1], [r + 1, c]];
    return cand.filter(([a, b]) => a >= 0 && a < BMAXR && b >= 0 && b < bLen(a));
  }
  function bCluster(grid, r, c, t) {
    const seen = new Set([r * 16 + c]), out = [[r, c]], st = [[r, c]];
    while (st.length) {
      const [a, b] = st.pop();
      for (const [p, q] of bNbrs(a, b)) if (grid[p][q] === t && !seen.has(p * 16 + q)) { seen.add(p * 16 + q); out.push([p, q]); st.push([p, q]); }
    }
    return out;
  }
  function bFloating(grid) {
    const seen = new Set(), st = [];
    for (let c = 0; c < bLen(0); c++) if (grid[0][c] >= 0) { seen.add(c); st.push([0, c]); }
    while (st.length) {
      const [a, b] = st.pop();
      for (const [p, q] of bNbrs(a, b)) if (grid[p][q] >= 0 && !seen.has(p * 16 + q)) { seen.add(p * 16 + q); st.push([p, q]); }
    }
    const out = [];
    for (let r = 0; r < BMAXR; r++) for (let c = 0; c < bLen(r); c++) if (grid[r][c] >= 0 && !seen.has(r * 16 + c)) out.push([r, c]);
    return out;
  }
  function drawBubble(x, s, col) {
    const c = s / 2, r = BR;
    x.save(); x.shadowColor = 'rgba(40,20,90,.3)'; x.shadowBlur = 4; x.shadowOffsetY = 2;
    const g = x.createRadialGradient(c - r * .35, c - r * .4, r * .1, c, c, r);
    g.addColorStop(0, tint(col, .55)); g.addColorStop(.5, col); g.addColorStop(1, tint(col, -.38));
    x.fillStyle = g; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fill(); x.restore();
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = r * .09; x.lineCap = 'round';
    x.beginPath(); x.arc(c, c, r * .78, .2 * Math.PI, .7 * Math.PI); x.stroke();
    const gg = x.createLinearGradient(0, c - r * .85, 0, c - r * .05);
    gg.addColorStop(0, 'rgba(255,255,255,.9)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gg; x.beginPath(); x.ellipse(c - r * .18, c - r * .44, r * .56, r * .34, -.4, 0, TAU); x.fill();
    sparkle(x, c - r * .46, c - r * .5, r * .17);
  }
  function drawBombBubble(x, s) {
    const c = s / 2, r = BR;
    drawBubble(x, s, '#3b3556');
    x.strokeStyle = '#c9a26b'; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(c + r * .35, c - r * .7); x.quadraticCurveTo(c + r * .7, c - r * 1.15, c + r * .95, c - r * .85); x.stroke();
    x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(c + r * .95, c - r * .85, 3.6, 0, TAU); x.fill();
    x.fillStyle = '#ff7a2e'; x.beginPath(); x.arc(c + r * .95, c - r * .85, 2, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.6;
    x.beginPath(); x.moveTo(c - 6, c + 2); x.lineTo(c + 6, c + 2); x.moveTo(c, c - 4); x.lineTo(c, c + 8); x.stroke();
  }
  function drawRainbowBubble(x, s) {
    const c = s / 2, r = BR;
    x.save(); x.shadowColor = 'rgba(40,20,90,.3)'; x.shadowBlur = 4; x.shadowOffsetY = 2;
    let g;
    if (x.createConicGradient) { g = x.createConicGradient(0, c, c); B_COL.concat(B_COL[0]).forEach((col, i) => g.addColorStop(i / 6, col)); }
    else { g = x.createLinearGradient(c - r, c - r, c + r, c + r); B_COL.forEach((col, i) => g.addColorStop(i / 5, col)); }
    x.fillStyle = g; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fill(); x.restore();
    const rg = x.createRadialGradient(c, c, 0, c, c, r);
    rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(.45, 'rgba(255,255,255,.1)'); rg.addColorStop(1, 'rgba(60,20,90,.35)');
    x.fillStyle = rg; x.beginPath(); x.arc(c, c, r, 0, TAU); x.fill();
    const gg = x.createLinearGradient(0, c - r * .85, 0, c - r * .05);
    gg.addColorStop(0, 'rgba(255,255,255,.9)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gg; x.beginPath(); x.ellipse(c - r * .18, c - r * .44, r * .56, r * .34, -.4, 0, TAU); x.fill();
    sparkle(x, c, c + 2, r * .4);
  }

  Ameplay.register({
    id: 'bubble-pop',
    title: 'Bubble Pop',
    category: 'Puzzle',
    blurb: 'Aim, bounce and pop three of a colour before the ceiling drops.',
    help: 'Aim with the mouse and click to shoot · <kbd>←</kbd> <kbd>→</kbd> aim · <kbd>↑</kbd> or <kbd>Space</kbd> shoot · <kbd>X</kbd> swap · touch: drag to aim, release to shoot, tap the next bubble to swap',
    better: 'high',
    format: v => fmtN(v),
    width: 600,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="14" r="7"/><circle cx="32" cy="14" r="7" fill="currentColor" opacity=".3"/><circle cx="46" cy="14" r="7"/><circle cx="25" cy="26" r="7"/><circle cx="39" cy="26" r="7"/><path d="M32 42l9-10" stroke-dasharray="1 5"/><circle cx="32" cy="50" r="7" fill="currentColor"/></svg>',
    mount(root, api) {
      const W = 480, H = 640, SX = 240, SY = 596, NX = 152, NY = 600, DANGER = 548, CEIL0 = 6, SPEED = 1350, HIT2 = (BD * .8) ** 2, SS = BD + 10, LO = .17;
      const { canvas, ctx, toLocal } = api.canvas(W, H);
      const dpr = canvas.width / W, fx = makeFx(), keys = api.keys;
      const spr = B_COL.map(c => sprite(SS, SS, dpr, x => drawBubble(x, SS, c)));
      spr[BOMB] = sprite(SS, SS, dpr, x => drawBombBubble(x, SS));
      spr[RAIN] = sprite(SS, SS, dpr, x => drawRainbowBubble(x, SS));
      const greyS = sprite(SS, SS, dpr, x => drawBubble(x, SS, '#9c99b4'));
      const bg = sprite(W, H, dpr, x => {
        const g = x.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#c4ecff'); g.addColorStop(.55, '#e2d9ff'); g.addColorStop(1, '#ffd6ea');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        blobs(x, W, H, [[80, 200, 160, '#ffffff', .55], [420, 380, 190, '#ffffff', .45], [240, 520, 200, '#ffb3dc', .35]]);
        x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.roundRect(8, 558, W - 16, 76, 24); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2; x.stroke();
        const lg = x.createRadialGradient(SX - 8, SY - 10, 4, SX, SY, 34);
        lg.addColorStop(0, '#ffffff'); lg.addColorStop(1, '#cfc6ff');
        x.save(); x.shadowColor = 'rgba(80,60,170,.35)'; x.shadowBlur = 10; x.shadowOffsetY = 4;
        x.fillStyle = lg; x.beginPath(); x.arc(SX, SY, 31, 0, TAU); x.fill(); x.restore();
        x.strokeStyle = '#8f80ef'; x.lineWidth = 3; x.beginPath(); x.arc(SX, SY, 31, 0, TAU); x.stroke();
        x.font = font(10, 900); x.letterSpacing = '1.5px'; x.textAlign = 'center'; x.fillStyle = '#7a6fb0';
        x.fillText('NEXT', NX, NY + 30); x.fillText('CEILING', 392, 618); x.letterSpacing = '0px';
      });

      const grid = Array.from({ length: BMAXR }, (_, r) => new Array(bLen(r)).fill(-1));
      let state = 'ready', level = 1, score = 0, ceil = CEIL0, dceil = CEIL0, perDrop = 8, shots = 8, nColors = 3;
      let cur = 0, next = 1, aim = Math.PI / 2, shot = null, ver = 0, guide = null, gAim = -1, gVer = -1, time = 0, aimId = null, overT = 0, curBorn = 0;
      const pops = [], falls = [];
      const bx = (r, c) => BR + bOff(r) + c * BD, by = r => ceil + BR + r * BRH;

      function hit(x, y) {
        const r0 = Math.round((y - ceil - BR) / BRH);
        for (let r = Math.max(0, r0 - 1); r <= Math.min(BMAXR - 1, r0 + 1); r++) {
          const c0 = Math.round((x - BR - bOff(r)) / BD);
          for (let c = Math.max(0, c0 - 1); c <= Math.min(bLen(r) - 1, c0 + 1); c++) {
            if (grid[r][c] < 0) continue;
            const dx = bx(r, c) - x, dy = by(r) - y;
            if (dx * dx + dy * dy < HIT2) return true;
          }
        }
        return false;
      }
      function snap(x, y, loose) {
        let best = null, bd = 1e9;
        const r0 = Math.round((y - ceil - BR) / BRH);
        for (let r = Math.max(0, r0 - 1); r <= Math.min(BMAXR - 1, r0 + 1); r++) for (let c = 0; c < bLen(r); c++) {
          if (grid[r][c] >= 0) continue;
          if (!loose && r > 0 && !bNbrs(r, c).some(([a, b]) => grid[a][b] >= 0)) continue;
          const d = (bx(r, c) - x) ** 2 + (by(r) - y) ** 2;
          if (d < bd) { bd = d; best = [r, c]; }
        }
        return best;
      }
      function trace(ang) {
        let x = SX, y = SY, dx = Math.cos(ang), dy = -Math.sin(ang);
        const pts = [x, y];
        for (let i = 0; i < 2000; i++) {
          x += dx * 3; y += dy * 3;
          if (x < BR) { x = 2 * BR - x; dx = -dx; pts.push(BR, y); }
          else if (x > W - BR) { x = 2 * (W - BR) - x; dx = -dx; pts.push(W - BR, y); }
          if (y <= ceil + BR || hit(x, y)) {
            const cell = snap(x, y) || snap(x, y, true);
            if (!cell) return null;
            pts.push(x, y, bx(cell[0], cell[1]), by(cell[0]));
            let len = 0;
            for (let j = 2; j < pts.length; j += 2) len += Math.hypot(pts[j] - pts[j - 2], pts[j + 1] - pts[j - 1]);
            return { pts, cell, len };
          }
        }
        return null;
      }
      function along(p, s) {
        for (let i = 2; i < p.length; i += 2) {
          const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
          if (s <= l) { const k = l ? s / l : 1; return [p[i - 2] + (p[i] - p[i - 2]) * k, p[i - 1] + (p[i + 1] - p[i - 1]) * k]; }
          s -= l;
        }
        return [p[p.length - 2], p[p.length - 1]];
      }
      function present() {
        const has = new Set();
        for (let r = 0; r < BMAXR; r++) for (const v of grid[r]) if (v >= 0 && v < 6) has.add(v);
        return [...has];
      }
      function pick() {
        if (level >= 2 && Math.random() < .07) return Math.random() < .5 ? BOMB : RAIN;
        const p = present();
        return p.length ? p[Math.random() * p.length | 0] : Math.random() * nColors | 0;
      }
      function refresh() {
        const p = present();
        if (!p.length) return;
        if (cur < 6 && !p.includes(cur)) cur = p[Math.random() * p.length | 0];
        if (next < 6 && !p.includes(next)) next = p[Math.random() * p.length | 0];
      }
      const occupied = () => grid.some(row => row.some(v => v >= 0));
      function lowest() { for (let r = BMAXR - 1; r >= 0; r--) if (grid[r].some(v => v >= 0)) return by(r) + BR; return 0; }

      function setupLevel() {
        for (const row of grid) row.fill(-1);
        ceil = dceil = CEIL0; nColors = [3, 4, 4, 5, 5, 6][Math.min(level - 1, 5)];
        perDrop = shots = Math.max(5, 9 - (level >> 1));
        const rows = Math.min(4 + level, 9), pat = (level - 1) % 4;
        const keep = (r, c) => pat === 1 ? Math.abs(c - (bLen(r) - 1) / 2) <= 1.5 + (rows - r) * .85
          : pat === 2 ? r < 2 || (c + r) % 4 !== 0
            : pat === 3 ? r < 2 || c < 4 || c > bLen(r) - 5 : true;
        for (let r = 0; r < rows; r++) for (let c = 0; c < bLen(r); c++) {
          if (!keep(r, c)) continue;
          let v = Math.random() * nColors | 0;
          if (c > 0 && grid[r][c - 1] >= 0 && Math.random() < .32) v = grid[r][c - 1];
          else if (r > 0 && Math.random() < .22) { const up = bNbrs(r, c).find(([a, b]) => a === r - 1 && grid[a][b] >= 0); if (up) v = grid[up[0]][up[1]]; }
          grid[r][c] = v;
        }
        for (const [r, c] of bFloating(grid)) grid[r][c] = -1;
        ver++; shot = null; pops.length = falls.length = 0; cur = pick(); next = pick(); curBorn = 1;
      }
      function newGame() { level = 1; score = 0; api.score(0); fx.clear(); setupLevel(); state = 'play'; }

      function fire() {
        if (state !== 'play' || shot || dceil < ceil - 1) return;
        const tr = trace(aim);
        if (!tr) return;
        shot = { k: cur, pts: tr.pts, cell: tr.cell, len: tr.len, s: 0, x: SX, y: SY };
        cur = next; next = pick(); curBorn = 1; api.sfx('tap');
      }
      function swap() {
        if (state !== 'play') return;
        [cur, next] = [next, cur]; curBorn = 1; api.sfx('tick');
      }
      function land() {
        const [r, c] = shot.cell, k = shot.k;
        shot = null;
        if (grid[r][c] >= 0) return;
        grid[r][c] = k; ver++;
        const x0 = bx(r, c), y0 = by(r);
        let popped = [];
        if (k === BOMB) {
          for (let a = 0; a < BMAXR; a++) for (let b = 0; b < bLen(a); b++) if (grid[a][b] >= 0 && (bx(a, b) - x0) ** 2 + (by(a) - y0) ** 2 <= (BD * 2.1) ** 2) popped.push([a, b]);
          fx.ring(x0, y0, '#ff9f2e', 120, .5, 16); fx.ring(x0, y0, '#fff', 80, .35, 8); fx.kick(9); api.sfx('hit');
        } else if (k === RAIN) {
          const seen = new Set();
          for (const [a, b] of bNbrs(r, c)) {
            const t = grid[a][b];
            if (t < 0 || t > 5 || seen.has(t)) continue;
            seen.add(t);
            const cl = bCluster(grid, a, b, t);
            if (cl.length >= 2) popped.push(...cl);
          }
          if (popped.length) popped.push([r, c]);
          else { const s = [...seen]; grid[r][c] = s.length ? s[0] : Math.random() * nColors | 0; }
        } else {
          const cl = bCluster(grid, r, c, k);
          if (cl.length >= 3) popped = cl;
        }
        for (const [a, b] of popped) {
          pops.push({ x: bx(a, b), y: by(a), k: grid[a][b], t: -Math.hypot(bx(a, b) - x0, by(a) - y0) / 900, b: false });
          grid[a][b] = -1;
        }
        const fl = popped.length ? bFloating(grid) : [];
        let fx0 = 0, fy0 = 0;
        for (const [a, b] of fl) {
          falls.push({ x: bx(a, b), y: by(a), k: grid[a][b], vx: rand(-110, 110), vy: rand(-260, -60) });
          fx0 += bx(a, b); fy0 += by(a); grid[a][b] = -1;
        }
        if (popped.length) {
          const p = popped.length * 10 * (popped.length > 5 ? 2 : 1);
          score += p; api.sfx('pop'); fx.text(x0, y0, '+' + p, '#fff', 22, .9);
        } else api.sfx('tick');
        if (fl.length) {
          const p = fl.length * 20 * (1 + (fl.length >> 2));
          score += p; fx.text(fx0 / fl.length, fy0 / fl.length, '+' + fmtN(p), '#ffd23f', 30, 1.2);
          if (fl.length >= 8) { next = BOMB; fx.text(SX, SY - 80, 'BOMB EARNED', '#ff7a2e', 22, 1.4); api.sfx('good'); }
        }
        api.score(score);
        if (!occupied()) { levelClear(); return; }
        if (--shots <= 0) { ceil += BRH; shots = perDrop; ver++; api.sfx('hit'); fx.kick(6); }
        if (lowest() > DANGER) { gameOver(); return; }
        refresh();
      }
      function levelClear() {
        state = 'clear';
        const bonus = 500 + 250 * level;
        score += bonus; api.score(score); api.sfx('win');
        fx.text(W / 2, 250, 'BOARD CLEAR!', '#fff', 40, 1.4);
        for (let i = 0; i < 6; i++) fx.burst(rand(60, W - 60), rand(120, 360), B_COL[i], 14, 320, 5, 500, 1.1);
        api.timeout(() => api.overlay({ kicker: 'Level ' + level + ' cleared', title: 'Board clear!', text: 'Next up: more rows' + (level < 5 ? ', more colours' : '') + ' and a faster ceiling.', stats: [['Score', fmtN(score)], ['Clear bonus', '+' + fmtN(bonus)]], button: 'Next level', onAction: () => { level++; setupLevel(); state = 'play'; } }), 1100);
      }
      function gameOver() {
        state = 'over'; overT = 0; api.sfx('lose'); fx.kick(10);
        const nb = api.submit(score);
        api.timeout(() => api.overlay({ kicker: nb ? 'New best!' : 'Game over', title: 'The ceiling got you', stats: [['Score', fmtN(score)], ['Level', level], ['Best', fmtN(api.best)]], button: 'Play again', onAction: newGame }), 1100);
      }

      const setAim = p => { aim = clamp(Math.atan2(Math.max(10, SY - p.y), p.x - SX), LO, Math.PI - LO); };
      canvas.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (state !== 'play') return;
        const p = toLocal(e);
        if (Math.hypot(p.x - NX, p.y - NY) < 28) { swap(); return; }
        setAim(p);
        if (e.pointerType === 'mouse') fire();
        else { aimId = e.pointerId; try { canvas.setPointerCapture(e.pointerId); } catch (err) {   } }
      });
      canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' ? state === 'play' : e.pointerId === aimId) setAim(toLocal(e)); });
      canvas.addEventListener('pointerup', e => {
        if (e.pointerId !== aimId) return;
        aimId = null;
        if (toLocal(e).y < SY - 30) fire();
      });
      canvas.addEventListener('pointercancel', () => { aimId = null; });
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
        const c = e.code;
        if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW') { e.preventDefault(); if (!e.repeat) fire(); }
        else if (c === 'KeyX' || c === 'KeyC' || c === 'ArrowDown' || c === 'KeyS' || c === 'ShiftLeft' || c === 'ShiftRight') { e.preventDefault(); if (!e.repeat) swap(); }
      });

      function update(dt) {
        time += dt; fx.update(dt);
        if (curBorn > 0) curBorn = Math.max(0, curBorn - dt * 5);
        if (state === 'play') {
          const l = keys.has('ArrowLeft') || keys.has('KeyA'), r = keys.has('ArrowRight') || keys.has('KeyD');
          if (l !== r) aim = clamp(aim + (l ? 1 : -1) * 1.5 * dt, LO, Math.PI - LO);
        }
        if (dceil < ceil) dceil = Math.min(ceil, dceil + BRH * dt * 4);
        if (shot) {
          shot.s += SPEED * dt;
          if (shot.s >= shot.len) land();
          else { const [x, y] = along(shot.pts, shot.s); shot.x = x; shot.y = y; }
        }
        for (let i = pops.length - 1; i >= 0; i--) {
          const p = pops[i];
          p.t += dt;
          if (p.t >= 0 && !p.b) { p.b = true; fx.burst(p.x, p.y, p.k < 6 ? B_COL[p.k] : '#fff', 7, 260, 4.5, 500, .6); }
          if (p.t >= .18) pops.splice(i, 1);
        }
        for (let i = falls.length - 1; i >= 0; i--) {
          const f = falls[i];
          f.vy += 1500 * dt; f.x += f.vx * dt; f.y += f.vy * dt;
          if (f.x < BR || f.x > W - BR) { f.vx = -f.vx; f.x = clamp(f.x, BR, W - BR); }
          if (f.y > H + BR) falls.splice(i, 1);
        }
        if (state === 'over') overT += dt;
      }

      function drawGuide() {
        if (aim !== gAim || ver !== gVer) { guide = trace(aim); gAim = aim; gVer = ver; }
        if (!guide) return;
        const p = guide.pts, end = guide.len - BR, col = cur < 6 ? B_COL[cur] : '#6c5ce7';
        let acc = 0, d = 36 + (time * 60) % 18;
        ctx.fillStyle = col;
        for (let i = 2; i < p.length && d < end; i += 2) {
          const x0 = p[i - 2], y0 = p[i - 1], l = Math.hypot(p[i] - x0, p[i + 1] - y0);
          while (d <= acc + l && d < end) {
            const k = (d - acc) / l;
            ctx.globalAlpha = .9 - .55 * d / guide.len;
            ctx.beginPath(); ctx.arc(x0 + (p[i] - x0) * k, y0 + (p[i + 1] - y0) * k, 3.6, 0, TAU); ctx.fill();
            d += 18;
          }
          acc += l;
        }
        ctx.globalAlpha = .7; ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.arc(p[p.length - 2], p[p.length - 1], BR - 2, 0, TAU); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
      }
      function draw(dt) {
        ctx.save(); fx.shake(ctx, dt);
        ctx.drawImage(bg, 0, 0, W, H);
        const oy = dceil - ceil, low = lowest() + oy;

        const pg = ctx.createLinearGradient(0, 0, 0, dceil);
        pg.addColorStop(0, '#4a3aa6'); pg.addColorStop(1, '#6d5bd6');
        ctx.fillStyle = pg; ctx.fillRect(0, 0, W, dceil);
        ctx.fillStyle = '#9d8cff'; ctx.fillRect(0, dceil - 4, W, 4);
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        for (let x = 20; x < W; x += 60) if (dceil > 18) { ctx.beginPath(); ctx.arc(x, dceil - 12, 3, 0, TAU); ctx.fill(); }

        const warn = state === 'play' && low > DANGER - BRH * 1.5;
        ctx.strokeStyle = warn ? `rgba(239,79,79,${.55 + .4 * Math.sin(time * 10)})` : 'rgba(239,79,79,.35)';
        ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(8, DANGER); ctx.lineTo(W - 8, DANGER); ctx.stroke(); ctx.setLineDash([]);

        let rmax = 0;
        for (let r = 0; r < BMAXR; r++) if (grid[r].some(v => v >= 0)) rmax = r;
        for (let r = 0; r < BMAXR; r++) {
          const y = by(r) + oy, gr = state === 'over' && rmax - r < overT * 14;
          for (let c = 0; c < bLen(r); c++) { const v = grid[r][c]; if (v >= 0) ctx.drawImage(gr ? greyS : spr[v], bx(r, c) - SS / 2, y - SS / 2, SS, SS); }
        }
        for (const p of pops) {
          if (p.t < 0) { ctx.drawImage(spr[p.k], p.x - SS / 2, p.y - SS / 2 + oy, SS, SS); continue; }
          const k = p.t / .18, s = SS * (1 + .45 * k);
          ctx.globalAlpha = 1 - k; ctx.drawImage(spr[p.k], p.x - s / 2, p.y - s / 2 + oy, s, s); ctx.globalAlpha = 1;
        }
        if (state === 'play' && !shot) drawGuide();
        for (const f of falls) ctx.drawImage(spr[f.k], f.x - SS / 2, f.y - SS / 2 + oy, SS, SS);
        if (shot) ctx.drawImage(spr[shot.k], shot.x - SS / 2, shot.y - SS / 2, SS, SS);

        ctx.save(); ctx.translate(SX, SY); ctx.rotate(-aim);
        ctx.fillStyle = '#6c5ce7'; ctx.beginPath(); ctx.moveTo(56, 0); ctx.lineTo(38, -10); ctx.lineTo(38, 10); ctx.closePath(); ctx.fill();
        ctx.restore();
        const cs = SS * (curBorn ? easeBack(1 - curBorn) : 1);
        if (cs > 0) ctx.drawImage(spr[cur], SX - cs / 2, SY - cs / 2, cs, cs);
        const ns = SS * .8;
        ctx.drawImage(spr[next], NX - ns / 2, NY - ns / 2, ns, ns);

        ctx.textAlign = 'center'; ctx.fillStyle = '#4b3a9e'; ctx.font = font(20, 900); ctx.fillText('LEVEL ' + level, 392, 594);
        for (let i = 0; i < perDrop; i++) {
          const x = 392 + (i - (perDrop - 1) / 2) * 12;
          ctx.fillStyle = i < shots ? (shots <= 2 ? '#ef4f4f' : '#7d6cf0') : 'rgba(110,100,170,.25)';
          ctx.beginPath(); ctx.arc(x, 604, 4, 0, TAU); ctx.fill();
        }
        fx.draw(ctx);
        ctx.restore();
      }
      api.loop(dt => { update(dt); draw(dt); });
      setupLevel();
      api.overlay({ kicker: 'Puzzle', title: 'Bubble Shooter', text: 'Shoot bubbles to make groups of three or more of one colour. Cut off whole clusters for big points. Each shot counts down until the ceiling drops - clear the board before it reaches the red line.', button: 'Play', onAction: newGame });
    }
  });
})();

