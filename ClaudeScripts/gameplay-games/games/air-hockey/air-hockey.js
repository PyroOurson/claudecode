
(() => {
  'use strict';
  const C = Ameplay.colors;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const font = (w, px, it) => `${it ? 'italic ' : ''}${w} ${px}px Nunito, system-ui, sans-serif`;
  const num = v => Math.round(v).toLocaleString('en-US');
  const arcPts = (cx, cy, r, a0, a1, n) => {
    const p = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return p;
  };

  const seg = (ax, ay, bx, by, o) => {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-6;
    return Object.assign({ ax, ay, bx, by, dx, dy, l2: l * l, nx: -dy / l, ny: dx / l, r: 0, e: .5 }, o);
  };
  const HIT = { nx: 0, ny: 0, vn: 0, t: 0 };
  function hitSeg(b, R, s) {
    if (s.one && (b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny < R * .5) return false;
    let t = ((b.x - s.ax) * s.dx + (b.y - s.ay) * s.dy) / s.l2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = s.ax + s.dx * t, py = s.ay + s.dy * t, rr = R + s.r;
    let nx = b.x - px, ny = b.y - py;
    const d2 = nx * nx + ny * ny;
    if (d2 >= rr * rr) return false;
    const d = Math.sqrt(d2);
    if (d > 1e-6) { nx /= d; ny /= d; } else { nx = s.nx; ny = s.ny; }
    b.x = px + nx * rr; b.y = py + ny * rr;
    const vn = b.vx * nx + b.vy * ny;
    HIT.nx = nx; HIT.ny = ny; HIT.vn = vn; HIT.t = t;
    if (vn < 0) { const k = (1 + (vn > -45 ? 0 : s.e)) * vn; b.vx -= k * nx; b.vy -= k * ny; }
    return true;
  }

  const layer = (w, h, dpr, fn) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    fn(x);
    return c;
  };

  const sparks = () => {
    const P = [];
    return {
      burst(x, y, n, color, spd, life, grav = 0, size = 2.5) {
        for (let i = 0; i < n; i++) {
          if (P.length > 280) P.shift();
          const a = Math.random() * TAU, s = spd * (.25 + Math.random() * .75);
          P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (.55 + Math.random() * .45), t: 0, color, g: grav, r: size * (.5 + Math.random() * .7) });
        }
      },
      update(dt) {
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          p.t += dt;
          if (p.t >= p.life) { P.splice(i, 1); continue; }
          const k = 1 - 2.2 * dt;
          p.vx *= k; p.vy = p.vy * k + p.g * dt;
          p.x += p.vx * dt; p.y += p.vy * dt;
        }
      },
      draw(ctx, add) {
        if (!P.length) return;
        if (add) ctx.globalCompositeOperation = 'lighter';
        for (const p of P) {
          const k = 1 - p.t / p.life;
          ctx.globalAlpha = k; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.4 + .6 * k), 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      },
      clear() { P.length = 0; }
    };
  };

  const banner = (ctx, m, x, y, size) => {
    if (!m || m.t > m.life) return;
    const k = m.t, a = Math.min(1, (m.life - k) / .35), s = 1 + .35 * Math.max(0, 1 - k * 7);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(900, size, 1); ctx.lineJoin = 'round';
    ctx.lineWidth = size * .22; ctx.strokeStyle = 'rgba(26,12,60,.85)'; ctx.strokeText(m.a, 0, 0);
    const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
    g.addColorStop(0, '#fffbe0'); g.addColorStop(.5, m.c || '#ffd23f'); g.addColorStop(1, m.c2 || '#ff8a2a');
    ctx.fillStyle = g; ctx.fillText(m.a, 0, 0);
    if (m.b) {
      ctx.font = font(900, Math.round(size * .4)); ctx.lineWidth = size * .12;
      ctx.strokeText(m.b, 0, size * .78); ctx.fillStyle = '#fff'; ctx.fillText(m.b, 0, size * .78);
    }
    ctx.restore();
  };

  const segCss = id => `
.gm-${id} .seg{display:inline-flex;padding:4px;border-radius:999px;background:var(--sunk);gap:2px}
.gm-${id} .seg[hidden]{display:none}
.gm-${id} .seg button{height:32px;padding:0 16px;border:0;border-radius:999px;background:none;font:800 13.5px/1 var(--sans);color:var(--muted);cursor:pointer}
.gm-${id} .seg button:hover{color:var(--ink)}
.gm-${id} .seg button[aria-pressed="true"]{background:#fff;color:var(--accent);box-shadow:0 2px 8px rgba(31,29,43,.12)}`;

  Ameplay.register({
    id: 'air-hockey',
    title: 'Air Hockey',
    category: 'Sports',
    blurb: 'Smash the puck past the computer or a friend online. First to seven wins.',
    help: 'Move the mouse or drag a finger to steer your mallet · or <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> / <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> · stay out of the goal crease',
    better: 'high',
    format: num,
    width: 940,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="22" cy="40" r="14"/><circle cx="22" cy="40" r="6"/><circle cx="46" cy="20" r="8" fill="currentColor"/><path d="M33 29l5-5M30 22l4-2M40 34l2-4" opacity=".3"/></svg>',
    css: segCss('air-hockey') + `
.gm-air-hockey{gap:14px}
.gm-air-hockey .bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
@media (max-width:520px){.gm-air-hockey .seg button{padding:0 11px;font-size:12.5px}}
@media (pointer:coarse){.gm-air-hockey .seg button{height:40px}}`,
    mount(root, api) {
      const W = 900, H = 500, L = 40, RR = 860, T = 40, B = 460, CR = 70, MID = 450, CY = 250, GT = 158, GB = 342, PR = 22, MR = 36, HS = 1 / 480, PMAX = 1900, GOALS = 7, DELAY = 90;
      const DIFF = [
        { name: 'Easy', speed: 520, acc: 3000, err: 70, aim: 80, react: .2, mul: 1 },
        { name: 'Normal', speed: 860, acc: 5600, err: 34, aim: 34, react: .1, mul: 2 },
        { name: 'Hard', speed: 1250, acc: 9500, err: 12, aim: 20, react: .045, mul: 3 },
        { name: 'Hardest', speed: 2000, acc: 17000, err: 0, aim: 0, react: .14, mul: 4, pro: true, slow: 250, lead: .4, bankPen: 30, reach: 12, swing: .26, home: 150 }
      ];
      const MODES = [['cpu', 'vs CPU'], ['net', 'Online']], CRZ = 88, CRL = 110;
      const net = api.net, invited = !!net.invite, coarse = matchMedia('(pointer: coarse)').matches;
      const saved = api.load() || {};
      let diff = clamp(saved.diff ?? 1, 0, DIFF.length - 1) | 0, mode = invited ? 'net' : MODES.some(m => m[0] === saved.mode) ? saved.mode : 'cpu';
      root.innerHTML = `<div class="bar"><div class="seg" role="group" aria-label="Mode">${MODES.map(([k, t]) => `<button data-m="${k}" aria-pressed="${k === mode}">${t}</button>`).join('')}</div><div class="seg" role="group" aria-label="Difficulty">${DIFF.map((d, i) => `<button data-d="${i}" aria-pressed="${i === diff}">${d.name}</button>`).join('')}</div></div>`;
      const segBtns = [...root.querySelectorAll('[data-d]')], modeBtns = [...root.querySelectorAll('[data-m]')], barEl = root.firstChild, diffSeg = segBtns[0].parentNode;

      const PORT = matchMedia('(orientation: portrait) and (max-width: 1100px)').matches, VW = PORT ? H : W, VH = PORT ? W + 80 : H;
      const { canvas, ctx, toLocal: tl } = api.canvas(VW, VH);
      const fit = () => { if (PORT) canvas.style.width = `min(100%, ${VW}px, calc((100dvh - var(--goff, 250px) - ${barEl.offsetHeight + 14}px) * ${(VW / VH).toFixed(4)}))`; };

      const XF = PORT ? [[0, -1, 1, 0, 0, W + 40], [0, 1, -1, 0, H, 40]] : [[1, 0, 0, 1, 0, 0], [-1, 0, 0, -1, W, H]];
      let flip = 0;
      const toLocal = e => { const q = tl(e), [a, b, c, d, ex, f] = XF[flip], X = q.x - ex, Y = q.y - f, det = a * d - b * c; return { x: (d * X - c * Y) / det, y: (a * Y - b * X) / det }; };
      const dpr = canvas.width / VW, fx = sparks(), keys = api.keys;

      const segs = [];
      const poly = pts => { for (let i = 0; i < pts.length - 1; i++) segs.push(seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], { e: .9 })); };
      poly([[L, GT], [L, T + CR], ...arcPts(L + CR, T + CR, CR, Math.PI, Math.PI * 1.5, 10), [RR - CR, T], ...arcPts(RR - CR, T + CR, CR, Math.PI * 1.5, TAU, 10), [RR, GT]]);
      poly([[RR, GB], ...arcPts(RR - CR, B - CR, CR, 0, Math.PI / 2, 10), [L + CR, B], ...arcPts(L + CR, B - CR, CR, Math.PI / 2, Math.PI, 10), [L, GB]]);

      const puck = { x: MID - 150, y: CY, vx: 0, vy: 0 };
      const me = { x: L + 90, y: CY, vx: 0, vy: 0, tx: L + 90, ty: CY };
      const ai = { x: RR - 90, y: CY, vx: 0, vy: 0, tx: RR - 90, ty: CY, ux: -1, uy: 0, sx: 0, sy: 0, svx: 0, svy: 0, seen: 0, age: 0, err: 0, aimOff: 0, bank: 0, strike: 0, stuck: 0, side: 0, mx: 0, my: 0, opt: -1, gy: 0 };
      let idleT = 0, state = 'ready', sMe = 0, sAi = 0, glow = 0, glowSide = 0, msg = null, gen = 0, hitCd = 0, wallCd = 0, shake = 0, cd = 0, cdN = 0, clock = 0, overAt = 0;
      let online = null, wired = false, lobbying = false, acc = 0, simT = 0, stepN = 0, epoch = 0, off = 0, meRe = false, peerRe = false, sentX = -1, sentY = -1;
      const trail = new Float32Array(16); let trailI = 0;
      const buf = [], evq = [], cdM = { a: '', t: 0, life: 1.3, c: '#ffffff', c2: '#b9a8ff' };
      const own = () => (online === 'guest' ? ai : me);
      const scoreText = () => (online === 'guest' ? sAi + ' : ' + sMe : sMe + ' : ' + sAi);
      const r1 = v => Math.round(v * 10) / 10;
      const ev = o => { o.t = 'e'; o.T = Math.round(simT); net.send(o); };

      const clampM = (m, right) => {
        const x0 = right ? MID + MR : L + MR, x1 = right ? RR - MR : MID - MR;
        m.x = clamp(m.x, x0, x1); m.y = clamp(m.y, T + MR, B - MR);
        const cx = m.x < L + CR ? L + CR : m.x > RR - CR ? RR - CR : 0, cy = m.y < T + CR ? T + CR : m.y > B - CR ? B - CR : 0;
        if (cx && cy) {
          const dx = m.x - cx, dy = m.y - cy, d = Math.hypot(dx, dy), lim = CR - MR;
          if (d > lim) { m.x = cx + dx / d * lim; m.y = cy + dy / d * lim; }
        }
        const gx = right ? RR : L, ex = m.x - gx, ey = m.y - CY, ed = Math.hypot(ex, ey);
        if (ed < CRL) {
          const k = ed > 1e-3 ? 1 : 0, ux = k ? ex / ed : (right ? -1 : 1), uy = k ? ey / ed : 0;
          m.x = gx + ux * CRL; m.y = CY + uy * CRL;
          if (m.y < T + MR || m.y > B - MR) { m.y = clamp(m.y, T + MR, B - MR); m.x = gx + (right ? -1 : 1) * Math.sqrt(Math.max(0, CRL * CRL - (m.y - CY) * (m.y - CY))); }
        }
      };
      const hitMallet = (m, who) => {
        let nx = puck.x - m.x, ny = puck.y - m.y;
        const rr = PR + MR, d2 = nx * nx + ny * ny;
        if (d2 >= rr * rr) return;
        const d = Math.sqrt(d2) || 1e-6; nx /= d; ny /= d;
        puck.x = m.x + nx * rr; puck.y = m.y + ny * rr;
        const rvn = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny;
        if (rvn < 0) {
          puck.vx -= 1.88 * rvn * nx; puck.vy -= 1.88 * rvn * ny;
          const sp = Math.hypot(puck.vx, puck.vy);
          if (sp > PMAX) { puck.vx *= PMAX / sp; puck.vy *= PMAX / sp; }
          if (rvn < -260 && hitCd <= 0) {
            hitCd = .07;
            hitFx(m.x + nx * MR, m.y + ny * MR, who, rvn);
            if (online === 'host') ev({ e: 'hit', x: Math.round(m.x + nx * MR), y: Math.round(m.y + ny * MR), w: who, r: Math.round(rvn) });
          }
        }
      };
      const hitFx = (x, y, who, rvn) => {
        api.sfx('hit');
        fx.burst(x, y, Math.min(16, 4 - rvn / 120 | 0), who ? '#8fc2ff' : '#ff9aa8', 120 - rvn * .2, .35);
        if (rvn < -1100) shake = .15;
      };
      const separate = (m, right) => {
        const dx = m.x - puck.x, dy = m.y - puck.y, rr = PR + MR, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) return;
        const d = Math.sqrt(d2) || 1e-6;
        m.x = puck.x + dx / d * rr; m.y = puck.y + dy / d * rr;
        clampM(m, right);
      };
      const fold = (y, a, b) => { const sp = b - a; let k = (y - a) % (2 * sp); if (k < 0) k += 2 * sp; return a + (k > sp ? 2 * sp - k : k); };

      const aiThink = dt => {
        const P = DIFF[diff];
        ai.seen += dt; ai.age += dt;
        if (ai.seen >= P.react) { ai.seen = 0; ai.age = 0; ai.sx = puck.x; ai.sy = puck.y; ai.svx = puck.vx; ai.svy = puck.vy; ai.mx = me.x; ai.my = me.y; }
        const pro = !!P.pro, ry = ai.sy + ai.svy * ai.age, pvx = ai.svx, pvy = ai.svy;
        let px = ai.sx + ai.svx * ai.age, py = pro ? fold(ry, T + PR, B - PR) : ry;
        const side = px > MID ? 1 : 0;
        if (side !== ai.side) {
          ai.side = side; ai.strike = 0; ai.stuck = 0;
          ai.err = (Math.random() - .5) * 2 * P.err; ai.aimOff = (Math.random() - .5) * 2 * P.aim; ai.bank = Math.random() < .3 ? (Math.random() < .5 ? -1 : 1) : 0;
        }
        let tx, ty, fast = false;
        if (state !== 'play') {
          tx = RR - 80; ty = CY;
        } else if (pvx > 150 && px < ai.x - 8 && !(pro && side && pvx < P.slow)) {
          const lineX = pro ? RR - CRL - 6 : Math.min(ai.x, RR - CRL - 4), tt = (lineX - px) / pvx, yy = fold(ry + pvy * tt, T + PR, B - PR);
          tx = lineX; ty = pro ? clamp(yy, GT - 6, GB + 6) : lerp(CY, yy, .85) + ai.err;
          if (diff >= 2 && tt < .35) { tx = lineX - 30; fast = true; }
        } else if (!side) {
          tx = RR - (pro ? P.home : diff ? 175 : 125); ty = CY + (pro ? clamp((py - CY) * .5, -64, 64) : (py - CY) * .5); fast = pro;
        } else {
          const sp = Math.hypot(puck.vx, puck.vy);
          ai.stuck = sp < 60 ? ai.stuck + dt : 0;
          let gy = (diff ? CY + (me.y < CY ? 58 : -58) : CY) + ai.aimOff;
          if (pro) {
            const eta = Math.min(.25, Math.hypot(ai.x - px, ai.y - py) / P.speed) * (ai.strike > 0 ? 0 : P.lead);
            px = clamp(px + pvx * eta, MID, RR - PR); py = fold(ry + pvy * eta, T + PR, B - PR);
            if (ai.strike <= 0) {
              let bs = -1e9, bk = 0;
              for (let k = 0; k < 6; k++) {
                const g0 = CY + (k % 2 ? 54 : -54), bank = k < 2 ? 0 : k < 4 ? -1 : 1, wy = bank < 0 ? T + PR : B - PR, g1 = bank ? wy + (wy - g0) / .9 : g0;
                let ux = L - px, uy = g1 - py;
                const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
                const dist = (x, y) => { const t = (x - px) * ux + (y - py) * uy; return t < 0 ? 1e3 : Math.abs((x - px) * uy - (y - py) * ux); };
                let sc = Math.min(dist(ai.mx, ai.my), bank ? dist(ai.mx, 2 * wy - ai.my) : 1e3, 170) - (bank ? P.bankPen : 0) + (k === ai.opt ? 14 : 0);
                const qx = px - ux * (PR + MR + 34), qy = py - uy * (PR + MR + 34);
                if (qx > RR - MR - 2 || qy < T + MR + 2 || qy > B - MR - 2 || Math.hypot(qx - RR, qy - CY) < CRL + 2) sc -= 90;
                if (sc > bs) { bs = sc; bk = k; gy = g1; }
              }
              ai.opt = bk; ai.gy = gy;
            } else gy = ai.gy;
          } else if (ai.bank) gy = ai.bank < 0 ? 2 * (T + PR) - gy : 2 * (B - PR) - gy;
          let dx = px - (L - 10), dy = py - gy;
          const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
          const bx = px + dx * (PR + MR + 34), by = py + dy * (PR + MR + 34);
          if (ai.stuck > 1.1) {
            let ux = px - ai.x, uy = py - ai.y; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul;
            tx = px + ux * 70; ty = py + uy * 70; fast = true;
            if (ai.stuck > 1.8) ai.stuck = 0;
          } else if (ai.strike > 0 || Math.hypot(ai.x - bx, ai.y - by) < (pro ? P.reach : 8)) {
            if (ai.strike <= 0) { ai.strike = pro ? P.swing : .4; const ul = Math.hypot(px - ai.x, py - ai.y) || 1; ai.ux = (px - ai.x) / ul; ai.uy = (py - ai.y) / ul; }
            ai.strike -= dt;
            if (Math.hypot(puck.x - ai.x, puck.y - ai.y) > PR + MR + 60 && ai.strike < (pro ? P.swing - .1 : .3)) ai.strike = 0;
            tx = px + ai.ux * 80; ty = py + ai.uy * 80; fast = true;
          } else if (ai.x < px + 6 && Math.abs(ai.y - py) < PR + MR + 8) {
            tx = px + 46; ty = py + (py < CY ? 1 : -1) * (PR + MR + 20);
          } else { tx = bx; ty = by; }
        }
        ai.tx = tx; ai.ty = ty; ai.fast = fast;
      };
      const moveAi = h => {
        const P = DIFF[diff], vmax = P.speed * (ai.fast ? 1.25 : 1);
        let dvx = (ai.tx - ai.x) * 14, dvy = (ai.ty - ai.y) * 14;
        const dm = Math.hypot(dvx, dvy);
        if (dm > vmax) { dvx *= vmax / dm; dvy *= vmax / dm; }
        let ax = dvx - ai.vx, ay = dvy - ai.vy;
        const am = Math.hypot(ax, ay), lim = P.acc * h;
        if (am > lim) { ax *= lim / am; ay *= lim / am; }
        ai.vx += ax; ai.vy += ay;
        const ox = ai.x, oy = ai.y;
        ai.x += ai.vx * h; ai.y += ai.vy * h; clampM(ai, true);
        ai.vx = (ai.x - ox) / h; ai.vy = (ai.y - oy) / h;
      };

      const moveM = (m, right, h) => {
        const ox = m.x, oy = m.y, dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy), mx = 4200 * h;
        if (d > mx) { m.x += dx / d * mx; m.y += dy / d * mx; } else { m.x = m.tx; m.y = m.ty; }
        clampM(m, right);
        m.vx = (m.x - ox) / h; m.vy = (m.y - oy) / h;
      };
      const goalMsg = (view, p1, a, b) => {
        const mine = view === p1, good = mine;
        const txt = mode === 'cpu' ? (p1 ? 'GOAL!' : 'CPU SCORES') : mine ? 'GOAL!' : 'FRIEND SCORES';
        return { a: txt, b: view ? a + ' : ' + b : b + ' : ' + a, t: 0, life: 1.3, c: good ? '#ffd23f' : '#ff8fa8', c2: good ? '#ff8a2a' : '#ff2d6b' };
      };
      const goalFx = (p1, y, a, b) => {
        const view = online !== 'guest';
        glow = 1; glowSide = p1 ? 1 : 0; shake = .25;
        api.sfx(p1 === view ? 'good' : 'bad');
        fx.burst(p1 ? RR : L, y, 36, p1 ? '#ffd23f' : mode === 'cpu' ? '#ff6b81' : '#8ec5ff', 420, .9);
        msg = goalMsg(view, p1, a, b);
      };
      const goal = mine => {
        state = 'goal';
        if (mine) sMe++; else sAi++;
        api.score(scoreText());
        goalFx(mine, puck.y, sMe, sAi);
        if (online === 'host') ev({ e: 'goal', s: mine ? 0 : 1, y: Math.round(puck.y), a: sMe, b: sAi });
        const g0 = gen;
        if (sMe >= GOALS || sAi >= GOALS) { api.timeout(() => { if (g0 === gen && state === 'goal') over(); }, 1300); return; }
        api.timeout(() => {
          if (g0 !== gen || state !== 'goal') return;
          puck.x = mine ? MID + 150 : MID - 150; puck.y = CY; puck.vx = puck.vy = 0; epoch++;
          separate(me, false); separate(ai, true);
          state = 'play';
        }, 1200);
      };
      const step = h => {
        moveM(me, false, h);
        if (mode === 'cpu') moveAi(h); else moveM(ai, true, h);
        if (state === 'count') { separate(me, false); separate(ai, true); if ((cd -= h) <= 0) state = 'play'; return; }
        if (state !== 'play') return;
        puck.x += puck.vx * h; puck.y += puck.vy * h;
        const f = Math.exp(-.28 * h); puck.vx *= f; puck.vy *= f;
        if (mode === 'cpu' && !online) {
          const was = idleT;
          idleT = puck.x < MID - PR && Math.hypot(puck.vx, puck.vy) < 30 ? idleT + h : 0;
          if (was < 5 && idleT >= 5 && !msg) msg = { a: 'HIT IT!', b: '7-second rule', t: 0, life: 1.6, c: '#ffffff', c2: '#8ec5ff' };
          if (idleT > 7) { idleT = 0; puck.vx += 170; puck.vy += (CY - puck.y) * .5; api.sfx('tick'); }
        }
        for (const gx of [L, RR]) {
          const ex = puck.x - gx, ey = puck.y - CY;
          if (ex * ex + ey * ey < (CRL + 6) * (CRL + 6) && Math.hypot(puck.vx, puck.vy) < 220) { puck.vx += (gx === L ? 1 : -1) * 420 * h; puck.vy += Math.sign(ey) * 80 * h; }
        }
        hitMallet(me, 0); hitMallet(ai, 1);
        for (let i = 0; i < segs.length; i++) if (hitSeg(puck, PR, segs[i]) && HIT.vn < -320 && wallCd <= 0) { wallCd = .06; api.sfx('tick'); if (online === 'host') ev({ e: 'wall' }); }
        separate(me, false); separate(ai, true);
        if (puck.x < L - PR * .6) goal(false);
        else if (puck.x > RR + PR * .6) goal(true);
        else if (puck.y < 0 || puck.y > H) { puck.x = MID; puck.y = CY; puck.vx = puck.vy = 0; epoch++; }
      };

      const reset = () => {
        gen++; sMe = sAi = 0; glow = 0; msg = null; fx.clear();
        puck.x = MID - 150; puck.y = CY; puck.vx = puck.vy = 0; epoch++;
        ai.x = ai.tx = RR - 90; ai.y = ai.ty = CY; ai.vx = ai.vy = 0; ai.side = -1;
        api.score('0 : 0');
      };
      const begin = () => {
        if (mode === 'net') { if (!online) goOnline(); return; }
        reset();
        state = 'play';
      };
      const ready = () => {
        if (online) { online = null; net.close(); }
        flip = 0; api.hideOverlay(); reset(); state = 'ready';
      };
      const intro = () => {
        ready();
        api.overlay({
          kicker: 'Sports', title: 'Air Hockey',
          text: mode === 'net' ? `Play a friend on another device: create a room and send the code or invite link, or join with their code. First to ${GOALS} goals wins.`
            : `First to ${GOALS} goals wins. Your red mallet follows the mouse or your finger and must stay on your half and out of the shaded goal crease; hit the puck while moving to put pace on it. <b>Points:</b> 100 per goal you score, +500 for winning, multiplied ×1 / ×2 / ×3 / ×4 on Easy / Normal / Hard / Hardest. Now playing: <b>${DIFF[diff].name}</b>.`,
          button: 'Play', onAction: begin, secondary: 'Change mode', onSecondary: ready
        });
      };
      const over = () => {
        state = 'over'; overAt = clock;
        if (online) { if (online === 'host') ev({ e: 'over', a: sMe, b: sAi }); return netOver(); }
        const won = sMe > sAi, pts = (sMe * 100 + (won ? 500 : 0)) * DIFF[diff].mul;
        const nb = api.submit(pts);
        api.overlay({
          kicker: nb ? 'New best!' : won ? 'You win' : 'CPU wins', title: sMe + ' : ' + sAi,
          stats: [['Points', num(pts)], ['Level', DIFF[diff].name], ['Best', api.best != null ? num(api.best) : '—']],
          button: 'Play again', onAction: begin, secondary: 'Change mode', onSecondary: ready
        });
      };

      const snap = () => net.send({ t: 's', T: Math.round(simT), k: epoch, x: r1(puck.x), y: r1(puck.y), vx: Math.round(puck.vx), vy: Math.round(puck.vy), mx: r1(me.x), my: r1(me.y), st: state, c: r1(cd), a: sMe, b: sAi }, true);
      const sendM = () => { sentX = ai.tx; sentY = ai.ty; net.send({ t: 'm', x: r1(ai.tx), y: r1(ai.ty) }, true); };
      api.interval(() => { if (online === 'guest') sendM(); }, 50);
      const netOver = () => {
        const a = online === 'guest' ? sAi : sMe, b = online === 'guest' ? sMe : sAi;
        api.sfx(a > b ? 'win' : 'lose');
        api.overlay({ kicker: 'Online', title: a > b ? 'You win!' : 'Your friend wins', text: `Final score ${a} : ${b}.`, stats: [['You', a], ['Friend', b]], button: 'Rematch', onAction: rematch, secondary: 'Leave', onSecondary: intro });
      };
      const rematch = () => {
        if (!online) return intro();
        meRe = true; net.send({ t: 're' });
        if (online === 'host' && peerRe) return hostStart();
        api.overlay({ kicker: 'Online', title: 'Rematch', text: 'Waiting for your friend to tap Rematch…', button: null, secondary: 'Leave', onSecondary: intro });
      };
      const fresh = () => { reset(); state = 'count'; cd = 3; buf.length = evq.length = 0; meRe = peerRe = false; api.hideOverlay(); };
      const hostStart = () => { if (online !== 'host') return; fresh(); net.send({ t: 'start' }); };
      const onMsg = m => {
        if (!online || !m) return;
        if (m.t === 're') { peerRe = true; if (online === 'host' && meRe) hostStart(); else if (!meRe) api.toast('Your friend wants a rematch'); return; }
        if (online === 'host') {
          if (m.t === 'm') { ai.tx = clamp(+m.x || RR - 90, MID, RR); ai.ty = clamp(+m.y || CY, T, B); }
          return;
        }
        if (m.t === 's' && typeof m.T === 'number') {
          if (buf.length && m.T <= buf[buf.length - 1].T) return;
          const o = m.T - performance.now();
          off = !buf.length || o > off || o < off - 400 ? o : off + (o - off) * .02;
          buf.push(m); if (buf.length > 40) buf.shift();
        } else if (m.t === 'e') evq.push(m);
        else if (m.t === 'start') fresh();
      };
      const guestFrame = dt => {
        keyMove(dt);
        moveM(ai, true, Math.max(dt, 1e-3));
        if (ai.tx !== sentX || ai.ty !== sentY) sendM();
        if (!buf.length) return;
        const rt = performance.now() + off - DELAY;
        let i = buf.length - 1;
        while (i > 0 && buf[i].T > rt) i--;
        const a = buf[i], b = buf[i + 1];
        let x = a.x, y = a.y, mx = a.mx, my = a.my;
        if (b && b.k === a.k && rt >= a.T) {
          const u = clamp((rt - a.T) / (b.T - a.T || 1), 0, 1);
          x = lerp(a.x, b.x, u); y = lerp(a.y, b.y, u); mx = lerp(a.mx, b.mx, u); my = lerp(a.my, b.my, u);
        } else if (!b && a.st === 'play') {
          const e = clamp(rt - a.T, 0, 100) / 1000;
          x = clamp(x + a.vx * e, L - PR, RR + PR); y = clamp(y + a.vy * e, T + PR, B - PR);
        }
        puck.x = +x || MID; puck.y = +y || CY; puck.vx = +a.vx || 0; puck.vy = +a.vy || 0; me.x = +mx || me.x; me.y = +my || me.y;
        state = a.st; cd = +a.c || 0;
        if (a.a !== sMe || a.b !== sAi) { sMe = a.a | 0; sAi = a.b | 0; api.score(scoreText()); }
        while (evq.length && evq[0].T <= rt) {
          const m = evq.shift();
          if (m.e === 'hit') hitFx(+m.x || 0, +m.y || 0, m.w ? 1 : 0, +m.r || -300);
          else if (m.e === 'wall') api.sfx('tick');
          else if (m.e === 'goal') goalFx(m.s === 0, +m.y || CY, m.a | 0, m.b | 0);
          else if (m.e === 'over') { sMe = m.a | 0; sAi = m.b | 0; api.score(scoreText()); state = 'over'; overAt = clock; netOver(); }
        }
        if (state === 'play' || state === 'goal') { trail[trailI * 2] = puck.x; trail[trailI * 2 + 1] = puck.y; trailI = (trailI + 1) % 8; }
      };
      const wire = () => {
        if (wired) return;
        wired = true;
        net.on('open', role => {
          online = role; flip = role === 'guest' ? 1 : 0; off = 0;
          fresh();
          if (role === 'host') api.timeout(hostStart, 400);
        });
        net.on('data', onMsg);
        net.on('close', () => {
          if (!online) return;
          online = null; gen++; state = 'left'; api.sfx('bad');
          api.overlay({ kicker: 'Online', title: 'Your friend left', text: 'The connection to your friend was lost.', button: 'Back to menu', onAction: intro });
        });
      };
      const goOnline = async () => {
        if (lobbying || online) return;
        wire(); lobbying = true;
        const role = await net.lobby({ title: 'Air Hockey online', text: `Create a room and send the code or invite link to a friend on another device, or type their code to join. First to ${GOALS} goals wins.` });
        lobbying = false;
        if (!role && api.alive && !online) intro();
      };

      const sync = () => {
        segBtns.forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.d === diff)));
        modeBtns.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.m === mode)));
        diffSeg.hidden = mode !== 'cpu'; fit();
      };
      segBtns.forEach(bt => bt.addEventListener('click', () => {
        diff = +bt.dataset.d; api.save({ diff, mode });
        sync(); bt.blur(); intro();
      }));
      modeBtns.forEach(bt => bt.addEventListener('click', () => {
        mode = bt.dataset.m; api.save({ diff, mode });
        sync(); bt.blur(); intro();
      }));
      const keyMove = dt => {
        const k = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0);
        const ax = k('KeyD', 'KeyA'), ay = k('KeyS', 'KeyW'), bx = k('ArrowRight', 'ArrowLeft'), by = k('ArrowDown', 'ArrowUp');
        kMove(own(), clamp(ax + bx, -1, 1), clamp(ay + by, -1, 1), dt);
      };
      const kMove = (m, sx, sy, dt) => {
        if (!sx && !sy) return;
        const [a, b, c, d] = XF[flip], det = a * d - b * c, right = m === ai;
        m.tx = clamp(m.x + (d * sx - c * sy) / det * 950 * dt, right ? MID : L, right ? RR : MID);
        m.ty = clamp(m.y + (a * sy - b * sx) / det * 950 * dt, T, B);
      };
      const aimAt = e => {
        if (state === 'over' || state === 'left') return;
        const p = toLocal(e);
        const m = own(); m.tx = p.x; m.ty = p.y;
        if (online === 'guest') sendM();
      };
      const restartable = () => state === 'ready';
      api.on(canvas, 'pointermove', aimAt);
      api.on(canvas, 'pointerdown', e => {
        e.preventDefault();
        if (restartable()) begin();
        aimAt(e);
      });
      api.on(window, 'keydown', e => { if (restartable() && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) begin(); });
      api.on(window, 'hashchange', () => {
        if (!net.invite || online || lobbying) return;
        mode = 'net'; api.save({ diff, mode }); sync(); ready(); goOnline();
      });

      const rinkPath = x => { x.beginPath(); x.roundRect(L, T, RR - L, B - T, CR); };
      const bg = layer(W, H, dpr, x => {
        let g = x.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#2f86ff'); g.addColorStop(.5, '#1257c9'); g.addColorStop(1, '#0a3a8c');
        x.fillStyle = g; x.beginPath(); x.roundRect(0, 0, W, H, 44); x.fill();
        x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.beginPath(); x.roundRect(5, 5, W - 10, H - 10, 40); x.stroke();
        for (const gx of [L, RR]) {
          g = x.createLinearGradient(gx - 30, 0, gx + 30, 0);
          g.addColorStop(0, '#050a1c'); g.addColorStop(.5, '#16233f'); g.addColorStop(1, '#050a1c');
          x.fillStyle = g; x.beginPath(); x.roundRect(gx - 24, GT - 4, 48, GB - GT + 8, 12); x.fill();
        }
        x.save(); x.shadowColor = 'rgba(0,20,60,.6)'; x.shadowBlur = 16; x.shadowOffsetY = 4;
        x.fillStyle = '#fff'; rinkPath(x); x.fill(); x.restore();
        x.save(); rinkPath(x); x.clip();
        g = x.createRadialGradient(MID, CY, 40, MID, CY, 520);
        g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#eef6ff'); g.addColorStop(1, '#cfe2f7');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.fillStyle = 'rgba(30,70,140,.16)';
        for (let yy = T + 11; yy < B; yy += 22) for (let xx = L + 11 + ((yy / 22 | 0) % 2) * 11; xx < RR; xx += 22) { x.beginPath(); x.arc(xx, yy, 1.3, 0, TAU); x.fill(); }
        x.lineCap = 'round';
        x.strokeStyle = 'rgba(47,123,245,.55)'; x.lineWidth = 5;
        for (const lx of [250, 650]) { x.beginPath(); x.moveTo(lx, T); x.lineTo(lx, B); x.stroke(); }
        x.lineWidth = 4;
        x.fillStyle = 'rgba(255,59,92,.08)';
        x.beginPath(); x.arc(L, CY, CRZ, -Math.PI / 2, Math.PI / 2); x.fill(); x.stroke();
        x.beginPath(); x.arc(RR, CY, CRZ, Math.PI / 2, Math.PI * 1.5); x.fill(); x.stroke();
        x.strokeStyle = 'rgba(255,59,92,.8)'; x.lineWidth = 6; x.beginPath(); x.moveTo(MID, T); x.lineTo(MID, B); x.stroke();
        x.lineWidth = 4; x.beginPath(); x.arc(MID, CY, 64, 0, TAU); x.stroke();
        x.fillStyle = 'rgba(255,59,92,.85)'; x.beginPath(); x.arc(MID, CY, 7, 0, TAU); x.fill();
        for (const [fx0, fy] of [[250, 140], [250, 360], [650, 140], [650, 360]]) { x.beginPath(); x.arc(fx0, fy, 5, 0, TAU); x.fill(); }
        g = x.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.38, 'rgba(255,255,255,0)'); g.addColorStop(.47, 'rgba(255,255,255,.55)'); g.addColorStop(.56, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.strokeStyle = 'rgba(10,40,100,.22)'; x.lineWidth = 14; rinkPath(x); x.stroke();
        x.restore();
        x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; rinkPath(x); x.stroke();
        x.fillStyle = '#081530';
        for (const gx of [L, RR]) { x.beginPath(); x.roundRect(gx - 6, GT, 12, GB - GT, 6); x.fill(); }
      });
      const shadowG = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadowG.addColorStop(0, 'rgba(10,30,80,.36)'); shadowG.addColorStop(.7, 'rgba(10,30,80,.22)'); shadowG.addColorStop(1, 'rgba(10,30,80,0)');
      const malletG = cols => {
        const base = ctx.createRadialGradient(-10, -12, 4, 0, 0, MR);
        base.addColorStop(0, cols[0]); base.addColorStop(.6, cols[1]); base.addColorStop(1, cols[2]);
        const knob = ctx.createRadialGradient(-5, -6, 1, 0, 0, 16);
        knob.addColorStop(0, '#ffffff'); knob.addColorStop(.35, cols[0]); knob.addColorStop(1, cols[2]);
        return { base, knob, rim: cols[2] };
      };
      const MG = [malletG(['#ff8a9a', '#ef2f4c', '#8e0f25']), malletG(['#8ec5ff', '#2f7bf5', '#0d3b8e'])];
      const puckG = ctx.createRadialGradient(-7, -8, 2, 0, 0, PR);
      puckG.addColorStop(0, '#fff6c4'); puckG.addColorStop(.45, '#ffd43b'); puckG.addColorStop(1, '#d68f00');
      const shadow = (x, y, r) => { ctx.save(); ctx.translate(x + 6, y + 8); ctx.scale(r * 1.15, r * 1.15); ctx.fillStyle = shadowG; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore(); };
      const drawMallet = (m, g) => {
        shadow(m.x, m.y, MR);
        ctx.save(); ctx.translate(m.x, m.y);
        ctx.fillStyle = g.base; ctx.beginPath(); ctx.arc(0, 0, MR, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, MR - 3, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(2, 3, 22, 0, TAU); ctx.fill();
        ctx.strokeStyle = g.rim; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.stroke();
        ctx.fillStyle = g.knob; ctx.beginPath(); ctx.arc(0, 0, 16, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(-5, -7, 5, 3, -.6, 0, TAU); ctx.fill();
        ctx.restore();
      };
      const pill = (x, y, r, l, lc, rt, rc, s) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(r);
        ctx.fillStyle = 'rgba(5,16,46,.82)'; ctx.beginPath(); ctx.roundRect(-104, -15, 208, 30, 15); ctx.fill();
        ctx.textBaseline = 'middle'; ctx.font = font(900, 13);
        ctx.textAlign = 'left'; ctx.fillStyle = lc; ctx.fillText(l, -90, .5);
        ctx.textAlign = 'right'; ctx.fillStyle = rc; ctx.fillText(rt, 90, .5);
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = font(900, 19); ctx.fillText(s, 0, 1);
        ctx.restore();
      };
      const tag = (x, y, r, t1, t2) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(r);
        ctx.shadowColor = 'rgba(0,20,60,.35)'; ctx.shadowBlur = 14; ctx.fillStyle = 'rgba(255,255,255,.96)';
        ctx.beginPath(); ctx.roundRect(-150, -32, 300, 64, 32); ctx.fill(); ctx.shadowBlur = 0;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = C.accent; ctx.font = font(900, 19); ctx.fillText(t1, 0, -10);
        ctx.fillStyle = C.muted; ctx.font = font(800, 14); ctx.fillText(t2, 0, 13);
        ctx.restore();
      };
      const bs = m => (PORT && m.a.length > 10 ? 44 : 56);
      const draw = t => {
        ctx.save();
        if (shake > 0) ctx.translate((Math.random() - .5) * 10 * shake, (Math.random() - .5) * 10 * shake);
        ctx.clearRect(-20, -20, VW + 40, VH + 40);
        ctx.save();
        const X = XF[flip]; ctx.transform(X[0], X[1], X[2], X[3], X[4], X[5]);
        ctx.drawImage(bg, 0, 0, W, H);
        if (!PORT) {
          ctx.save(); ctx.translate(MID, flip ? CY - 112 : CY + 112); if (flip) ctx.rotate(Math.PI);
          ctx.font = font(900, 40, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(47,123,245,.09)'; ctx.fillText('AIR HOCKEY', 0, 0);
          ctx.restore();
        }
        if (glow > 0) {
          const gx = glowSide ? RR : L, col = glowSide ? '255,210,63' : '255,77,109';
          const g = ctx.createRadialGradient(gx, CY, 10, gx, CY, 210);
          g.addColorStop(0, `rgba(${col},${(.85 * glow).toFixed(3)})`); g.addColorStop(1, `rgba(${col},0)`);
          ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(gx - 210, CY - 210, 420, 420);
          ctx.fillStyle = `rgba(${col},${glow.toFixed(3)})`; ctx.beginPath(); ctx.roundRect(gx - 6, GT, 12, GB - GT, 6); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
        }
        if (state === 'play' || state === 'ready' || state === 'count') {
          const sp = Math.hypot(puck.vx, puck.vy);
          if (sp > 500 && state === 'play') {
            for (let i = 1; i <= 7; i++) {
              const k = (trailI - i + 8) % 8, a = (1 - i / 8) * Math.min(1, (sp - 500) / 900) * .3;
              ctx.fillStyle = `rgba(255,170,0,${a.toFixed(3)})`; ctx.beginPath(); ctx.arc(trail[k * 2], trail[k * 2 + 1], PR * (1 - i * .07), 0, TAU); ctx.fill();
            }
          }
          shadow(puck.x, puck.y, PR);
          ctx.save(); ctx.translate(puck.x, puck.y);
          ctx.fillStyle = '#b36f00'; ctx.beginPath(); ctx.arc(0, 2, PR, 0, TAU); ctx.fill();
          ctx.fillStyle = puckG; ctx.beginPath(); ctx.arc(0, 0, PR, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(160,90,0,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, PR * .62, 0, TAU); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(-7, -9, 6, 3, -.5, 0, TAU); ctx.fill();
          ctx.restore();
        }
        if (online === 'guest') { drawMallet(me, MG[0]); drawMallet(ai, MG[1]); } else { drawMallet(ai, MG[1]); drawMallet(me, MG[0]); }
        fx.draw(ctx, true);
        ctx.restore();
        const cx = VW / 2, cy = PORT ? W + 40 - MID : CY, R1 = '#ff8a9a', B1 = '#8ec5ff';
        if (online === 'guest') pill(cx, 20, 0, 'YOU', B1, 'FRIEND', R1, sAi + '  :  ' + sMe);
        else pill(cx, 20, 0, 'YOU', R1, mode === 'cpu' ? 'CPU' : 'FRIEND', B1, sMe + '  :  ' + sAi);
        if (online) {
          const ms = net.rtt, px = PORT ? VW - 52 : VW - 92;
          ctx.fillStyle = 'rgba(5,16,46,.7)'; ctx.beginPath(); ctx.roundRect(px - 34, 10, 72, 20, 10); ctx.fill();
          ctx.fillStyle = ms < 90 ? '#22b07d' : ms < 180 ? '#ffd23f' : '#ef4f4f'; ctx.beginPath(); ctx.arc(px - 22, 20, 4, 0, TAU); ctx.fill();
          ctx.font = font(800, 11); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'; ctx.fillText(net.connected ? ms + ' ms' : '…', px - 13, 20.5);
        }
        if (msg) banner(ctx, msg, cx, cy - 20, bs(msg));
        if (state === 'count' && cd > 0) {
          cdM.a = String(Math.ceil(cd)); cdM.t = Math.ceil(cd) - cd;
          banner(ctx, cdM, cx, cy, 80);
        }
        if (state === 'ready') {
          const t1 = mode === 'cpu' ? 'vs CPU · ' + DIFF[diff].name : 'Online · first to ' + GOALS;
          const t2 = mode === 'net' ? (coarse ? 'Tap to play a friend' : 'Click or press Space to play a friend') : coarse ? 'Tap to start' : 'Click or press Space to start';
          tag(cx, cy, 0, t1, t2);
        }
        ctx.restore();
      };

      api.loop((dt, t) => {
        clock += dt;
        if (online === 'guest') guestFrame(dt);
        else if (online || state === 'play' || state === 'goal' || state === 'count') {
          keyMove(dt);
          if (mode === 'cpu') aiThink(dt);
          hitCd -= dt; wallCd -= dt;
          if (online) {
            acc = Math.min(acc + dt, .1);
            while (acc >= HS) { acc -= HS; step(HS); simT += HS * 1000; if (++stepN % 16 === 0) snap(); }
          } else {
            const n = Math.ceil(dt / HS), h = dt / n;
            for (let i = 0; i < n; i++) step(h);
          }
          if (state === 'play' || state === 'goal') { trail[trailI * 2] = puck.x; trail[trailI * 2 + 1] = puck.y; trailI = (trailI + 1) % 8; }
        }
        const n = state === 'count' ? Math.ceil(cd) : 0;
        if (n !== cdN) { cdN = n; if (n) api.sfx('tick'); }
        glow = Math.max(0, glow - dt * .8); shake = Math.max(0, shake - dt);
        if (msg) { msg.t += dt; if (msg.t > msg.life) msg = null; }
        fx.update(dt);
        draw(t);
      });
      sync(); api.timeout(fit, 60);
      if (invited) { api.save({ diff, mode }); ready(); goOnline(); } else intro();
    }
  });
})();

