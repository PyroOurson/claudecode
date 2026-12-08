
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const font = (w, px, it) => `${it ? 'italic ' : ''}${w} ${px}px Nunito, system-ui, sans-serif`;
  const num = v => Math.round(v).toLocaleString('en-US');
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const arcPts = (cx, cy, r, a0, a1, n) => {
    const p = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return p;
  };
  const strokePts = (x, pts) => {
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
    x.stroke();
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

  Ameplay.register({
    id: 'pinball',
    title: 'Pinball',
    category: 'Arcade',
    blurb: 'Flippers, pop bumpers, a ramp and a jackpot. Keep the ball alive.',
    help: '<kbd>Z</kbd> / <kbd>←</kbd> left flipper · <kbd>M</kbd> / <kbd>→</kbd> right flipper · hold <kbd>Space</kbd> / <kbd>↓</kbd> to pull the plunger, release to launch · touch: tap left / right half, hold to plunge',
    better: 'high',
    format: num,
    width: 600,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 42l17 8" stroke-width="6"/><path d="M54 42l-17 8" stroke-width="6"/><circle cx="36" cy="18" r="7"/><circle cx="34" cy="16" r="2" fill="currentColor"/><circle cx="17" cy="22" r="5" opacity=".3"/><circle cx="48" cy="30" r="4" opacity=".3"/></svg>',
    mount(root, api) {
      const W = 520, H = 820, R = 10, G = 1050, HS = 1 / 600, VMAX = 2400, LANE = 474, PLX = 489, PL0 = 772, HW = 16;
      const { canvas, ctx, toLocal } = api.canvas(W, H);
      const dpr = canvas.width / W, fx = sparks();

      const segs = [], rails = [], chromes = [], rubbers = [];
      const poly = (pts, o, list) => {
        for (let i = 0; i < pts.length - 1; i++) segs.push(seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], o));
        if (list) list.push({ pts, r: o.r });
      };
      poly([[20, 840], ...arcPts(262, 262, 242, Math.PI, TAU, 56), [504, 840]], { r: 2, e: .4 }, rails);
      poly([[LANE, 840], [LANE, 330]], { r: 2, e: .4 }, rails);
      segs.push(seg(504, 300, LANE, 330, { r: 1.5, e: .2, one: true }));
      const guideL = [[56, 560], [56, 668], [146, 707]];
      poly(guideL, { r: 3, e: .3 }, chromes);
      poly(guideL.map(([x, y]) => [494 - x, y]), { r: 3, e: .3 }, chromes);
      poly([[20, 395], [52, 434]], { r: 4, e: .7 }, rubbers);
      poly([[LANE, 395], [442, 434]], { r: 4, e: .7 }, rubbers);
      for (const x of [150, 200, 250, 300]) poly([[x, 84], [x, 126]], { r: 5, e: .5 }, rubbers);
      poly([[327, 476], [327, 448]], { r: 3, e: .4 }, chromes);
      poly([[363, 476], [363, 448]], { r: 3, e: .4 }, chromes);
      const slings = [[[92, 585], [92, 645], [128, 667]], [[402, 585], [402, 645], [366, 667]]].map(p => {
        const sl = { p, flash: 0, cool: 0 };
        poly(p, { r: 4, e: .3 });
        segs.push(seg(p[2][0], p[2][1], p[0][0], p[0][1], { r: 4, e: .5, k: 1, sl }));
        return sl;
      });
      const TU = [.853, -.522], TN = [.522, .853];
      const targets = [-1.5, -.5, .5, 1.5].map(k => {
        const cx = 150 + TU[0] * 31 * k, cy = 447 + TU[1] * 31 * k;
        return { cx, cy, up: true, flash: 0, s: seg(cx - TU[0] * 12, cy - TU[1] * 12, cx + TU[0] * 12, cy + TU[1] * 12, { r: 4, e: .35 }) };
      });
      const BCOL = [['#ff3d71', '#ffd1dc'], ['#ffb02e', '#fff0c2'], ['#2ec7ff', '#d2f4ff']];
      const bumpers = [[168, 228], [292, 210], [232, 304]].map(([x, y], i) => ({ x, y, r: 24, flash: 0, cool: 0, c: BCOL[i] }));
      const mkF = (px, rest, up) => ({ px, py: 722, len: 72, r1: 11, r2: 6, rest, up, a: rest, w: 0, keys: new Set(), ptr: 0 });
      const flips = [mkF(157, .52, -.47), mkF(337, Math.PI - .52, Math.PI + .47)];
      const rampPts = [[345, 476], [345, 252], ...arcPts(382, 252, 37, Math.PI, TAU, 14).slice(1, -1), [419, 252], [419, 575]];
      const rseg = [];
      let RTOT = 0;
      for (let i = 0; i < rampPts.length - 1; i++) {
        const s = seg(rampPts[i][0], rampPts[i][1], rampPts[i + 1][0], rampPts[i + 1][1]);
        s.len = Math.sqrt(s.l2); s.ux = s.dx / s.len; s.uy = s.dy / s.len; s.s0 = RTOT; RTOT += s.len;
        rseg.push(s);
      }
      const lanes = [175, 225, 275].map(x => ({ x, y: 106, lit: false, in: false }));
      const sens = [[74, 612, 1000, 0], [420, 612, 1000, 0], [38, 640, 2500, 1], [456, 640, 2500, 1]].map(([x, y, pts, out]) => ({ x, y, pts, out, in: false, flash: 0 }));

      const mkIns = (x, y, r, col) => {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.8);
        glow.addColorStop(0, col + 'aa'); glow.addColorStop(.4, col + '44'); glow.addColorStop(1, col + '00');
        const core = ctx.createRadialGradient(x - r * .3, y - r * .35, 0, x, y, r);
        core.addColorStop(0, '#ffffff'); core.addColorStop(.45, col); core.addColorStop(1, col + 'cc');
        return { x, y, r, col, glow, core };
      };
      const laneIns = lanes.map(l => mkIns(l.x, 152, 6, '#ffe45c'));
      const multIns = [0, 1, 2, 3, 4].map(k => mkIns(187 + k * 30, 618 + (k - 2) * (k - 2) * 4, 10, '#ff9d2e'));
      const tgtIns = targets.map(t => mkIns(t.cx + TN[0] * 21, t.cy + TN[1] * 21, 5, '#4ad7ff'));
      const senIns = sens.map(s => mkIns(s.x, s.y + 30, 5, '#7dff6a'));
      const jackIns = mkIns(345, 540, 9, '#ffd23f');
      const saveIns = mkIns(247, 742, 7, '#ff4d6d');
      const insLit = (i, on) => {
        if (!on) return;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = i.glow; ctx.fillRect(i.x - i.r * 2.8, i.y - i.r * 2.8, i.r * 5.6, i.r * 5.6);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = i.core; ctx.beginPath(); ctx.arc(i.x, i.y, i.r, 0, TAU); ctx.fill();
      };
      const insDim = (x, i) => {
        x.fillStyle = i.col + '38'; x.beginPath(); x.arc(i.x, i.y, i.r, 0, TAU); x.fill();
        x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 1.5; x.stroke();
        x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(i.x - i.r * .3, i.y - i.r * .35, i.r * .35, 0, TAU); x.fill();
      };

      const playPath = x => { x.beginPath(); x.moveTo(20, 840); x.lineTo(20, 262); x.arc(262, 262, 242, Math.PI, TAU); x.lineTo(504, 840); x.closePath(); };
      const chevron = (x, cx, cy, s, a, col) => {
        x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col;
        x.beginPath(); x.moveTo(-s, -s * .5); x.lineTo(0, s * .5); x.lineTo(s, -s * .5); x.lineTo(s, s * .05); x.lineTo(0, s * 1.05); x.lineTo(-s, s * .05); x.closePath(); x.fill();
        x.restore();
      };
      const metal = (x, list, w) => {
        x.lineCap = x.lineJoin = 'round';
        for (const [lw, col, o] of [[w + 1.5, '#262536', 0], [w * .55, '#c9cedb', 0], [1.1, 'rgba(255,255,255,.9)', -.8]]) {
          x.lineWidth = lw; x.strokeStyle = col; x.save(); x.translate(o, o);
          for (const p of list) strokePts(x, p.pts || p);
          x.restore();
        }
      };
      const bg = layer(W, H, dpr, x => {
        let g = x.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, '#0c0920'); g.addColorStop(.5, '#251b4a'); g.addColorStop(1, '#0c0920');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.save(); playPath(x); x.clip();
        g = x.createLinearGradient(0, 0, 0, H);
        [[0, '#191451'], [.3, '#3a1a7d'], [.6, '#8b1f79'], [.85, '#d63f60'], [1, '#ff8a48']].forEach(s => g.addColorStop(s[0], s[1]));
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.save(); x.translate(232, 280);
        for (let i = 0; i < 28; i++) {
          x.rotate(TAU / 28);
          x.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(255,214,140,.03)';
          x.beginPath(); x.moveTo(0, 0); x.lineTo(820, -46); x.lineTo(820, 46); x.fill();
        }
        x.restore();
        const glow = (cx, cy, r, c) => { const gg = x.createRadialGradient(cx, cy, 0, cx, cy, r); gg.addColorStop(0, c); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
        glow(232, 258, 200, 'rgba(255,186,90,.4)'); glow(247, 655, 240, 'rgba(255,90,170,.28)');
        glow(110, 470, 130, 'rgba(70,200,255,.2)'); glow(400, 110, 150, 'rgba(120,120,255,.28)');
        const rnd = seeded(7);
        for (let i = 0; i < 120; i++) {
          const sx = 24 + rnd() * 450, sy = 26 + rnd() * 540, r = .5 + rnd() * 1.4;
          x.fillStyle = `rgba(255,255,255,${(.2 + rnd() * .6).toFixed(2)})`;
          x.beginPath(); x.arc(sx, sy, r, 0, TAU); x.fill();
        }
        x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 14; x.beginPath(); x.arc(230, 250, 104, 0, TAU); x.stroke();
        x.setLineDash([3, 9]); x.strokeStyle = 'rgba(255,230,160,.4)'; x.lineWidth = 3; x.beginPath(); x.arc(230, 250, 126, 0, TAU); x.stroke(); x.setLineDash([]);
        for (const ln of lanes) {
          x.fillStyle = 'rgba(8,4,36,.38)'; x.beginPath(); x.roundRect(ln.x - 21, 72, 42, 96, 16); x.fill();
          chevron(x, ln.x, 124, 6, 0, 'rgba(255,228,92,.35)');
        }
        for (const s of sens) { x.fillStyle = 'rgba(8,4,36,.3)'; x.beginPath(); x.roundRect(s.x - 15, s.y - 30, 30, 76, 12); x.fill(); chevron(x, s.x, s.y - 8, 5, 0, s.out ? 'rgba(255,120,120,.4)' : 'rgba(125,255,106,.4)'); }
        for (let k = 0; k < 3; k++) chevron(x, 345, 586 - k * 16, 8, Math.PI, `rgba(255,210,63,${.18 + k * .08})`);
        g = x.createLinearGradient(LANE, 0, 504, 0); g.addColorStop(0, '#0e0a26'); g.addColorStop(.5, '#2a2152'); g.addColorStop(1, '#0e0a26');
        x.fillStyle = g; x.fillRect(LANE, 262, 30, 600);
        x.save(); x.translate(212, 372); x.rotate(-.13);
        x.font = font(900, 38, 1); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
        x.lineWidth = 8; x.strokeStyle = '#170d3a'; x.strokeText('PINBALL', 0, 0);
        g = x.createLinearGradient(0, -18, 0, 18); g.addColorStop(0, '#fff6c0'); g.addColorStop(.5, '#ffc93c'); g.addColorStop(1, '#ff6f3c');
        x.fillStyle = g; x.fillText('PINBALL', 0, 0);
        x.restore();
        x.strokeStyle = 'rgba(8,4,36,.45)'; x.lineWidth = 12; x.lineCap = 'round';
        x.beginPath(); x.moveTo(150 - TU[0] * 62, 447 - TU[1] * 62); x.lineTo(150 + TU[0] * 62, 447 + TU[1] * 62); x.stroke();
        [...laneIns, ...multIns, ...tgtIns, ...senIns, jackIns, saveIns].forEach(i => insDim(x, i));
        x.fillStyle = 'rgba(255,255,255,.75)'; x.font = font(900, 9); x.textAlign = 'center'; x.textBaseline = 'middle';
        multIns.forEach((i, k) => x.fillText((k + 2) + 'X', i.x, i.y + 1));
        x.font = font(900, 8); x.fillText('JACKPOT', 345, 557); x.fillText('SHOOT AGAIN', 247, 727);
        x.save(); x.translate(345, 506); x.fillStyle = 'rgba(255,210,63,.22)'; x.beginPath(); x.moveTo(0, -16); x.lineTo(13, 6); x.lineTo(-13, 6); x.closePath(); x.fill(); x.restore();
        x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = HW * 2 + 8; x.lineJoin = 'round'; x.lineCap = 'butt';
        x.save(); x.translate(9, 12); strokePts(x, rampPts); x.restore();
        x.restore();
        x.save(); x.translate(3, 4); x.strokeStyle = 'rgba(0,0,0,.38)'; x.lineCap = x.lineJoin = 'round';
        x.lineWidth = 8; [...rails, ...chromes].forEach(p => strokePts(x, p.pts));
        rubbers.forEach(p => { x.lineWidth = p.r * 2 + 2; strokePts(x, p.pts); });
        x.fillStyle = 'rgba(0,0,0,.38)'; slings.forEach(s => { x.beginPath(); s.p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill(); x.lineWidth = 9; x.stroke(); });
        x.restore();
        metal(x, rails, 6); metal(x, chromes, 5);
        x.lineCap = x.lineJoin = 'round';
        for (const p of rubbers) {
          x.lineWidth = p.r * 2; x.strokeStyle = '#17131f'; strokePts(x, p.pts);
          x.lineWidth = 1.6; x.strokeStyle = 'rgba(255,255,255,.32)'; x.save(); x.translate(-1, -1.4); strokePts(x, p.pts); x.restore();
          if (p.r === 5) for (const q of p.pts) { x.fillStyle = '#d7dbe6'; x.beginPath(); x.arc(q[0], q[1], 2.2, 0, TAU); x.fill(); }
        }
        for (const s of slings) {
          const [a, b, c] = s.p, cx = (a[0] + b[0] + c[0]) / 3, cy = (a[1] + b[1] + c[1]) / 3;
          g = x.createLinearGradient(a[0], a[1], c[0], c[1]); g.addColorStop(0, '#ff5d8f'); g.addColorStop(1, '#ffb347');
          x.fillStyle = g; x.beginPath(); s.p.forEach((q, i) => { const qx = lerp(q[0], cx, .12), qy = lerp(q[1], cy, .12); i ? x.lineTo(qx, qy) : x.moveTo(qx, qy); }); x.closePath(); x.fill();
          x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; x.stroke();
          x.lineWidth = 8; x.strokeStyle = '#f4f4f8'; x.beginPath(); s.p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.stroke();
          x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.18)'; x.stroke();
          for (const q of s.p) { x.fillStyle = '#9aa0b0'; x.beginPath(); x.arc(q[0], q[1], 2.4, 0, TAU); x.fill(); }
        }
        x.lineWidth = 3; x.strokeStyle = '#e9ecf3'; x.beginPath(); x.moveTo(504, 300); x.lineTo(LANE, 330); x.stroke();
      });
      const fg = layer(W, H, dpr, x => {
        x.lineJoin = 'round'; x.lineCap = 'butt';
        x.strokeStyle = 'rgba(165,228,255,.2)'; x.lineWidth = HW * 2 + 6; strokePts(x, rampPts);
        x.strokeStyle = 'rgba(255,255,255,.09)'; x.lineWidth = 7; x.save(); x.translate(-5, -2); strokePts(x, rampPts); x.restore();
        const off = d => rampPts.map((p, i) => {
          const a = rampPts[Math.max(0, i - 1)], b = rampPts[Math.min(rampPts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
          return [p[0] - dy / l * d, p[1] + dx / l * d];
        });
        const sides = [off(-HW - 2), off(HW + 2)];
        x.lineCap = 'round';
        x.save(); x.translate(3, 4); x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 5; sides.forEach(p => strokePts(x, p)); x.restore();
        metal(x, sides, 3);
        let g = x.createLinearGradient(0, 470, 0, 480); g.addColorStop(0, '#e6e9f2'); g.addColorStop(1, '#7c8295');
        x.fillStyle = g; x.beginPath(); x.roundRect(325, 470, 40, 9, 3); x.fill();
        x.save(); x.translate(431, 420); x.rotate(Math.PI / 2); x.font = font(900, 11); x.textAlign = 'center'; x.textBaseline = 'middle';
        x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText('R A M P', 0, 0); x.restore();
        g = x.createLinearGradient(0, 778, 0, 820); g.addColorStop(0, '#3d355e'); g.addColorStop(1, '#141024');
        x.fillStyle = g; x.beginPath(); x.moveTo(20, 820); x.lineTo(20, 788); x.quadraticCurveTo(20, 779, 30, 779); x.lineTo(464, 779); x.quadraticCurveTo(LANE, 779, LANE, 788); x.lineTo(LANE, 820); x.fill();
        x.strokeStyle = '#d2d6e2'; x.lineWidth = 2; x.beginPath(); x.moveTo(22, 780); x.lineTo(472, 780); x.stroke();
        x.fillStyle = '#07040e'; x.beginPath(); x.roundRect(170, 786, 154, 29, 7); x.fill();
        x.fillStyle = 'rgba(255,140,40,.09)';
        for (let yy = 789; yy < 813; yy += 3) for (let xx = 173; xx < 322; xx += 3) x.fillRect(xx, yy, 1.4, 1.4);
        for (const cx of [32, 334]) {
          g = x.createLinearGradient(0, 786, 0, 815); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#e8dcc8');
          x.fillStyle = g; x.beginPath(); x.roundRect(cx, 786, 128, 29, 5); x.fill();
        }
      });

      const b = { x: PLX, y: PL0 - R, vx: 0, vy: 0, layer: 0, live: false, idle: 0 };
      let state = 'idle', score = 0, ballNo = 1, mult = 1, ramps = 0, saveT = 0, saveUsed = false, launched = false;
      let gen = 0, acc = 0, pull = 0, pulling = false, plSnap = 0, msg = null, shake = 0, time = 0, tilt = false, nudges = [];
      const plY = () => PL0 + pull * 40;
      const say = (a, sub, life = 1.6, c, c2) => { msg = { a, b: sub, t: 0, life, c, c2 }; };
      const add = pts => { score += pts * mult; api.score(score); };
      const bumpMult = () => { if (mult < 6) { mult++; say(mult + 'X', 'Multiplier', 1.6, '#7dff6a', '#1fbf6a'); } };

      const resetBall = () => { b.x = PLX; b.y = PL0 - R; b.vx = b.vy = 0; b.layer = 0; b.live = true; b.idle = 0; launched = false; };
      const newBall = () => { resetBall(); tilt = false; nudges = []; mult = 1; saveUsed = false; saveT = 0; targets.forEach(t => { t.up = true; }); };

      const kick = s => {
        const sl = s.sl;
        if (HIT.t < .12 || HIT.t > .88 || HIT.vn > -30) return;
        const vn = b.vx * HIT.nx + b.vy * HIT.ny, tg = 880;
        if (vn < tg) { b.vx += (tg - vn) * HIT.nx; b.vy += (tg - vn) * HIT.ny; }
        if (sl.cool <= 0) { sl.cool = .1; sl.flash = 1; add(50); api.sfx('hit'); fx.burst(b.x - HIT.nx * R, b.y - HIT.ny * R, 10, '#fff2b0', 260, .35); }
      };
      const dropTarget = t => {
        if (HIT.vn > -60) return;
        t.up = false; t.flash = 1; add(750); api.sfx('tick');
        fx.burst(t.cx, t.cy, 12, '#7fe3ff', 220, .4);
        if (targets.every(q => !q.up)) {
          add(5000); bumpMult();
          const g0 = gen;
          api.timeout(() => { if (g0 === gen) targets.forEach(q => { q.up = true; }); }, 1600);
        }
      };
      const bumper = bm => {
        const dx = b.x - bm.x, dy = b.y - bm.y, rr = bm.r + R, d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr) return;
        const d = Math.sqrt(d2) || 1, nx = dx / d, ny = dy / d;
        b.x = bm.x + nx * rr; b.y = bm.y + ny * rr;
        const vn = b.vx * nx + b.vy * ny, tg = 760 + Math.max(0, -vn) * .3;
        if (vn < tg) { b.vx += (tg - vn) * nx; b.vy += (tg - vn) * ny; }
        if (bm.cool <= 0) { bm.cool = .08; bm.flash = 1; add(100); api.sfx('pop'); fx.burst(bm.x + nx * bm.r, bm.y + ny * bm.r, 9, bm.c[1], 240, .35); }
      };
      const flipHit = f => {
        const c = Math.cos(f.a), s = Math.sin(f.a), ex = c * f.len, ey = s * f.len;
        let t = ((b.x - f.px) * ex + (b.y - f.py) * ey) / (f.len * f.len);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const qx = f.px + ex * t, qy = f.py + ey * t, rad = f.r1 + (f.r2 - f.r1) * t, rr = R + rad;
        let nx = b.x - qx, ny = b.y - qy;
        const d2 = nx * nx + ny * ny;
        if (d2 >= rr * rr) return;
        const d = Math.sqrt(d2);
        if (d > 1e-6) { nx /= d; ny /= d; } else { nx = -s; ny = c; }
        b.x = qx + nx * rr; b.y = qy + ny * rr;
        const cx = qx + nx * rad - f.px, cy = qy + ny * rad - f.py, svx = -f.w * cy, svy = f.w * cx;
        const rvn = (b.vx - svx) * nx + (b.vy - svy) * ny;
        if (rvn < 0) {
          const k = (1 + (rvn > -60 ? 0 : .3)) * rvn;
          b.vx -= k * nx; b.vy -= k * ny;
        }
      };
      const rampStep = () => {
        let bd = 1e18, bi = 0, bt = 0, braw = 0;
        for (let i = 0; i < rseg.length; i++) {
          const s = rseg[i];
          const raw = ((b.x - s.ax) * s.dx + (b.y - s.ay) * s.dy) / s.l2, t = raw < 0 ? 0 : raw > 1 ? 1 : raw;
          const qx = s.ax + s.dx * t - b.x, qy = s.ay + s.dy * t - b.y, d2 = qx * qx + qy * qy;
          if (d2 < bd) { bd = d2; bi = i; bt = t; braw = raw; }
        }
        const s = rseg[bi];
        if (bi === rseg.length - 1 && braw > 1) { b.layer = 0; rampDone(); return; }
        if (bi === 0 && braw < 0 && b.vx * s.ux + b.vy * s.uy < 0) { b.layer = 0; return; }
        const px = s.ax + s.dx * bt, py = s.ay + s.dy * bt, d = Math.sqrt(bd), lim = HW - R;
        if (d > lim) {
          const nx = (b.x - px) / d, ny = (b.y - py) / d;
          b.x = px + nx * lim; b.y = py + ny * lim;
          const vn = b.vx * nx + b.vy * ny;
          if (vn > 0) { b.vx -= 1.3 * vn * nx; b.vy -= 1.3 * vn * ny; }
        }
      };
      const rampDone = () => {
        ramps++;
        if (ramps % 3 === 0) { add(25000); say('JACKPOT', num(25000 * mult), 2.2, '#ffe45c', '#ff5d2a'); api.sfx('win'); shake = .35; fx.burst(419, 560, 40, '#ffd23f', 420, .8); }
        else { add(3000); say('RAMP', (3 - ramps % 3) + ' more for jackpot', 1.4, '#7fe3ff', '#2e8bff'); api.sfx('good'); fx.burst(419, 560, 14, '#7fe3ff', 260, .5); }
      };
      const laneHit = ln => {
        if (ln.lit) { add(100); return; }
        ln.lit = true; add(500); api.sfx('tick');
        if (lanes.every(l => l.lit)) {
          add(2000); bumpMult();
          const g0 = gen;
          api.timeout(() => { if (g0 === gen) lanes.forEach(l => { l.lit = false; }); }, 900);
        }
      };
      const drain = () => {
        b.live = false;
        if (saveT > 0) {
          saveT = 0; saveUsed = true; say('BALL SAVED', 'Shoot again', 1.6, '#ff8fa8', '#ff2d6b'); api.sfx('good');
          const g0 = gen;
          api.timeout(() => { if (g0 === gen) resetBall(); }, 700);
          return;
        }
        api.sfx('bad');
        const g0 = gen;
        if (ballNo >= 3) { say('GAME OVER', null, 2); api.timeout(() => { if (g0 === gen) over(); }, 1100); }
        else { say('BALL ' + (ballNo + 1), 'N nudges the table', 1.4); api.timeout(() => { if (g0 === gen) { ballNo++; newBall(); } }, 1300); }
      };
      const near = (o, r) => { const dx = b.x - o.x, dy = b.y - o.y; return dx * dx + dy * dy < r * r; };
      const step = h => {
        for (const f of flips) {
          const on = !tilt && (f.keys.size > 0 || f.ptr > 0), tg = on ? f.up : f.rest, d = tg - f.a, sp = (on ? 32 : 22) * h;
          if (Math.abs(d) <= sp) { f.w = d / h; f.a = tg; } else { const sg = d > 0 ? 1 : -1; f.w = sg * sp / h; f.a += sg * sp; }
        }
        if (!b.live) return;
        b.vy += (b.layer ? G * 1.3 : G) * h;
        const dmp = 1 - .05 * h; b.vx *= dmp; b.vy *= dmp;
        const sp2 = b.vx * b.vx + b.vy * b.vy;
        if (sp2 > VMAX * VMAX) { const k = VMAX / Math.sqrt(sp2); b.vx *= k; b.vy *= k; }
        b.x += b.vx * h; b.y += b.vy * h;
        if (b.layer) { rampStep(); return; }
        for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (hitSeg(b, R, s) && s.k) kick(s); }
        for (const t of targets) if (t.up && hitSeg(b, R, t.s)) dropTarget(t);
        for (const bm of bumpers) bumper(bm);
        for (const f of flips) flipHit(f);
        if (b.x > LANE) {
          const py = plY();
          if (b.y + R > py) { b.y = py - R; if (b.vy > 0) b.vy = b.vy > 150 ? -b.vy * .2 : 0; }
        } else if (!launched) { launched = true; if (!saveUsed) saveT = 10; }
        if (b.vy < -40 && Math.abs(b.x - 345) < 10 && b.y > 448 && b.y < 470) b.layer = 1;
        for (const ln of lanes) { const n = near(ln, 18); if (n && !ln.in) laneHit(ln); ln.in = n; }
        for (const s of sens) {
          const n = near(s, 16);
          if (n && !s.in) { s.flash = 1; add(s.pts); api.sfx(s.out ? 'bad' : 'tick'); if (s.out) say('OUTLANE', null, 1); }
          s.in = n;
        }
        if (b.y > 806) drain();
      };

      const start = () => {
        gen++; state = 'play'; score = 0; ballNo = 1; ramps = 0; msg = null; acc = 0; pull = 0; pulling = false;
        lanes.forEach(l => { l.lit = false; l.in = false; });
        flips.forEach(f => { f.keys.clear(); f.ptr = 0; });
        fx.clear(); newBall(); api.score(0);
        say('BALL 1', matchMedia('(pointer: coarse)').matches ? 'Hold the table to plunge' : 'Hold Space to plunge', 1.8);
      };
      const over = () => {
        state = 'over'; b.live = false;
        const nb = api.submit(score);
        api.overlay({
          kicker: nb ? 'New best!' : 'Game over', title: num(score) + ' pts',
          stats: [['Score', num(score)], ['Ramps', ramps], ['Best', api.best != null ? num(api.best) : '—']],
          button: 'Play again', onAction: start
        });
      };

      const KL = ['KeyZ', 'ArrowLeft', 'ShiftLeft', 'KeyA'], KR = ['KeyM', 'ArrowRight', 'ShiftRight', 'Slash', 'KeyL'], KP = ['Space', 'ArrowDown', 'KeyS'];
      const inLane = () => b.live && b.x > LANE && b.y > 600;
      const flipOn = (i, was) => {
        if (was || state !== 'play') return;
        api.sfx('tick');
        const l = lanes.map(q => q.lit);
        lanes.forEach((q, k) => { q.lit = i ? l[(k + 2) % 3] : l[(k + 1) % 3]; });
      };
      const nudge = () => {
        if (state !== 'play' || !b.live || !launched || b.layer || tilt) return;
        nudges = nudges.filter(t => time - t < 3); nudges.push(time);
        if (nudges.length > 3) { tilt = true; saveT = 0; say('TILT', 'Flippers off', 1.8, '#ff8a7a', '#d6281c'); api.sfx('bad'); return; }
        b.vx += (Math.random() - .5) * 520; b.vy -= 240; shake = .25; api.sfx('tick');
      };
      const release = () => {
        if (!pulling) return;
        pulling = false;
        if (pull > .04 && inLane() && b.y + R >= plY() - 4) { b.vy = -(780 + 1350 * pull); api.sfx('hit'); }
        plSnap = pull; pull = 0;
      };
      api.on(window, 'keydown', e => {
        if (state !== 'play' || e.repeat) return;
        const i = KL.includes(e.code) ? 0 : KR.includes(e.code) ? 1 : -1;
        if (i >= 0) { const f = flips[i], was = f.keys.size > 0 || f.ptr > 0; f.keys.add(e.code); flipOn(i, was); }
        else if (KP.includes(e.code) && inLane()) pulling = true;
        else if (e.code === 'KeyN' || e.code === 'ArrowUp') { e.preventDefault(); nudge(); }
      });
      api.on(window, 'keyup', e => {
        flips.forEach(f => f.keys.delete(e.code));
        if (KP.includes(e.code)) release();
      });
      api.on(window, 'blur', () => { flips.forEach(f => { f.keys.clear(); f.ptr = 0; }); release(); });
      const ptrs = new Map();
      api.on(canvas, 'pointerdown', e => {
        if (state !== 'play') return;
        e.preventDefault();
        const p = toLocal(e);
        if (inLane()) { ptrs.set(e.pointerId, { m: 'P', y0: p.y }); pulling = true; return; }
        const i = p.x < W / 2 ? 0 : 1, f = flips[i], was = f.keys.size > 0 || f.ptr > 0;
        f.ptr++; ptrs.set(e.pointerId, { m: i }); flipOn(i, was);
      });
      api.on(canvas, 'pointermove', e => {
        const q = ptrs.get(e.pointerId);
        if (q && q.m === 'P' && pulling) pull = Math.max(pull, clamp((toLocal(e).y - q.y0) / 110, 0, 1));
      });
      const up = e => {
        const q = ptrs.get(e.pointerId);
        if (!q) return;
        ptrs.delete(e.pointerId);
        if (q.m === 'P') release(); else flips[q.m].ptr = Math.max(0, flips[q.m].ptr - 1);
      };
      api.on(window, 'pointerup', up);
      api.on(window, 'pointercancel', up);
      canvas.addEventListener('contextmenu', e => e.preventDefault());

      const ballG = ctx.createRadialGradient(-3.6, -4.2, .5, 0, 0, R);
      [[0, '#ffffff'], [.22, '#eef1f6'], [.55, '#a3aab7'], [.82, '#5b6271'], [1, '#2a2f3a']].forEach(s => ballG.addColorStop(s[0], s[1]));
      const flipG = ctx.createLinearGradient(0, -11, 0, 11);
      flipG.addColorStop(0, '#ffffff'); flipG.addColorStop(.55, '#e9e6f3'); flipG.addColorStop(1, '#a9a4bd');
      const flipPath = (() => {
        const f = flips[0], ph = Math.asin((f.r1 - f.r2) / f.len), p = new Path2D();
        p.arc(f.len, 0, f.r2, ph - Math.PI / 2, Math.PI / 2 - ph);
        p.arc(0, 0, f.r1, Math.PI / 2 - ph, Math.PI * 1.5 + ph);
        p.closePath();
        return p;
      })();
      const bumpG = bumpers.map(bm => {
        const ring = ctx.createRadialGradient(-6, -8, 2, 0, 0, 27); ring.addColorStop(0, '#ffffff'); ring.addColorStop(.7, '#b9bfcc'); ring.addColorStop(1, '#5d6372');
        const cap = ctx.createRadialGradient(-5, -6, 1, 0, 0, 18); cap.addColorStop(0, '#ffffff'); cap.addColorStop(.6, bm.c[1]); cap.addColorStop(1, bm.c[0]);
        const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 46); glow.addColorStop(0, bm.c[0] + 'cc'); glow.addColorStop(1, bm.c[0] + '00');
        return { ring, cap, glow };
      });
      const tgtG = ctx.createLinearGradient(0, -5, 0, 5);
      tgtG.addColorStop(0, '#fff7a8'); tgtG.addColorStop(.5, '#ffd23f'); tgtG.addColorStop(1, '#e08a00');

      const drawBall = () => {
        const lift = b.layer ? 2.2 : 1;
        ctx.fillStyle = 'rgba(12,4,30,.42)';
        ctx.beginPath(); ctx.ellipse(b.x + 3.5 * lift, b.y + 5 * lift, R * 1.02, R * .92, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(b.x, b.y);
        ctx.fillStyle = ballG; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,150,120,.28)'; ctx.beginPath(); ctx.ellipse(0, R * .5, R * .7, R * .32, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(-3.4, -4.2, 2.3, 0, TAU); ctx.fill();
        ctx.restore();
      };
      const drawFlipper = f => {
        ctx.save(); ctx.translate(f.px + 4, f.py + 6); ctx.rotate(f.a); ctx.fillStyle = 'rgba(12,4,30,.4)'; ctx.fill(flipPath); ctx.restore();
        ctx.save(); ctx.translate(f.px, f.py); ctx.rotate(f.a); if (f.rest > 1) ctx.scale(1, -1);
        ctx.fillStyle = flipG; ctx.fill(flipPath);
        ctx.lineWidth = 3.2; ctx.strokeStyle = '#ff2f5b'; ctx.stroke(flipPath);
        ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(f.len - 6, -3); ctx.stroke();
        ctx.fillStyle = '#c3c8d4'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-1, -1, 1.5, 0, TAU); ctx.fill();
        ctx.restore();
      };
      const drawBumper = (bm, gg) => {
        ctx.save(); ctx.translate(bm.x, bm.y);
        ctx.fillStyle = 'rgba(12,4,30,.42)'; ctx.beginPath(); ctx.arc(5, 7, 27, 0, TAU); ctx.fill();
        if (bm.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = bm.flash; ctx.fillStyle = gg.glow; ctx.fillRect(-46, -46, 92, 92); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
        ctx.fillStyle = gg.ring; ctx.beginPath(); ctx.arc(0, 0, 26, 0, TAU); ctx.fill();
        ctx.fillStyle = bm.c[0]; ctx.beginPath(); ctx.arc(0, 0, 22.5, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(1.5, 2, 18, 0, TAU); ctx.fill();
        const s = 1 - bm.flash * .1;
        ctx.scale(s, s);
        ctx.fillStyle = gg.cap; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.stroke();
        ctx.fillStyle = bm.flash > .2 ? '#ffffff' : bm.c[0]; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3 : 7; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      };
      const drawTargets = () => {
        const a = Math.atan2(TU[1], TU[0]);
        for (const t of targets) {
          ctx.save(); ctx.translate(t.cx, t.cy); ctx.rotate(a);
          if (t.up) {
            ctx.fillStyle = 'rgba(12,4,30,.45)'; ctx.fillRect(-11, 1, 26, 10);
            ctx.fillStyle = tgtG; ctx.beginPath(); ctx.roundRect(-12, -4.5, 24, 9, 2); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-10, -3.5, 20, 1.6);
            ctx.strokeStyle = '#8a4a00'; ctx.lineWidth = 1; ctx.strokeRect(-12, -4.5, 24, 9);
          } else {
            ctx.fillStyle = '#05030c'; ctx.beginPath(); ctx.roundRect(-12, -2.5, 24, 5, 2); ctx.fill();
          }
          ctx.restore();
        }
      };
      const drawPlunger = () => {
        const y = plY() + (plSnap > 0 ? -Math.sin(Math.min(1, plSnap) * 9) * plSnap * 6 : 0);
        ctx.strokeStyle = '#3a3d4c'; ctx.lineWidth = 2;
        ctx.beginPath();
        const top = y + 8, n = 8;
        for (let i = 0; i <= n * 2; i++) { const yy = top + (816 - top) * i / (n * 2); ctx.lineTo(i % 2 ? 498 : 480, yy); }
        ctx.stroke();
        ctx.fillStyle = '#9aa1b2'; ctx.fillRect(486, top, 6, 820 - top);
        const g = ctx.createLinearGradient(478, 0, 500, 0); g.addColorStop(0, '#7d8396'); g.addColorStop(.4, '#ffffff'); g.addColorStop(1, '#6a7083');
        ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(478, y, 22, 9, 3); ctx.fill();
      };

      const draw = t => {
        ctx.save();
        if (shake > 0) ctx.translate((Math.random() - .5) * 6 * shake, (Math.random() - .5) * 6 * shake);
        ctx.drawImage(bg, 0, 0, W, H);
        const blink = (t / 250 | 0) % 2 === 0;
        lanes.forEach((l, i) => insLit(laneIns[i], l.lit));
        multIns.forEach((ins, k) => insLit(ins, mult >= k + 2));
        targets.forEach((tg, i) => insLit(tgtIns[i], !tg.up));
        sens.forEach((s, i) => insLit(senIns[i], s.flash > 0 && blink));
        insLit(jackIns, ramps % 3 === 2 && (t / 160 | 0) % 2 === 0);
        insLit(saveIns, saveT > 0 && (saveT > 3 || blink));
        if ((t / 400 | 0) % 2 === 0) {
          ctx.save(); ctx.translate(345, 506); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,210,63,.65)';
          ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(13, 6); ctx.lineTo(-13, 6); ctx.closePath(); ctx.fill(); ctx.restore();
        }
        drawTargets();
        for (const sl of slings) {
          if (sl.flash <= 0) continue;
          ctx.globalAlpha = sl.flash; ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = 10; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(sl.p[2][0], sl.p[2][1]); ctx.lineTo(sl.p[0][0], sl.p[0][1]); ctx.stroke(); ctx.globalAlpha = 1;
        }
        bumpers.forEach((bm, i) => drawBumper(bm, bumpG[i]));
        drawPlunger();
        flips.forEach(drawFlipper);
        if (b.live && !b.layer) drawBall();
        ctx.drawImage(fg, 0, 0, W, H);
        if (b.live && b.layer) drawBall();
        fx.draw(ctx, true);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.save(); ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 8; ctx.fillStyle = '#ffa040'; ctx.font = font(900, 19);
        ctx.fillText(num(score), 247, 801); ctx.restore();
        ctx.fillStyle = '#3a2a55'; ctx.font = font(900, 13);
        ctx.fillText('BALL ' + Math.min(ballNo, 3) + ' / 3', 96, 801);
        ctx.fillText(mult + 'X  ·  RAMPS ' + ramps, 398, 801);
        if (pulling && pull > 0) {
          ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.roundRect(476, 590, 26, 120, 8); ctx.fill();
          const g = ctx.createLinearGradient(0, 706, 0, 594); g.addColorStop(0, '#2ee59d'); g.addColorStop(.6, '#ffd23f'); g.addColorStop(1, '#ff4d6d');
          ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(480, 706 - 112 * pull, 18, 112 * pull, 6); ctx.fill();
        }
        banner(ctx, msg, 247, 520, 40);
        ctx.restore();
      };

      api.loop((dt, t) => {
        time += dt;
        if (state === 'play') {
          if (pulling) pull = Math.min(1, pull + dt * 1.1);
          acc = Math.min(acc + dt, .05);
          while (acc >= HS) { step(HS); acc -= HS; }
          if (saveT > 0) saveT = Math.max(0, saveT - dt);
          if (b.live && !b.layer && b.x < LANE) {
            if (b.vx * b.vx + b.vy * b.vy < 225) b.idle += dt; else b.idle = 0;
            if (b.idle > 2.5 && b.y < 680) { b.idle = 0; b.vy = -520; b.vx = (Math.random() - .5) * 500; say('NUDGE', null, .8); }
          }
        }
        for (const bm of bumpers) { bm.flash = Math.max(0, bm.flash - dt * 5); bm.cool -= dt; }
        for (const sl of slings) { sl.flash = Math.max(0, sl.flash - dt * 6); sl.cool -= dt; }
        for (const s of sens) s.flash = Math.max(0, s.flash - dt * .9);
        plSnap = Math.max(0, plSnap - dt * 3);
        shake = Math.max(0, shake - dt);
        if (msg) { msg.t += dt; if (msg.t > msg.life) msg = null; }
        fx.update(dt);
        draw(t);
      });

      b.live = true;
      api.overlay({
        kicker: 'Arcade', title: 'Pinball',
        text: 'Hold <kbd>Space</kbd> (or press and hold the table) to pull the plunger, then release. Flip with <kbd>Z</kbd> / <kbd>M</kbd> or the arrow keys; on touch, tap the left or right half. Light the three top lanes or drop all four targets to raise the multiplier, and hit the ramp three times for the Jackpot. 3 balls, 10 s ball save.',
        button: 'Play', onAction: start
      });
    }
  });
})();

