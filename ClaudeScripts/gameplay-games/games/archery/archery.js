
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const font = (w, px, it) => `${it ? 'italic ' : ''}${w} ${px}px Nunito, system-ui, sans-serif`;
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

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

  const RING = ['#f4f5f7', '#f4f5f7', '#2b2a33', '#2b2a33', '#2f9bff', '#2f9bff', '#ef3b3b', '#ef3b3b', '#ffd23f', '#ffd23f'];

  Ameplay.register({
    id: 'archery',
    title: 'Archery',
    category: 'Sports',
    blurb: 'Draw, read the wind and loose ten arrows at the target.',
    help: 'Drag back anywhere and release to shoot · or aim with <kbd>↑</kbd> <kbd>↓</kbd>, hold <kbd>Space</kbd> to draw and release to loose',
    better: 'high',
    format: v => v + ' pts',
    width: 940,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="40" cy="26" r="18"/><circle cx="40" cy="26" r="10"/><circle cx="40" cy="26" r="3" fill="currentColor"/><path d="M8 58l31-31"/><path d="M8 58l2-9M8 58l9-2" opacity=".3"/></svg>',
    css: `.gm-archery{gap:12px}
@media (max-width:640px){.gm-archery .g-hud{gap:4px 16px}.gm-archery .g-stat{min-width:0}}`,
    mount(root, api) {
      const W = 900, H = 500, GY = 432, SX = 132, SY = 336, G = 520, TR = 56, AL = 64, SHOTS = 10;
      root.innerHTML = `<div class="g-hud">${['Arrow', 'Score', 'Last', 'Wind', 'Best'].map(k => `<div class="g-stat"><span class="k">${k}</span><span class="v">–</span></div>`).join('')}</div>`;
      const hv = [...root.querySelectorAll('.g-stat .v')];
      const { canvas, ctx, toLocal } = api.canvas(W, H);
      const dpr = canvas.width / W, fx = sparks(), keys = api.keys;

      let state = 'idle', n = 0, total = 0, bulls = 0, last = null, scores = [], time = 0, wait = 0, gen = 0;
      const tg = { x: 560, y: GY - 104, by: GY - 104, amp: 0, w: 0, ph: 0, x0: 560, x1: 560, mt: 1, arrows: [] };
      let wind = 0, windVis = 0, dist = 0;
      const aim = { ang: -.08, pow: 0, drag: false, ax: 0, ay: 0, kb: false };
      const fl = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
      const REC = new Float32Array(4 * 1600);
      let recN = 0, ground = [], pops = [], rp = null, msg = null;
      const cam = { x: W / 2, y: H / 2, z: 1 };

      const hud = () => {
        const v = [Math.min(n + 1, SHOTS) + ' / ' + SHOTS, total, last == null ? '–' : last ? last : 'Miss', (wind < 0 ? '← ' : '→ ') + (Math.abs(wind) / 25).toFixed(1), api.best != null ? api.best : '–'];
        hv.forEach((el, i) => { if (el.textContent !== String(v[i])) el.textContent = v[i]; });
      };
      const setup = first => {
        const k = n;
        const x = 470 + k * 36 + Math.random() * 26;
        tg.x0 = first ? x : tg.x; tg.x1 = x; tg.mt = first ? 1 : 0;
        if (first) tg.x = x;
        tg.by = GY - 96 - Math.random() * 30;
        tg.amp = k >= 6 ? 34 + (k - 6) * 14 : 0; tg.w = 1.5 + Math.max(0, k - 6) * .45; tg.ph = Math.random() * TAU;
        const mx = 40 + k * 18;
        wind = (Math.random() < .5 ? -1 : 1) * mx * (.25 + Math.random() * .75);
        dist = Math.round((x - SX) / 10);
        ground = []; aim.pow = 0; aim.drag = false; aim.kb = false;
        state = first ? 'aim' : 'move';
        hud();
      };
      const begin = () => {
        gen++; n = 0; total = 0; bulls = 0; last = null; scores = []; tg.arrows = []; pops = []; rp = null; msg = null;
        cam.x = W / 2; cam.y = H / 2; cam.z = 1; fx.clear();
        api.score(0); setup(true);
      };
      const shoot = () => {
        if (state !== 'aim') return;
        const p = aim.pow;
        aim.drag = false; aim.kb = false;
        if (p < .06) { aim.pow = 0; return; }
        const c = Math.cos(aim.ang), s = Math.sin(aim.ang), v = 560 + 760 * p, tip = 34 - 12 * p - 44 * p + AL;
        fl.x = SX + c * tip; fl.y = SY + s * tip; fl.vx = c * v; fl.vy = s * v; fl.t = 0;
        recN = 0; aim.pow = 0; state = 'fly'; api.sfx('tap');
      };
      const rec = () => {
        if (recN >= 1600) return;
        const o = recN * 4; REC[o] = fl.t; REC[o + 1] = fl.x; REC[o + 2] = fl.y; REC[o + 3] = Math.atan2(fl.vy, fl.vx); recN++;
      };
      const ringOf = dy => { const a = Math.abs(dy); return a > TR ? 0 : Math.min(10, 10 - Math.floor(a / (TR / 10))); };
      const score = (pts, x, y) => {
        scores.push(pts); total += pts; last = pts; api.score(total);
        pops.push({ x, y, t: 0, a: pts ? '+' + pts : 'MISS', c: pts ? RING[pts - 1] : '#ffffff' });
        if (pts >= 9) api.sfx('good'); else if (pts) api.sfx('tick'); else api.sfx('bad');
        hud();
      };
      const hitTarget = (yc, ang) => {
        const dy = yc - tg.y, pts = ringOf(dy);
        const ar = { dy, ang, t0: time, hidden: pts === 10 };
        tg.arrows.push(ar);
        fx.burst(tg.x - 4, yc, 12, '#e8c46a', 200, .5, 300, 2);
        score(pts, tg.x - 30, yc - 30);
        if (pts === 10) {
          bulls++;
          rp = { t: 0, ar, end: fl.t, from: Math.max(0, fl.t - .5) };
          state = 'replay';
          msg = { a: 'BULLSEYE!', b: 'replay', t: 0, life: 99, c: '#ffe45c', c2: '#ff8a2a' };
        } else { state = 'wait'; wait = 1.2; }
      };
      const miss = inGround => {
        if (inGround) { ground.push({ x: fl.x, y: GY + 3, ang: Math.atan2(fl.vy, fl.vx) }); fx.burst(fl.x, GY, 10, '#a77b4f', 160, .5, 400, 2); }
        score(0, clamp(fl.x, 60, W - 60), inGround ? GY - 40 : fl.x > W - 170 ? 190 : 80);
        state = 'wait'; wait = 1.1;
      };
      const next = () => {
        n++;
        if (n >= SHOTS) { finish(); return; }
        setup(false);
      };
      const finish = () => {
        state = 'over'; hud();
        const nb = api.submit(total);
        hud();
        api.overlay({
          kicker: nb ? 'New best!' : 'Round complete', title: total + ' pts',
          stats: [['Score', total], ['Bullseyes', bulls], ['Average', (total / SHOTS).toFixed(1)], ['Best', api.best ?? '—']],
          button: 'Play again', onAction: begin
        });
      };
      const flyStep = dt => {
        const k = Math.ceil(dt * 360), h = dt / k;
        for (let i = 0; i < k; i++) {
          const px = fl.x, py = fl.y;
          fl.vx += wind * h; fl.vy += G * h;
          fl.x += fl.vx * h; fl.y += fl.vy * h; fl.t += h;
          const fx0 = tg.x - 8;
          if (px < fx0 && fl.x >= fx0) {
            const f = (fx0 - px) / (fl.x - px), yc = py + (fl.y - py) * f;
            if (Math.abs(yc - tg.y) <= TR) { fl.x = fx0; fl.y = yc; rec(); hitTarget(yc, Math.atan2(fl.vy, fl.vx)); return; }
          }
          if (fl.y >= GY + 2) { fl.y = GY + 2; rec(); miss(true); return; }
          if (fl.x > W + 120 || fl.x < -200 || fl.t > 7) { miss(false); return; }
        }
        rec();
      };
      const sample = t => {
        let i = 0;
        while (i < recN - 1 && REC[(i + 1) * 4] < t) i++;
        const o = i * 4, o2 = Math.min(recN - 1, i + 1) * 4, t0 = REC[o], t1 = REC[o2], f = t1 > t0 ? clamp((t - t0) / (t1 - t0), 0, 1) : 0;
        return [lerp(REC[o + 1], REC[o2 + 1], f), lerp(REC[o + 2], REC[o2 + 2], f), lerp(REC[o + 3], REC[o2 + 3], f)];
      };

      const setAim = p => {
        let dx = aim.ax - p.x, dy = aim.ay - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 8) {
          if (dx < 4) dx = 4;
          aim.ang = clamp(Math.atan2(dy, dx), -1.3, .35);
        }
        aim.pow = clamp((d - 8) / 170, 0, 1);
      };
      api.on(canvas, 'pointerdown', e => {
        e.preventDefault();
        if (state === 'replay') { rp.t = 99; return; }
        if (state !== 'aim' || aim.kb) return;
        const p = toLocal(e);
        aim.drag = true; aim.ax = p.x; aim.ay = p.y; aim.pow = 0;
      });
      api.on(canvas, 'pointermove', e => { if (aim.drag && state === 'aim') setAim(toLocal(e)); });
      api.on(window, 'pointerup', () => { if (aim.drag) shoot(); });
      api.on(window, 'pointercancel', () => { aim.drag = false; aim.pow = 0; });
      api.on(window, 'keydown', e => {
        if (e.code === 'Space' && !e.repeat && state === 'aim' && !aim.drag) { aim.kb = true; aim.pow = 0; }
      });
      api.on(window, 'keyup', e => { if (e.code === 'Space' && aim.kb) shoot(); });

      const bg = layer(W, H, dpr, x => {
        let g = x.createLinearGradient(0, 0, 0, GY);
        g.addColorStop(0, '#3fa7ff'); g.addColorStop(.55, '#9fd8ff'); g.addColorStop(1, '#fff1cf');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        g = x.createRadialGradient(720, 90, 10, 720, 90, 200);
        g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.12, 'rgba(255,240,180,.95)'); g.addColorStop(.3, 'rgba(255,220,140,.35)'); g.addColorStop(1, 'rgba(255,220,140,0)');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        const ridge = (base, amp, f, ph, c0, c1) => {
          const gg = x.createLinearGradient(0, base - amp, 0, GY); gg.addColorStop(0, c0); gg.addColorStop(1, c1);
          x.fillStyle = gg; x.beginPath(); x.moveTo(0, GY);
          for (let xx = 0; xx <= W; xx += 10) x.lineTo(xx, base - amp * (.55 * Math.sin(xx * f + ph) + .3 * Math.sin(xx * f * 2.7 + ph * 2) + .15 * Math.sin(xx * f * 6.1)));
          x.lineTo(W, GY); x.closePath(); x.fill();
        };
        ridge(300, 70, .006, 1, '#a6a9e8', '#cfd6f5');
        ridge(340, 45, .009, 3, '#7fb3a8', '#b7dccb');
        ridge(378, 28, .013, 5, '#5fae5a', '#8fcf72');
        const rnd = seeded(11);
        for (let i = 0; i < 46; i++) {
          const tx = rnd() * W, th = 22 + rnd() * 26, ty = 392 + rnd() * 10;
          x.fillStyle = `rgb(${40 + rnd() * 20 | 0},${105 + rnd() * 30 | 0},${55 + rnd() * 20 | 0})`;
          x.beginPath(); x.moveTo(tx, ty - th); x.lineTo(tx + th * .32, ty); x.lineTo(tx - th * .32, ty); x.closePath(); x.fill();
        }
        g = x.createLinearGradient(0, 396, 0, H);
        g.addColorStop(0, '#8fd85c'); g.addColorStop(.4, '#66bf45'); g.addColorStop(1, '#3d8f33');
        x.fillStyle = g; x.beginPath(); x.moveTo(0, 404); x.quadraticCurveTo(W / 2, 392, W, 404); x.lineTo(W, H); x.lineTo(0, H); x.fill();
        for (let i = 0; i < 9; i++) {
          x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,60,0,.05)';
          x.beginPath(); x.moveTo(i * 110 - 40, H); x.lineTo(i * 110 + 70, H); x.lineTo(i * 100 + 120, 404); x.lineTo(i * 100 + 20, 404); x.fill();
        }
        for (let i = 0; i < 260; i++) {
          const gx = rnd() * W, gy = 410 + rnd() * 90;
          x.strokeStyle = `rgba(${rnd() < .5 ? '40,110,30' : '170,230,120'},.5)`; x.lineWidth = 1;
          x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + (rnd() - .5) * 4, gy - 3 - rnd() * 5); x.stroke();
        }
        x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(SX + 30, GY - 1, 3, 30);
        x.font = font(800, 11); x.textAlign = 'center'; x.textBaseline = 'middle';
        for (let m = 20; m <= 70; m += 10) {
          const mx = SX + m * 10;
          x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(mx - 1, GY + 8, 4, 16);
          x.fillStyle = '#ffffff'; x.fillRect(mx - 2, GY + 6, 4, 16);
          x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(m + 'm', mx, GY + 32);
        }
      });
      const clouds = [[120, 70, 1, .6], [420, 50, 1.3, .9], [640, 130, .8, .5], [880, 95, 1.1, .75]].map(([x, y, s, d]) => ({ x, y, s, d }));
      const motes = Array.from({ length: 16 }, () => ({ x: Math.random() * W, y: 120 + Math.random() * 300, p: Math.random() * TAU }));
      const cloudG = ctx.createRadialGradient(0, -6, 2, 0, 0, 34);
      cloudG.addColorStop(0, 'rgba(255,255,255,.98)'); cloudG.addColorStop(.7, 'rgba(255,255,255,.85)'); cloudG.addColorStop(1, 'rgba(255,255,255,0)');
      const drawCloud = c => {
        ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.s, c.s * .8); ctx.fillStyle = cloudG;
        for (const [ox, oy, r] of [[-34, 6, .8], [-10, -6, 1.05], [18, -2, .95], [42, 8, .7], [5, 10, .9]]) { ctx.save(); ctx.translate(ox, oy); ctx.scale(r, r); ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fill(); ctx.restore(); }
        ctx.restore();
      };
      const drawSock = t => {
        const px = 56, top = GY - 132;
        ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(px + 4, GY + 2, 12, 3, 0, 0, TAU); ctx.fill();
        const pg = ctx.createLinearGradient(px - 3, 0, px + 3, 0); pg.addColorStop(0, '#8a8f9c'); pg.addColorStop(.5, '#f2f4f8'); pg.addColorStop(1, '#6f7482');
        ctx.fillStyle = pg; ctx.fillRect(px - 2.5, top, 5, GY - top);
        const s = clamp(Math.abs(windVis) / 200, 0, 1), dir = windVis < 0 ? -1 : 1, droop = (1 - s) * 1.2;
        ctx.save(); ctx.translate(px, top + 4);
        const L0 = 50;
        for (let i = 0; i < 4; i++) {
          const a0 = i / 4, a1 = (i + 1) / 4, wob = Math.sin(t * .012 + i) * 2 * (0.3 + s);
          const p = u => [dir * Math.cos(droop * u) * L0 * u, Math.sin(droop * u) * L0 * u + wob * u];
          const [x0, y0] = p(a0), [x1, y1] = p(a1), r0 = 9 - a0 * 4, r1 = 9 - a1 * 4;
          ctx.fillStyle = i % 2 ? '#ffffff' : '#ff4d3d';
          ctx.beginPath(); ctx.moveTo(x0, y0 - r0); ctx.lineTo(x1, y1 - r1); ctx.lineTo(x1, y1 + r1); ctx.lineTo(x0, y0 + r0); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
      };
      const drawArrow = (tx, ty, a, len, inside) => {
        const c = Math.cos(a), s = Math.sin(a), bx = tx - c * len, by = ty - s * len;
        const ex = inside ? tx - c * inside : tx, ey = inside ? ty - s * inside : ty;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,230,190,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx, by - .6); ctx.lineTo(ex, ey - .6); ctx.stroke();
        if (!inside) {
          ctx.fillStyle = '#b8bfcc'; ctx.beginPath(); ctx.moveTo(tx + c * 6, ty + s * 6); ctx.lineTo(tx - s * 3.2, ty + c * 3.2); ctx.lineTo(tx + s * 3.2, ty - c * 3.2); ctx.closePath(); ctx.fill();
        }
        for (const [sg, col] of [[1, '#ff4d6d'], [-1, '#ffd23f']]) {
          ctx.fillStyle = col; ctx.beginPath();
          ctx.moveTo(bx + c * 2, by + s * 2); ctx.lineTo(bx + c * 16, by + s * 16); ctx.lineTo(bx + c * 4 - s * 7 * sg, by + s * 4 + c * 7 * sg); ctx.lineTo(bx - c * 2 - s * 6 * sg, by - s * 2 + c * 6 * sg); ctx.closePath(); ctx.fill();
        }
      };
      const bossG = ctx.createLinearGradient(0, -TR, 0, TR);
      bossG.addColorStop(0, '#f3d38a'); bossG.addColorStop(.5, '#d9a94e'); bossG.addColorStop(1, '#a8772c');
      const drawTarget = () => {
        const x = tg.x, y = tg.y;
        ctx.fillStyle = 'rgba(20,60,10,.25)'; ctx.beginPath(); ctx.ellipse(x + 10, GY + 3, 46, 7, 0, 0, TAU); ctx.fill();
        ctx.lineCap = 'round';
        if (tg.amp) {
          ctx.strokeStyle = '#6d7480'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 26, GY); ctx.lineTo(x + 26, tg.by - tg.amp - TR - 14); ctx.stroke();
          ctx.strokeStyle = '#c3c9d4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 25, GY); ctx.lineTo(x + 25, tg.by - tg.amp - TR - 14); ctx.stroke();
          ctx.fillStyle = '#4b505c'; ctx.fillRect(x + 14, y - 10, 22, 20);
        } else {
          ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(x + 8, y + 10); ctx.lineTo(x - 22, GY); ctx.moveTo(x + 12, y + 10); ctx.lineTo(x + 40, GY); ctx.moveTo(x + 14, y); ctx.lineTo(x + 30, GY); ctx.stroke();
          ctx.strokeStyle = '#a8703c'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x + 8, y + 10); ctx.lineTo(x - 22, GY); ctx.moveTo(x + 12, y + 10); ctx.lineTo(x + 40, GY); ctx.stroke();
        }
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = bossG; ctx.beginPath(); ctx.ellipse(10, 0, 14, TR + 5, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#c99640'; ctx.fillRect(0, -TR - 5, 10, TR * 2 + 10);
        ctx.fillStyle = '#f0d9a0'; ctx.beginPath(); ctx.ellipse(0, 0, 15.5, TR + 5, 0, 0, TAU); ctx.fill();
        for (let i = 0; i < 10; i++) {
          const r = TR * (10 - i) / 10;
          ctx.fillStyle = RING[i]; ctx.beginPath(); ctx.ellipse(0, 0, r * .26, r, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = i === 2 || i === 3 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.28)'; ctx.lineWidth = .8; ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.ellipse(0, 0, TR * .013, TR * .05, 0, 0, TAU); ctx.stroke();
        const hl = ctx.createLinearGradient(-15, 0, 15, 0); hl.addColorStop(0, 'rgba(255,255,255,.35)'); hl.addColorStop(.5, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(0,0,0,.12)');
        ctx.fillStyle = hl; ctx.beginPath(); ctx.ellipse(0, 0, TR * .26, TR, 0, 0, TAU); ctx.fill();
        ctx.restore();
        for (const ar of tg.arrows) {
          if (ar.hidden) continue;
          const age = time - ar.t0, wob = .16 * Math.exp(-5 * age) * Math.sin(age * 42);
          drawArrow(x + 6, y + ar.dy, ar.ang + wob, AL, 14);
        }
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(x - 22, GY + 40, 52, 20, 10); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = font(900, 12); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(Math.round((x - SX) / 10) + ' m', x + 4, GY + 50.5);
      };
      const drawArcher = () => {
        const p = state === 'aim' ? aim.pow : 0, a = aim.ang, X = SX, Y = SY;
        ctx.fillStyle = 'rgba(20,60,10,.28)'; ctx.beginPath(); ctx.ellipse(X - 2, GY + 2, 34, 6, 0, 0, TAU); ctx.fill();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = '#2f2a4a'; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(X - 6, Y + 40); ctx.lineTo(X - 20, GY - 4); ctx.moveTo(X - 2, Y + 40); ctx.lineTo(X + 16, GY - 4); ctx.stroke();
        ctx.fillStyle = '#5a3a22';
        ctx.beginPath(); ctx.roundRect(X - 30, GY - 9, 20, 10, 4); ctx.fill(); ctx.beginPath(); ctx.roundRect(X + 10, GY - 9, 20, 10, 4); ctx.fill();
        ctx.save(); ctx.translate(X - 18, Y + 6); ctx.rotate(-.35);
        ctx.fillStyle = '#7a4a24'; ctx.beginPath(); ctx.roundRect(-7, -6, 14, 46, 5); ctx.fill();
        for (let i = 0; i < Math.max(0, SHOTS - n - (state === 'aim' || state === 'idle' ? 1 : 0)) && i < 9; i++) {
          ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff4d6d'; ctx.fillRect(-6 + (i % 5) * 2.6, -14 - (i % 3) * 2, 2.4, 10);
        }
        ctx.restore();
        const tg0 = ctx.createLinearGradient(X - 16, 0, X + 16, 0); tg0.addColorStop(0, '#1f7a3a'); tg0.addColorStop(.5, '#34b45a'); tg0.addColorStop(1, '#1b6a32');
        ctx.fillStyle = tg0; ctx.beginPath(); ctx.moveTo(X - 14, Y - 6); ctx.lineTo(X + 14, Y - 6); ctx.lineTo(X + 12, Y + 44); ctx.lineTo(X - 14, Y + 44); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6b4423'; ctx.fillRect(X - 14, Y + 30, 26, 5);
        ctx.fillStyle = '#f2c29b'; ctx.fillRect(X - 3, Y - 14, 7, 10);
        ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(X + 2, Y - 24, 12, 0, TAU); ctx.fill();
        ctx.fillStyle = '#5b3a1e'; ctx.beginPath(); ctx.arc(X - 1, Y - 27, 12, Math.PI * .85, Math.PI * 1.9); ctx.fill();
        ctx.fillStyle = '#e03131'; ctx.fillRect(X - 11, Y - 31, 24, 4);
        ctx.fillStyle = '#2b2a33'; ctx.beginPath(); ctx.arc(X + 8, Y - 25, 1.6, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(X, Y); ctx.rotate(a);
        const tipX = 34 - 12 * p, nock = tipX - 44 * p;
        ctx.strokeStyle = '#2a8f48'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(42, 0); ctx.stroke();
        ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(44, 0, 5, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(tipX, -50); ctx.lineTo(nock, 0); ctx.lineTo(tipX, 50); ctx.stroke();
        const bw = ctx.createLinearGradient(30, -50, 60, 50); bw.addColorStop(0, '#9c5a26'); bw.addColorStop(.5, '#e2a15a'); bw.addColorStop(1, '#7a4219');
        ctx.strokeStyle = bw; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(tipX, -50); ctx.quadraticCurveTo(62 - 6 * p, -30, 46, 0); ctx.quadraticCurveTo(62 - 6 * p, 30, tipX, 50); ctx.stroke();
        ctx.fillStyle = '#3b2412'; ctx.fillRect(42, -6, 8, 12);
        if (state === 'aim' || state === 'idle') drawArrow(nock + AL, 0, 0, AL);
        ctx.strokeStyle = '#2a8f48'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(nock * .45 - 14, -9); ctx.lineTo(nock, 0); ctx.stroke();
        ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(nock, 0, 4.5, 0, TAU); ctx.fill();
        ctx.restore();
      };
      const drawHint = () => {
        if (n !== 0 || state !== 'aim' || aim.pow < .06) return;
        const c = Math.cos(aim.ang), s = Math.sin(aim.ang), v = 560 + 760 * aim.pow, tip = 34 - 56 * aim.pow + AL;
        let x = SX + c * tip, y = SY + s * tip, vx = c * v, vy = s * v;
        const lim = SX + (tg.x - SX) * .62;
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 60 && x < lim && y < GY; i++) {
          for (let j = 0; j < 4; j++) { vx += wind * .005; vy += G * .005; x += vx * .005; y += vy * .005; }
          ctx.globalAlpha = .85 * (1 - (x - SX) / (lim - SX + 1));
          ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
      };
      const drawHud = () => {
        ctx.fillStyle = 'rgba(16,30,60,.55)'; ctx.beginPath(); ctx.roundRect(14, 14, 172, 52, 14); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = font(900, 10); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText('WIND', 28, 30);
        ctx.fillStyle = '#ffffff'; ctx.font = font(900, 18); ctx.fillText((Math.abs(wind) / 25).toFixed(1) + ' m/s', 28, 50);
        const s = clamp(Math.abs(wind) / 200, 0, 1), dir = wind < 0 ? -1 : 1, cx = 148, len = 10 + 24 * s;
        ctx.strokeStyle = wind < 0 ? '#ff9a8a' : '#8fffb0'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - dir * len / 2, 40); ctx.lineTo(cx + dir * len / 2, 40);
        ctx.moveTo(cx + dir * len / 2 - dir * 7, 33); ctx.lineTo(cx + dir * len / 2, 40); ctx.lineTo(cx + dir * len / 2 - dir * 7, 47); ctx.stroke();
        ctx.font = font(800, 9); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.textAlign = 'center';
        ctx.fillText(Math.abs(wind) < 8 ? 'CALM' : wind < 0 ? 'HEADWIND' : 'TAILWIND', cx, 58);
        for (let i = 0; i < SHOTS; i++) {
          const x = W - 24 - (SHOTS - 1 - i) * 27, y = 30, v = scores[i];
          ctx.fillStyle = v == null ? 'rgba(16,30,60,.35)' : v ? RING[v - 1] : 'rgba(16,30,60,.6)';
          ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill();
          if (i === n && state !== 'over' && state !== 'idle') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke(); }
          if (v != null) {
            ctx.fillStyle = v === 0 ? '#ffffff' : v <= 2 || v >= 9 ? '#2b2a33' : '#ffffff'; ctx.font = font(900, v === 10 ? 10 : 11);
            ctx.fillText(v ? v : 'M', x, y + .5);
          }
        }
        if (state !== 'idle' && state !== 'over') {
          const cx = W - 62, cy = 98, r = 38;
          ctx.fillStyle = 'rgba(16,30,60,.45)'; ctx.beginPath(); ctx.roundRect(cx - r - 10, cy - r - 10, r * 2 + 20, r * 2 + 20, 16); ctx.fill();
          for (let i = 0; i < 10; i++) {
            ctx.fillStyle = RING[i]; ctx.beginPath(); ctx.arc(cx, cy, r * (10 - i) / 10, 0, TAU); ctx.fill();
            ctx.strokeStyle = i === 2 || i === 3 ? 'rgba(255,255,255,.45)' : 'rgba(0,0,0,.25)'; ctx.lineWidth = .8; ctx.stroke();
          }
          const as = tg.arrows;
          for (let i = 0; i < as.length; i++) {
            const ar = as[i];
            if (ar.hidden) continue;
            const py = cy + clamp(ar.dy / TR, -1, 1) * r, room = Math.sqrt(Math.max(0, r * r - (py - cy) * (py - cy))), px = cx + (((i * 7) % 5) - 2) / 2 * Math.min(r * .45, room * .7);
            const fresh = i === as.length - 1 && time - ar.t0 < 1.6;
            if (fresh) { const k = (time - ar.t0) / 1.6; ctx.strokeStyle = `rgba(255,255,255,${(1 - k).toFixed(3)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, py, 4 + k * 14, 0, TAU); ctx.stroke(); }
            ctx.fillStyle = '#1d1c24'; ctx.beginPath(); ctx.arc(px, py, fresh ? 4.2 : 3.2, 0, TAU); ctx.fill();
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
          }
        }
        if (state === 'aim' && (aim.drag || aim.kb)) {
          const x = SX - 70, y = SY - 90, h = 80;
          ctx.fillStyle = 'rgba(16,30,60,.5)'; ctx.beginPath(); ctx.roundRect(x, y, 14, h, 7); ctx.fill();
          const g = ctx.createLinearGradient(0, y + h, 0, y); g.addColorStop(0, '#2ee59d'); g.addColorStop(.6, '#ffd23f'); g.addColorStop(1, '#ff4d6d');
          ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x + 3, y + h - 3 - (h - 6) * aim.pow, 8, (h - 6) * aim.pow, 4); ctx.fill();
        }
      };
      const draw = t => {
        ctx.save();
        ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
        ctx.drawImage(bg, 0, 0, W, H);
        clouds.forEach(drawCloud);
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        for (const m of motes) { ctx.beginPath(); ctx.arc(m.x, m.y + Math.sin(m.p) * 6, 1.4, 0, TAU); ctx.fill(); }
        drawSock(t);
        for (const gArr of ground) drawArrow(gArr.x, gArr.y, gArr.ang, AL, 10);
        drawTarget();
        drawArcher();
        drawHint();
        if (state === 'fly' && recN) drawArrow(fl.x, fl.y, Math.atan2(fl.vy, fl.vx), AL);
        if (state === 'replay' && rp) {
          const tt = rp.from + clamp(rp.t - .5, 0, 99) * .3;
          if (tt < rp.end) { const [x, y, a] = sample(tt); drawArrow(x, y, a, AL); }
        }
        fx.draw(ctx, false);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (const p of pops) {
          const k = p.t / 1.2;
          ctx.globalAlpha = clamp(1.6 - k * 1.6, 0, 1); ctx.font = font(900, 28, 1);
          ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,20,40,.8)'; ctx.strokeText(p.a, p.x, p.y - k * 30);
          ctx.fillStyle = p.c; ctx.fillText(p.a, p.x, p.y - k * 30);
        }
        ctx.globalAlpha = 1;
        if (state === 'fly' && fl.y < -6) {
          ctx.fillStyle = 'rgba(16,30,60,.6)'; ctx.beginPath(); ctx.moveTo(fl.x, 6); ctx.lineTo(fl.x - 7, 18); ctx.lineTo(fl.x + 7, 18); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        drawHud();
        if (state === 'replay') {
          ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, 0, W, 34 * smooth(rp.t * 3)); ctx.fillRect(0, H - 34 * smooth(rp.t * 3), W, 34);
          ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(W / 2 - 46, H - 17, 5, 0, TAU); if ((t / 400 | 0) % 2) ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = font(900, 13); ctx.textAlign = 'left'; ctx.fillText('REPLAY · tap to skip', W / 2 - 34, H - 16);
        }
        banner(ctx, msg, W / 2, 112, 54);
      };

      api.loop((dt, t) => {
        time += dt;
        windVis = lerp(windVis, wind, Math.min(1, dt * 3));
        for (const c of clouds) { c.x += (6 + wind * .12) * c.d * dt; if (c.x > W + 90) c.x = -90; if (c.x < -90) c.x = W + 90; }
        for (const m of motes) { m.x += (wind * .45 + 4) * dt; m.p += dt * 2; if (m.x > W + 10) m.x = -10; if (m.x < -10) m.x = W + 10; }
        if (tg.amp) tg.y = tg.by + tg.amp * Math.sin(time * tg.w + tg.ph); else tg.y = lerp(tg.y, tg.by, Math.min(1, dt * 6));
        if (state === 'aim') {
          const u = (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0);
          if (u && !aim.drag) aim.ang = clamp(aim.ang - u * dt * .55, -1.3, .35);
          if (aim.kb) aim.pow = Math.min(1, aim.pow + dt * .85);
        } else if (state === 'move') {
          tg.mt = Math.min(1, tg.mt + dt / .8); tg.x = lerp(tg.x0, tg.x1, smooth(tg.mt));
          if (tg.mt >= 1) state = 'aim';
        } else if (state === 'fly') flyStep(dt);
        else if (state === 'wait') { wait -= dt; if (wait <= 0) next(); }
        else if (state === 'replay') {
          rp.t += dt;
          const slow = .5 + (rp.end - rp.from) / .3, zIn = smooth(rp.t / .5), zOut = smooth((rp.t - slow - 1) / .5), z = zIn * (1 - zOut);
          cam.z = 1 + 1.6 * z; cam.x = lerp(W / 2, tg.x - 40, z); cam.y = lerp(H / 2, tg.y, z);
          if (rp.ar.hidden && rp.t >= slow) { rp.ar.hidden = false; rp.ar.t0 = time; fx.burst(tg.x - 4, tg.y + rp.ar.dy, 16, '#ffe45c', 220, .6, 200, 2); api.sfx('win'); }
          if (rp.t > 20) { rp.ar.hidden = false; rp.t = slow + 1.5; }
          if (rp.t >= slow + 1.5) { cam.z = 1; cam.x = W / 2; cam.y = H / 2; rp = null; msg = null; state = 'wait'; wait = .25; }
        }
        for (let i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 1.2) pops.splice(i, 1); }
        if (msg) msg.t += dt;
        fx.update(dt);
        draw(t);
      });

      hud();
      api.overlay({
        kicker: 'Sports', title: 'Archery',
        text: 'Drag back anywhere and release: direction aims, length sets power. Read the wind. Ten arrows score 1 to 10; targets move after arrow six.',
        button: 'Play', onAction: begin
      });
    }
  });
})();

