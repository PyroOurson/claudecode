(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FONT = 'Nunito, "Arial Rounded MT Bold", system-ui, sans-serif';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const rint = (R, k) => Math.floor(R() * k);
  const clone = o => JSON.parse(JSON.stringify(o));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const shade = (h, k) => {
    const [r, g, b] = hex2rgb(h);
    const f = k < 0 ? v => Math.round(v * (1 + k)) : v => Math.round(v + (255 - v) * k);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  };
  const rgba = (h, a) => { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; };
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(ctx, s, x, y, size, fill, align, stroke, weight) {
    ctx.font = `${weight || 900} ${size}px ${FONT}`; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, size * .22); ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
    ctx.fillStyle = fill; ctx.fillText(s, x, y);
  }
  const CPU_NAMES = ['Rosa', 'Theo', 'Kai', 'Mila', 'Otto', 'Jade', 'Leo', 'Nora', 'Ivy', 'Finn', 'Zoe'];

  function makeSnd(api) {
    let ac = null, nb = null;
    const ctx = () => {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') ac.resume();
        return ac;
      } catch (e) { return null; }
    };
    const tone = (f, d, type, vol, f2, delay) => {
      if (api.muted) return;
      const c = ctx(); if (!c) return;
      try {
        const now = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(f, now);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + d);
        g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(vol || .06, now + .012); g.gain.exponentialRampToValueAtTime(.0001, now + d);
        o.connect(g).connect(c.destination); o.start(now); o.stop(now + d + .03);
      } catch (e) {}
    };
    const noise = (d, vol, f, q, delay, f2) => {
      if (api.muted) return;
      const c = ctx(); if (!c) return;
      try {
        if (!nb) { nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
        const now = c.currentTime + (delay || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
        s.buffer = nb; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, now); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, now + d); fl.Q.value = q || 1;
        g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + .008); g.gain.exponentialRampToValueAtTime(.0001, now + d);
        s.connect(fl).connect(g).connect(c.destination); s.start(now, Math.random() * .5); s.stop(now + d + .03);
      } catch (e) {}
    };
    const S = {
      unlock: ctx,
      tap: () => tone(520, .05, 'sine', .05),
      rattle: () => { for (let i = 0; i < 9; i++) noise(.05, .1, 1800 + Math.random() * 1500, 3, i * .075); },
      land: () => { noise(.09, .16, 700, 1.5); tone(150, .12, 'triangle', .1, 70); },
      hop: () => tone(430 + Math.random() * 60, .07, 'sine', .05, 620),
      step: () => tone(300, .05, 'triangle', .045, 380),
      cap: () => { tone(420, .3, 'sawtooth', .06, 90); noise(.2, .12, 900, 1, 0, 200); },
      bump: () => { tone(260, .16, 'square', .05, 110); },
      home: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .22, 'sine', .07, 0, i * .08)),
      win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, .3, 'triangle', .07, 0, i * .11)),
      lose: () => tone(330, .5, 'sine', .07, 140),
      good: () => tone(660, .12, 'sine', .07, 990),
      bad: () => tone(200, .2, 'triangle', .08, 110),
      hiss: () => { noise(.7, .13, 6000, .8, 0, 2500); tone(500, .6, 'sawtooth', .02, 120); },
      climb: () => { for (let i = 0; i < 6; i++) tone(400 + i * 60, .08, 'square', .03, 0, i * .11); },
      card: () => { noise(.07, .12, 3200, 1.2); tone(220, .05, 'triangle', .04); },
      slide: () => { noise(.55, .12, 500, 1.2, 0, 3500); },
      swap: () => { tone(500, .1, 'sine', .06, 800); tone(800, .1, 'sine', .06, 500, .11); },
      six: () => [660, 880, 1100].forEach((f, i) => tone(f, .12, 'sine', .06, 0, i * .07)),
      tick: () => tone(1200, .025, 'square', .015),
      close: () => { try { if (ac) ac.close(); } catch (e) {} }
    };
    return S;
  }

  function makeFx() {
    const list = [];
    return {
      list,
      burst(x, y, cols, n, sp, life) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * TAU, v = (.35 + Math.random() * .65) * (sp || 160);
          list.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (sp || 160) * .3, g: 380, life: 0, max: (life || .8) * (.6 + Math.random() * .6), c: cols[i % cols.length], s: 3 + Math.random() * 4, rot: Math.random() * TAU, vr: (Math.random() - .5) * 12, sq: Math.random() < .5 });
        }
      },
      confetti(w, cols, n) {
        for (let i = 0; i < n; i++) list.push({ k: 'p', x: Math.random() * w, y: -10 - Math.random() * 60, vx: (Math.random() - .5) * 90, vy: 60 + Math.random() * 120, g: 60, life: -Math.random() * .9, max: 3.2 + Math.random(), c: cols[i % cols.length], s: 4 + Math.random() * 4, rot: Math.random() * TAU, vr: (Math.random() - .5) * 10, sq: true });
      },
      ring(x, y, col, r, life) { list.push({ k: 'r', x, y, c: col, r: r || 40, life: 0, max: life || .55 }); },
      text(x, y, s, col, size, life) { list.push({ k: 't', x, y, s, c: col, size: size || 22, life: 0, max: life || 1.1 }); },
      clear() { list.length = 0; },
      draw(ctx, dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const f = list[i]; f.life += dt;
          if (f.life >= f.max) { list.splice(i, 1); continue; }
          if (f.life < 0) continue;
          const u = f.life / f.max;
          ctx.save();
          if (f.k === 'p') {
            f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
            ctx.globalAlpha = u > .7 ? (1 - u) / .3 : 1; ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.fillStyle = f.c;
            if (f.sq) ctx.fillRect(-f.s / 2, -f.s / 4, f.s, f.s / 2); else { ctx.beginPath(); ctx.arc(0, 0, f.s / 2, 0, TAU); ctx.fill(); }
          } else if (f.k === 'r') {
            ctx.globalAlpha = 1 - u; ctx.strokeStyle = f.c; ctx.lineWidth = 5 * (1 - u) + 1; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (.3 + easeOut(u) * .9), 0, TAU); ctx.stroke();
          } else {
            const sc = u < .15 ? .6 + u / .15 * .5 : u < .25 ? 1.1 - (u - .15) / .1 * .1 : 1;
            ctx.globalAlpha = u > .7 ? (1 - u) / .3 : 1; ctx.translate(f.x, f.y - u * 26); ctx.scale(sc, sc);
            text(ctx, f.s, 0, 0, f.size, f.c, 'center', 'rgba(10,14,30,.85)');
          }
          ctx.restore();
        }
      }
    };
  }

  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const qaxis = (x, y, z, a) => { const l = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / l; return [x * s, y * s, z * s, Math.cos(a / 2)]; };
  const qnorm = q => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  const qrot = (q, v) => {
    const [x, y, z, w] = q, [vx, vy, vz] = v;
    const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
    return [vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx)];
  };
  const qslerp = (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = [-b[0], -b[1], -b[2], -b[3]]; d = -d; }
    if (d > .9995) return qnorm([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]);
    const th = Math.acos(d), s = Math.sin(th), k1 = Math.sin((1 - t) * th) / s, k2 = Math.sin(t * th) / s;
    return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2, a[3] * k1 + b[3] * k2];
  };
  const DFACE = [
    null,
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
    { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] }
  ];
  const DPIPS = [null, [[0, 0]], [[-.5, .5], [.5, -.5]], [[-.5, .5], [0, 0], [.5, -.5]], [[-.5, .5], [.5, .5], [-.5, -.5], [.5, -.5]], [[-.5, .5], [.5, .5], [0, 0], [-.5, -.5], [.5, -.5]], [[-.5, .55], [.5, .55], [-.5, 0], [.5, 0], [-.5, -.55], [.5, -.55]]];
  const DCAM = qmul(qaxis(1, 0, 0, .5), qaxis(0, 1, 0, -.45));
  const DTARGET = [null, qaxis(0, 0, 1, 0), qaxis(0, 1, 0, -Math.PI / 2), qaxis(1, 0, 0, Math.PI / 2), qaxis(1, 0, 0, -Math.PI / 2), qaxis(0, 1, 0, Math.PI / 2), qaxis(0, 1, 0, Math.PI)];

  function makeDie(R) {
    const d = { v: 1, rolling: false, t: 0, dur: 1, hop: 0, q: DTARGET[1], qf: DTARGET[1], ax: [0, 1, 0], sp: 0, q0: DTARGET[1], mid: DTARGET[1], bx: 0, settled: 0 };
    d.set = v => { d.v = v; d.rolling = false; d.q = qmul(qaxis(0, 0, 1, .15), DTARGET[v]); d.settled = 1; };
    d.roll = (v, ms) => {
      d.v = v; d.rolling = true; d.t = 0; d.dur = (ms || 950) / 1000; d.settled = 0;
      d.q0 = d.q; d.ax = [R() - .5, R() - .5, R() - .5]; d.sp = 16 + R() * 8; d.hop = 18 + R() * 8; d.bx = (R() - .5) * 40;
      d.qf = qmul(qaxis(0, 0, 1, (rint(R, 4)) * Math.PI / 2 + (R() - .5) * .35), DTARGET[v]);
      d.mid = d.q0;
    };
    d.update = dt => {
      if (!d.rolling) return false;
      d.t += dt / d.dur;
      if (d.t >= 1) { d.t = 1; d.rolling = false; d.q = d.qf; d.settled = 1; return false; }
      const sp = d.t < .72 ? d.t : .72;
      const ang = d.sp * (1 - Math.pow(1 - sp / .72, 2)) * .72;
      const spun = qmul(qaxis(d.ax[0], d.ax[1], d.ax[2], ang), d.q0);
      d.q = d.t < .6 ? spun : qslerp(spun, d.qf, easeOut((d.t - .6) / .4));
      return true;
    };
    d.offset = () => {
      if (!d.rolling && d.t >= 1) return { x: 0, y: 0, s: 1 };
      if (!d.rolling) return { x: 0, y: 0, s: 1 };
      const u = d.t, b = Math.abs(Math.sin(u * Math.PI * 3.1)) * (1 - u);
      return { x: d.bx * (1 - easeOut(u)), y: -b * d.hop * 3.2, s: 1 + b * .22 };
    };
    d.draw = (ctx, x, y, size, o) => {
      o = o || {};
      const off = d.offset(), S = size * off.s * .5, cx = x + off.x, cy = y + off.y;
      ctx.save();
      ctx.globalAlpha = (o.alpha == null ? 1 : o.alpha) * .35;
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x + off.x * .6, y + size * .56, size * .42 * (1 - off.y / 300), size * .13, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
      const q = qmul(DCAM, d.q);
      const faces = [];
      for (let f = 1; f <= 6; f++) {
        const F = DFACE[f], n = qrot(q, F.n);
        if (n[2] <= .02) continue;
        faces.push({ f, n, z: n[2], F });
      }
      const proj = p => { const k = 5 / (5 - p[2] * .55); return [cx + p[0] * S * k, cy - p[1] * S * k]; };
      faces.sort((a, b) => a.z - b.z);
      const body = o.body || '#fbfaf5', pip = o.pip || '#1d1f2a';
      const L = [-.35, .55, .75];
      for (const fc of faces) {
        const F = fc.F, c3 = qrot(q, F.n), u3 = qrot(q, F.u), v3 = qrot(q, F.v);
        const corner = (a, b) => [c3[0] + u3[0] * a + v3[0] * b, c3[1] + u3[1] * a + v3[1] * b, c3[2] + u3[2] * a + v3[2] * b];
        const ins = .82;
        const P = [corner(-ins, ins), corner(ins, ins), corner(ins, -ins), corner(-ins, -ins)].map(proj);
        const lit = clamp(fc.n[0] * L[0] + fc.n[1] * L[1] + fc.n[2] * L[2], 0, 1);
        const col = shade(body, -.32 + lit * .34);
        const edge = shade(body, -.5 + lit * .25);
        ctx.lineJoin = 'round';
        ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
        ctx.lineWidth = S * .36 + 2; ctx.strokeStyle = edge; ctx.stroke();
        ctx.lineWidth = S * .3; ctx.strokeStyle = col; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
        const o0 = proj(c3), ux = proj([c3[0] + u3[0], c3[1] + u3[1], c3[2] + u3[2]]), vx = proj([c3[0] + v3[0], c3[1] + v3[1], c3[2] + v3[2]]);
        ctx.save();
        ctx.transform(ux[0] - o0[0], ux[1] - o0[1], vx[0] - o0[0], vx[1] - o0[1], o0[0], o0[1]);
        const six = fc.f === 1 && o.red1 !== false;
        for (const [a, b] of DPIPS[fc.f]) {
          const pc = six ? '#d9262d' : pip, pr = fc.f === 1 ? .27 : .17;
          ctx.fillStyle = pc; ctx.beginPath(); ctx.arc(a * 1.0, -b * 1.0, pr, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.arc(a - pr * .25, -b * 1.0 - pr * .3, pr * .38, 0, TAU); ctx.fill();
        }
        ctx.restore();
        if (lit > .55) {
          const g = ctx.createRadialGradient(o0[0] - S * .2, o0[1] - S * .25, 0, o0[0] - S * .2, o0[1] - S * .25, S * 1.1);
          g.addColorStop(0, `rgba(255,255,255,${(lit - .5) * .5})`); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill();
        }
      }
      if (o.glow) {
        ctx.globalAlpha = .55 + .45 * Math.sin(o.glow * 6); ctx.strokeStyle = o.glowCol || '#ffe14a'; ctx.lineWidth = 3; ctx.shadowColor = o.glowCol || '#ffe14a'; ctx.shadowBlur = 14;
        rr(ctx, cx - S * 1.2, cy - S * 1.2, S * 2.4, S * 2.4, S * .5); ctx.stroke();
      }
      ctx.restore();
    };
    return d;
  }

  function drawPawn(ctx, x, y, r, col, o) {
    o = o || {};
    const lift = o.lift || 0, sx = o.sx || 1, sy = o.sy || 1, a = o.alpha == null ? 1 : o.alpha;
    ctx.save();
    ctx.globalAlpha = a;
    if (!o.noShadow) {
      ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath();
      ctx.ellipse(x + lift * .15, y + r * .12, r * .92 * (1 - Math.min(.4, lift / (r * 6))), r * .34 * (1 - Math.min(.4, lift / (r * 6))), 0, 0, TAU); ctx.fill();
    }
    if (o.glow) {
      ctx.globalAlpha = a * (.5 + .5 * Math.sin(o.glow * 7)); ctx.shadowColor = o.glowCol || '#fff'; ctx.shadowBlur = r * 1.1;
      ctx.fillStyle = o.glowCol || '#fff'; ctx.beginPath(); ctx.ellipse(x, y - lift, r * 1.08, r * .46, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.globalAlpha = a;
    }
    ctx.translate(x, y - lift); if (o.rot) ctx.rotate(o.rot); ctx.scale(sx, sy);
    const dk = shade(col, -.42), md = col, lt = shade(col, .45);
    const bw = r * .98, h = r * 1.5;
    const g = ctx.createLinearGradient(-bw, 0, bw, 0);
    g.addColorStop(0, dk); g.addColorStop(.35, lt); g.addColorStop(.6, md); g.addColorStop(1, dk);
    ctx.fillStyle = g; ctx.strokeStyle = shade(col, -.6); ctx.lineWidth = Math.max(1, r * .1); ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-bw, r * .02);
    ctx.bezierCurveTo(-bw, -r * .26, -r * .3, -r * .3, -r * .3, -h * .82);
    ctx.lineTo(r * .3, -h * .82);
    ctx.bezierCurveTo(r * .3, -r * .3, bw, -r * .26, bw, r * .02);
    ctx.bezierCurveTo(bw, r * .3, -bw, r * .3, -bw, r * .02); ctx.closePath(); ctx.fill(); ctx.stroke();
    const hy = -h * .94, hr = r * .56;
    const hg = ctx.createRadialGradient(-hr * .35, hy - hr * .4, hr * .1, 0, hy, hr * 1.15);
    hg.addColorStop(0, '#fff'); hg.addColorStop(.25, lt); hg.addColorStop(.7, md); hg.addColorStop(1, dk);
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(0, hy, hr, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(-hr * .34, hy - hr * .38, hr * .26, hr * .16, -.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = r * .09; ctx.beginPath(); ctx.moveTo(-bw * .62, -r * .05); ctx.quadraticCurveTo(-r * .45, -h * .35, -r * .2, -h * .7); ctx.stroke();
    if (o.label != null) text(ctx, o.label, 0, -r * .3, r * .62, '#fff', 'center', shade(col, -.55));
    ctx.restore();
  }

  function pathAt(P, ms) {
    let t = ms, i = 0;
    for (; i < P.segs.length; i++) { if (t < P.segs[i].dur) break; t -= P.segs[i].dur; }
    if (i >= P.segs.length) { const s = P.segs[P.segs.length - 1]; return { x: s.x1, y: s.y1, z: 0, sx: 1, sy: 1, done: true, i: P.segs.length - 1, u: 1 }; }
    const s = P.segs[i], u = s.dur ? clamp(t / s.dur, 0, 1) : 1;
    let x, y, z = 0, sx = 1, sy = 1;
    if (s.fn) { const r = s.fn(u); x = r.x; y = r.y; z = r.z || 0; sx = r.sx || 1; sy = r.sy || 1; }
    else {
      const e = s.ease ? s.ease(u) : u;
      x = lerp(s.x0, s.x1, e); y = lerp(s.y0, s.y1, e);
      if (s.h) {
        z = Math.sin(u * Math.PI) * s.h;
        const sq = u < .12 ? 1 - (.12 - u) / .12 * .12 : u > .88 ? 1 - (u - .88) / .12 * .16 : 1;
        sy = sq; sx = 2 - sq;
        if (u < .1) { sy = .84 + u / .1 * .16; sx = 1.1 - u / .1 * .1; }
        if (u > .9) { sy = 1 - (u - .9) / .1 * .2; sx = 1 + (u - .9) / .1 * .12; }
      }
    }
    return { x, y, z, sx, sy, done: false, i, u };
  }
  const pathLen = P => P.segs.reduce((a, s) => a + s.dur, 0);
  function hopPath(pts, dur, h, ease) {
    const segs = [];
    for (let i = 1; i < pts.length; i++) segs.push({ x0: pts[i - 1].x, y0: pts[i - 1].y, x1: pts[i].x, y1: pts[i].y, dur, h, ease, ev: pts[i].ev });
    return { segs };
  }

  function drawAvatar(ctx, x, y, r, seed, col, ring) {
    const SK = ['#f6d3b3', '#e8b48a', '#c98f65', '#8d5a3b', '#f2c9a0'], HR = ['#2b1d14', '#6b3b1c', '#d9a441', '#1a1a1f', '#a2381f', '#e8e0d0'], SH = ['#4f86e8', '#e8664f', '#52b788', '#b57bd8', '#f1a73a', '#3fb8c9'];
    const s = Math.abs(seed | 0), sk = SK[s % 5], hr = HR[(s >> 1) % 6], sh = SH[(s >> 2) % 6], hs = s % 4;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col || '#4a5578'; ctx.fill(); ctx.clip();
    ctx.fillStyle = sh; ctx.beginPath(); ctx.ellipse(x, y + r * 1.02, r * .78, r * .52, 0, 0, TAU); ctx.fill();
    if (hs === 1 || hs === 2) { ctx.fillStyle = hr; ctx.beginPath(); ctx.ellipse(x, y + r * .12, r * .55, r * .62, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = sk; ctx.beginPath(); ctx.arc(x, y + r * .02, r * .42, 0, TAU); ctx.fill();
    ctx.fillStyle = hr; ctx.beginPath();
    if (hs === 0) ctx.arc(x, y - r * .06, r * .45, Math.PI * 1.02, Math.PI * 1.98);
    else if (hs === 1) ctx.arc(x, y - r * .1, r * .44, Math.PI * 1.08, Math.PI * 1.92);
    else if (hs === 2) { ctx.arc(x, y - r * .05, r * .46, Math.PI, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x + r * .3, y - r * .42, r * .16, 0, TAU); }
    else { for (let k = -2; k <= 2; k++) { ctx.moveTo(x + k * r * .17 + r * .15, y - r * .36); ctx.arc(x + k * r * .17, y - r * .36, r * .15, 0, TAU); } }
    ctx.fill();
    ctx.fillStyle = '#1b1b1f'; ctx.beginPath(); ctx.arc(x - r * .15, y + r * .02, r * .055, 0, TAU); ctx.arc(x + r * .15, y + r * .02, r * .055, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,110,110,.45)'; ctx.beginPath(); ctx.arc(x - r * .26, y + r * .14, r * .07, 0, TAU); ctx.arc(x + r * .26, y + r * .14, r * .07, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + r * .1, r * .15, .2 * Math.PI, .8 * Math.PI); ctx.lineWidth = r * .065; ctx.lineCap = 'round'; ctx.strokeStyle = '#1b1b1f'; ctx.stroke();
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.lineWidth = Math.max(2, r * .12); ctx.strokeStyle = ring || '#fff'; ctx.stroke();
  }

  const baseCss = (id, th) => `
.gm-${id}{gap:0}
.gm-${id} [hidden]{display:none!important}
.gm-${id} .gp-wrap{position:relative;max-width:100%;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px ${th.shadow};touch-action:none;background:${th.bg};user-select:none;-webkit-user-select:none}
.gm-${id} .gp-wrap>canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.gm-${id} .gp-ui{position:absolute;inset:0;pointer-events:none;font-family:var(--sans);color:#fff}
.gm-${id} .gp-ui button{pointer-events:auto;font-family:var(--sans);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.gm-${id} .gp-ico{position:absolute;left:8px;top:8px;width:42px;height:42px;border-radius:14px;border:2px solid rgba(255,255,255,.25);background:rgba(0,0,0,.34);color:#fff;display:grid;place-items:center;padding:0}
.gm-${id} .gp-net{position:absolute;right:8px;top:8px;display:flex;align-items:center;gap:6px;padding:4px 9px;border-radius:12px;background:rgba(0,0,0,.38);font:800 11px var(--sans)}
.gm-${id} .gp-net i{width:8px;height:8px;border-radius:50%;background:#5be27a}
.gm-${id} .gp-net.bad i{background:#ff5b4b}
.gm-${id} .gp-pane{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;pointer-events:auto;background:rgba(5,10,24,.58);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);overflow:auto;touch-action:pan-y}
.gm-${id} .gp-pane.clear{background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none}
.gm-${id} .gp-box{width:100%;max-width:400px;margin:auto;background:${th.box};border:3px solid rgba(255,255,255,.16);border-radius:22px;padding:16px 16px 14px;text-align:center;box-shadow:0 18px 40px rgba(0,0,0,.45);animation:gp-in .22s ease-out}
.gm-${id} .gp-box.wide{max-width:540px}
@keyframes gp-in{from{transform:scale(.92);opacity:0}to{transform:none;opacity:1}}
.gm-${id} .gp-box h3{margin:2px 0 8px;font:900 22px var(--sans);letter-spacing:.2px}
.gm-${id} .gp-box p{margin:6px 0;font:700 14px/1.4 var(--sans);color:rgba(255,255,255,.86)}
.gm-${id} .gp-kick{font:900 11px var(--sans)!important;letter-spacing:1.4px;text-transform:uppercase;color:${th.accent}!important;margin:0 0 2px!important}
.gm-${id} .gp-big{display:block;width:100%;min-height:52px;margin:8px 0;border:0;border-radius:16px;color:#fff;font:900 19px/1.05 var(--sans);text-shadow:0 2px 0 rgba(0,0,0,.28);box-shadow:inset 0 -5px 0 rgba(0,0,0,.22),0 6px 14px rgba(0,0,0,.3);padding:6px 10px}
.gm-${id} .gp-big:active{transform:translateY(2px)}
.gm-${id} .gp-big small{display:block;font:800 12px var(--sans);opacity:.88;text-shadow:none;margin-top:2px}
.gm-${id} .green{background:linear-gradient(#45c463,#1f8a3a)}
.gm-${id} .blue{background:linear-gradient(#3d8cf0,#1659b5)}
.gm-${id} .red{background:linear-gradient(#ff5d4d,#cf2117)}
.gm-${id} .gold{background:linear-gradient(#ffd84a,#e6a800);color:#2a1e00;text-shadow:none}
.gm-${id} .gp-sm{min-height:42px;padding:0 14px;border-radius:13px;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff;font:800 14px var(--sans);margin:4px}
.gm-${id} .gp-row{display:flex;justify-content:center;flex-wrap:wrap;gap:4px}
.gm-${id} .gp-opt{display:flex;align-items:center;gap:10px;margin:7px 0;text-align:left}
.gm-${id} .gp-opt>span{flex:0 0 38%;font:800 13px/1.2 var(--sans);color:rgba(255,255,255,.88)}
.gm-${id} .gp-opt>span small{display:block;font:700 11px/1.25 var(--sans);color:rgba(255,255,255,.55);margin-top:2px}
.gm-${id} .gp-seg{flex:1;display:flex;gap:5px}
.gm-${id} .gp-seg button{flex:1;min-height:40px;border-radius:12px;border:2px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:900 13px var(--sans);padding:0 4px}
.gm-${id} .gp-seg button.on{background:${th.accent};border-color:#fff;color:#1b1b1f}
.gm-${id} .gp-sec{margin:12px 0 2px!important;text-align:left;font:900 11px var(--sans)!important;letter-spacing:1.3px;text-transform:uppercase;color:${th.accent}!important}
.gm-${id} .gp-logo{font:900 54px/1 var(--sans);font-style:italic;letter-spacing:-1px;color:${th.accent};-webkit-text-stroke:3px ${th.stroke};paint-order:stroke fill;text-shadow:3px 4px 0 ${th.stroke};margin:2px 0 6px}
.gm-${id} .gp-tag{font:800 13px var(--sans);color:rgba(255,255,255,.85);margin:4px 0 8px;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.gm-${id} .gp-tbl{width:100%;border-collapse:collapse;margin:8px 0;font:800 14px var(--sans)}
.gm-${id} .gp-tbl td{padding:6px 4px;border-bottom:1px solid rgba(255,255,255,.1);text-align:right}
.gm-${id} .gp-tbl td:first-child{text-align:left}
.gm-${id} .gp-tbl tr.win td{color:${th.accent}}
.gm-${id} .gp-tbl i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:7px;vertical-align:-1px;border:2px solid #fff}
.gm-${id} .gp-rules{text-align:left;max-height:none}
.gm-${id} .gp-rules p{font:700 13px/1.45 var(--sans)!important}
.gm-${id} .gp-rules kbd{background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)}
.gm-${id} .gp-who{width:62px;height:62px;border-radius:50%;margin:0 auto 6px;border:4px solid #fff}
`;

  function makeApp(root, api, G) {
    const opt = Object.assign({ mode: 'cpu', n: G.defN, diff: 'Normal', timer: 0, wins: 0, rot: true, v: 2 }, G.rulesDef, api.load() || {});
    if (opt.mode !== 'cpu' && opt.mode !== 'online') opt.mode = 'cpu';
    if (G.diffs && !G.diffs.includes(opt.diff)) opt.diff = G.diffs[1] || G.diffs[0];
    if (!(opt.n >= G.minN && opt.n <= G.maxN)) opt.n = G.defN;
    const saveOpt = () => api.save(opt);
    const snd = makeSnd(api);
    const wrap = document.createElement('div'); wrap.className = 'gp-wrap';
    const cv = document.createElement('canvas');
    const ui = document.createElement('div'); ui.className = 'gp-ui';
    ui.innerHTML = `<button class="gp-ico" data-u="menu" aria-label="Menu" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button><div class="gp-net" hidden><i></i><span>Online</span></div><div class="gp-pane" hidden></div>`;
    wrap.append(cv, ui); root.append(wrap);
    const ctx = cv.getContext('2d');
    const bMenu = ui.querySelector('[data-u=menu]'), pane = ui.querySelector('.gp-pane'), netEl = ui.querySelector('.gp-net');
    const M = { mode: 'cpu', role: 'local', eng: null, tok: 0, cpu: [], human: [], names: [], pids: [], players: [], bots: false, size: 0, lastV: null, awaiting: false, dl: 0, dlTid: -1, cpuTid: -1, ended: false, hooked: false, diff: opt.diff };
    let W = 900, H = 600, PORT = null, DPR = 1, scene = 'title', viewer = 0, clk = 0, busyUntil = 0, paused = false, idleDone = true, paneH = null, lastPaneK = '', R = null, ac = 0;
    const Q = [], sched = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    const view = () => M.role === 'guest' ? M.lastV : M.eng ? M.eng.view() : null;
    const isCpu = p => !!M.cpu[p];
    const after = (ms, fn) => { sched.push({ at: clk + ms, fn, tok: M.tok }); };

    const app = {
      api, opt, M, snd, rnd: Math.random,
      get viewer() { return viewer; },
      get W() { return W; }, get H() { return H; }, get port() { return PORT; },
      get clock() { return clk; },
      get names() { return M.names; },
      get cpu() { return M.cpu; },
      get online() { return M.mode === 'online'; },
      after, view,
      idleNow: () => isIdleNow(),
      act(a) { return send(a); },
      toast: m => api.toast(m)
    };
    R = G.renderer(app);

    function showPane(kind, html, handler, cls) {
      pane.className = 'gp-pane' + (cls ? ' ' + cls : '');
      pane.dataset.k = kind; pane.innerHTML = html; pane.hidden = false; paneH = handler; pane.scrollTop = 0;
    }
    function hidePane() { pane.hidden = true; pane.innerHTML = ''; paneH = null; }
    api.on(pane, 'click', e => {
      const sb = e.target.closest('.gp-seg button');
      if (sb) {
        const k = sb.parentNode.dataset.k, v = JSON.parse(sb.dataset.v);
        opt[k] = v; saveOpt(); snd.tap();
        [...sb.parentNode.children].forEach(b => b.classList.toggle('on', b === sb));
        if (G.onOpt) G.onOpt(opt, k);
        const sub = pane.querySelector('[data-sub]');
        if (sub && k === 'n') sub.textContent = `You and ${opt.n - 1} bot${opt.n > 2 ? 's' : ''}`;
        return;
      }
      const b = e.target.closest('[data-a]');
      if (b && paneH) { snd.unlock(); snd.tap(); paneH(b.dataset.a, b); }
    });
    const seg = (k, vals, cur) => `<div class="gp-seg" data-k="${k}">${vals.map(([v, l]) => `<button data-v='${JSON.stringify(v)}' class="${same(v, cur) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const optRow = (k, label, hint, vals, cur) => `<div class="gp-opt"><span>${label}${hint ? `<small>${hint}</small>` : ''}</span>${seg(k, vals, cur)}</div>`;
    const ONOFF = [[false, 'Off'], [true, 'On']];

    function showTitle() {
      M.tok++; scene = 'title'; paused = false; M.mode = 'cpu'; M.role = 'local'; M.eng = null; M.lastV = null; Q.length = 0; sched.length = 0;
      bMenu.hidden = true; netEl.hidden = true; R.reset(null); api.score(opt.wins || 0);
      const nn = []; for (let i = G.minN; i <= G.maxN; i++) nn.push([i, String(i)]);
      showPane('title', `<div class="gp-box"><div class="gp-logo">${G.title}</div><p class="gp-tag">${G.tag}</p>
${optRow('n', 'Players', '', nn, opt.n)}${G.diffs ? optRow('diff', 'Bots', '', G.diffs.map(d => [d, d]), opt.diff) : ''}
<button class="gp-big green" data-a="play">Play vs bots<small data-sub>You and ${opt.n - 1} bot${opt.n > 2 ? 's' : ''}</small></button>
<button class="gp-big blue" data-a="online">Play online<small>Party up to ${G.maxN}, bots can fill empty seats</small></button>
<div class="gp-row"><button class="gp-sm" data-a="rules">Rules</button><button class="gp-sm" data-a="how">How to play</button></div>${opt.wins ? `<p class="gp-tag">Wins: ${opt.wins}</p>` : ''}</div>`, a => {
        if (a === 'play') { opt.mode = 'cpu'; saveOpt(); M.mode = 'cpu'; newMatch(); }
        else if (a === 'online') startOnline();
        else if (a === 'rules') showRules('title');
        else if (a === 'how') showHow('title');
      });
    }
    function showRules(back) {
      let h = `<div class="gp-box wide"><p class="gp-kick">Settings</p><h3>House rules</h3>`;
      h += `<p class="gp-sec">Rules</p>` + G.optSchema.map(o => optRow(o.k, o.label, o.hint, o.vals, opt[o.k])).join('');
      h += `<p class="gp-sec">Game</p>` + optRow('timer', 'Turn timer', 'Auto-play when time runs out', [[0, 'Off'], [15, '15s'], [30, '30s'], [60, '60s']], opt.timer);
      if (G.rotates) h += optRow('rot', 'Turn the board', 'Your colour at the bottom', ONOFF, opt.rot);
      h += `<p class="gp-tag">Rules apply to the next game. Online, the host's rules are used.</p><button class="gp-big green" data-a="done">Done</button></div>`;
      showPane('rules', h, () => { saveOpt(); back === 'menu' ? showMenu() : showTitle(); });
    }
    function showHow(back) {
      showPane('how', `<div class="gp-box wide"><h3>How to play</h3><div class="gp-rules">${G.help}</div><button class="gp-big green" data-a="done">Got it</button></div>`, () => back === 'menu' ? showMenu() : showTitle());
    }
    function showMenu() {
      if (scene !== 'game') return;
      if (M.mode !== 'online') paused = true;
      const canRestart = M.role !== 'guest';
      showPane('menu', `<div class="gp-box"><p class="gp-kick">${G.title}</p><h3>Menu</h3><button class="gp-big green" data-a="resume">Resume</button>${canRestart ? `<button class="gp-big gold" data-a="restart">Restart game</button>` : ''}<div class="gp-row"><button class="gp-sm" data-a="how">How to play</button><button class="gp-sm" data-a="rules">Rules</button></div><button class="gp-big red" data-a="quit">${M.mode === 'online' ? 'Leave game' : 'Quit to menu'}</button></div>`, a => {
        if (a === 'resume') { hidePane(); paused = false; idleDone = false; }
        else if (a === 'restart') { hidePane(); paused = false; newMatch(); }
        else if (a === 'how') showHow('menu');
        else if (a === 'rules') showHow('menu');
        else if (a === 'quit') { if (M.mode === 'online') leaveOnline(); else showTitle(); }
      });
    }
    bMenu.addEventListener('click', () => { snd.unlock(); if (!pane.hidden && pane.dataset.k === 'menu') { hidePane(); paused = false; idleDone = false; } else if (pane.hidden) showMenu(); });

    function seats(n, humans) {
      M.cpu = Array(n).fill(false); M.human = Array(n).fill(false); M.names = [];
      const pool = CPU_NAMES.slice().sort(() => Math.random() - .5);
      for (let p = 0; p < n; p++) {
        M.human[p] = humans.includes(p); M.cpu[p] = !M.human[p];
        const pl = M.mode === 'online' ? M.players.find(x => x.id === M.pids[p]) : null;
        M.names[p] = M.human[p] ? (M.mode === 'online' ? (pl ? pl.name : 'Player') : 'You') : pool.pop();
      }
    }
    function newMatch() {
      M.tok++; M.ended = false; M.awaiting = false; M.cpuTid = -1; M.diff = opt.diff; Q.length = 0; sched.length = 0; busyUntil = clk;
      const online = M.mode === 'online' && M.role === 'host';
      if (!online) { M.mode = 'cpu'; M.role = 'local'; }
      let n, humans;
      if (online) {
        const live = M.players.filter((x, i) => !i || api.net.players.some(q => q.id === x.id && !q.away));
        M.players = live;
        const k = Math.max(1, Math.min(G.maxN, live.length));
        n = Math.max(G.minN, Math.min(G.maxN, M.bots ? Math.max(k, M.size || k) : k));
        humans = live.slice(0, k).map((x, i) => Math.round(i * n / k));
        M.pids = Array(n).fill(null); humans.forEach((q, i) => { M.pids[q] = live[i].id; });
      } else { n = opt.n; humans = [0]; }
      seats(n, humans);
      const rules = {};
      for (const k of Object.keys(G.rulesDef)) rules[k] = opt[k];
      M.eng = G.Engine({ n, rules, rnd: Math.random });
      viewer = 0;
      if (online) sendSetups();
      scene = 'game'; hidePane(); paused = false; M.lastV = null;
      bMenu.hidden = false; netEl.hidden = !online;
      R.reset(M.eng.view());
      api.score(opt.wins || 0);
      M.eng.start();
      flush();
    }
    function flush() {
      if (!M.eng) return;
      const es = M.eng.take();
      if (!es.length) return;
      for (const e of es) Q.push(e);
      idleDone = false;
      if (M.role === 'host') {
        const v = M.eng.view();
        M.pids.forEach((id, q) => { if (id && q !== viewer && M.human[q]) api.net.sendTo(id, { t: 'ev', es, v }); });
      }
    }
    function send(a) {
      if (!isIdleNow() || M.awaiting || scene !== 'game' || !pane.hidden) return false;
      const V = view(); if (!V) return false;
      const nd = G.need(V);
      if (!nd || nd.p !== viewer) return false;
      if (M.role === 'guest') { M.awaiting = true; api.net.send({ t: 'act', a }); return true; }
      if (!M.eng) return false;
      const ok = M.eng.act(viewer, a);
      if (ok) flush();
      return ok;
    }
    const isIdleNow = () => !paused && !Q.length && clk >= busyUntil;

    function pump() {
      while (!paused && Q.length && clk >= busyUntil) {
        const e = Q.shift();
        const ms = R.event(e) || 0;
        busyUntil = clk + ms;
        if (!Q.length) idleDone = false;
      }
    }
    function runSched() {
      if (paused) return;
      for (let i = 0; i < sched.length; i++) {
        const s = sched[i];
        if (clk >= s.at) { sched.splice(i--, 1); if (s.tok === M.tok) s.fn(); }
      }
    }
    function armTimer(nd, V) {
      if (!opt.timer && !(V && V.rules && V.rules.timer)) { M.dl = 0; return; }
      const tid = V.tid;
      if (M.dlTid === tid) return;
      M.dlTid = tid;
      const ms = (opt.timer || V.rules.timer) * 1000;
      M.dl = clk + ms;
      if (M.role === 'host') api.net.send({ t: 'tm', tid, ms });
      const tok = M.tok;
      after(ms + 60, () => {
        if (tok !== M.tok || !M.eng || M.eng.s.tid !== tid) return;
        const nd2 = G.need(M.eng.s);
        if (!nd2 || nd2.p < 0) return;
        const a = G.auto(M.eng.s, nd2, Math.random);
        if (a && M.eng.act(nd2.p, a)) { if (nd2.p === viewer) api.toast('Time is up'); M.dl = 0; flush(); }
      });
    }
    function onIdle() {
      const V = view();
      if (!V || scene !== 'game') return;
      R.settle(V);
      if (V.phase === 'over') { if (!M.ended) showEnd(V); return; }
      if (M.role === 'guest' || !M.eng) return;
      const nd = G.need(M.eng.s);
      if (!nd || nd.p < 0) return;
      if (isCpu(nd.p)) { scheduleCpu(nd); return; }
      armTimer(nd, M.eng.s);
      if (nd.auto && M.cpuTid !== M.eng.s.tid) {
        M.cpuTid = M.eng.s.tid; const tok = M.tok, tid = M.eng.s.tid, p = nd.p;
        after(rnd(380, 560), () => {
          if (tok !== M.tok || !M.eng || M.eng.s.tid !== tid) return;
          if (M.eng.act(p, nd.moves[0])) flush();
        });
      }
    }
    function scheduleCpu(nd) {
      const s = M.eng.s, tid = s.tid;
      if (M.cpuTid === tid) return;
      M.cpuTid = tid;
      const tok = M.tok, tm = G.think(nd, M.diff);
      after(rnd(tm[0], tm[1]), () => {
        if (tok !== M.tok || !M.eng || M.eng.s.tid !== tid) return;
        const nd2 = G.need(M.eng.s);
        if (!nd2 || nd2.p !== nd.p) return;
        let a = G.ai(M.eng.s, nd2, M.diff, Math.random);
        if (!a || !M.eng.act(nd2.p, a)) a = nd2.moves[Math.floor(Math.random() * nd2.moves.length)];
        if (a) M.eng.act(nd2.p, a);
        flush();
      });
    }
    function showEnd(V) {
      M.ended = true;
      const won = V.order[0] === viewer;
      if (won) { opt.wins = (opt.wins || 0) + 1; saveOpt(); api.score(opt.wins); api.submit(opt.wins); snd.win(); } else snd.lose();
      const rows = V.order.map((p, i) => `<tr class="${i === 0 ? 'win' : ''}"><td><i style="background:${G.colors[V.cols[p]].main}"></i>${esc(M.names[p] || 'Player')}${p === viewer ? ' (you)' : ''}</td><td>${i + 1}${['st', 'nd', 'rd'][i] || 'th'}</td><td>${G.endStat(V, p)}</td></tr>`).join('');
      const online = M.mode === 'online', host = M.role !== 'guest';
      const who = V.order[0];
      const hd = won ? 'You win!' : `${esc(M.names[who] || 'Player')} wins`;
      showPane('end', `<div class="gp-box"><p class="gp-kick">${G.title}</p><div class="gp-who" style="background:${G.colors[V.cols[who]].main}"></div><h3>${hd}</h3><table class="gp-tbl">${rows}</table><p class="gp-tag">Wins: ${opt.wins || 0}</p>${host ? `<button class="gp-big green" data-a="again">${online ? 'Rematch' : 'Play again'}</button>` : `<p>Waiting for the host…</p>`}${online && M.role === 'host' ? `<button class="gp-big blue" data-a="lobby">Back to lobby</button>` : ''}<button class="gp-big red" data-a="quit">${online ? 'Leave' : 'Menu'}</button></div>`, a => {
        if (a === 'again') newMatch();
        else if (a === 'lobby') startOnline();
        else if (a === 'quit') { if (online) leaveOnline(); else showTitle(); }
      }, 'clear');
      if (won) R.win && R.win(V);
    }

    function sendSetups() {
      const v = M.eng.view();
      M.pids.forEach((id, q) => { if (id && q !== viewer && M.human[q]) api.net.sendTo(id, { t: 'setup', seat: q, cpu: M.cpu, human: M.human, names: M.names, v }); });
    }
    function sendSync(id) {
      if (M.role !== 'host' || !M.eng) return;
      const q = M.pids.indexOf(id);
      if (q < 0 || !M.human[q]) return;
      api.net.sendTo(id, { t: 'setup', seat: q, cpu: M.cpu, human: M.human, names: M.names, v: M.eng.view() });
    }
    function seatToCpu(id) {
      const q = M.pids.indexOf(id);
      if (q < 0 || M.role !== 'host' || !M.eng) return;
      const who = M.names[q];
      M.pids[q] = null; M.human[q] = false; M.cpu[q] = true; M.names[q] = who + ' (bot)';
      api.net.send({ t: 'seats', cpu: M.cpu, human: M.human, names: M.names });
      api.toast(who + ' left. A bot takes their seat.');
      idleDone = false; M.cpuTid = -1;
    }
    function leaveOnline() {
      M.tok++; M.mode = 'cpu'; M.role = 'local'; M.eng = null; M.lastV = null; M.pids = []; M.players = [];
      api.net.close(); showTitle();
    }
    function hookNet() {
      if (M.hooked) return;
      M.hooked = true;
      api.net.on('data', onData);
      api.net.on('leave', p => { if (M.mode === 'online' && M.role === 'host' && p) seatToCpu(p.id); });
      api.net.on('rejoin', p => { if (M.mode === 'online' && M.role === 'host' && p) sendSync(p.id); });
      api.net.on('lobby', () => { if (M.mode === 'online' && M.role === 'guest') startOnline(); });
      api.net.on('close', reason => {
        if (M.mode !== 'online' || !M.role || M.role === 'local') return;
        M.tok++; M.role = 'local'; M.eng = null; M.lastV = null; paused = true; Q.length = 0;
        snd.lose();
        const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
        const t = reason === 'kicked' ? 'The host removed you from the game.' : reason === 'host-left' ? 'The host ended the game.' : 'The connection to the host was lost.';
        bMenu.hidden = true;
        showPane('left', `<div class="gp-box"><p class="gp-kick">Online</p><h3>${h}</h3><p>${t}</p><button class="gp-big green" data-a="room">Online lobby</button><button class="gp-big red" data-a="cpu">Play vs bots</button></div>`, a => {
          paused = false;
          if (a === 'room') startOnline(); else { api.net.close(); M.mode = 'cpu'; showTitle(); }
        });
      });
      api.interval(() => {
        if (M.mode !== 'online' || scene !== 'game') return;
        const on = api.net.connected, hn = M.pids.filter((id, q) => id && q !== viewer && M.human[q]).length;
        netEl.classList.toggle('bad', !on);
        netEl.lastChild.textContent = !on ? 'Reconnecting…' : M.role === 'host' ? 'Online · ' + (hn + 1) + ' players' : 'Online' + (api.net.rtt ? ' · ' + api.net.rtt + ' ms' : '');
      }, 1000);
    }
    async function startOnline() {
      M.tok++; const tok = M.tok;
      hookNet();
      hidePane(); scene = 'title'; paused = false; bMenu.hidden = true; netEl.hidden = true;
      Q.length = 0; sched.length = 0; R.reset(null);
      M.mode = 'online'; M.role = null; M.eng = null; M.lastV = null; opt.mode = 'online'; saveOpt();
      const r = await api.net.room({ title: G.title, sizes: G.sizes, defaultSize: G.defN, min: 2, max: G.maxN, bots: true });
      if (!api.alive || tok !== M.tok) return;
      if (!r) { M.mode = 'cpu'; return showTitle(); }
      M.role = r.role; M.players = r.players.slice(0, G.maxN); M.bots = !!r.bots; M.size = +r.size || r.players.length;
      if (r.role === 'host') { viewer = 0; newMatch(); }
      else showPane('wait', `<div class="gp-box"><p class="gp-kick">Online</p><h3>Connected</h3><p>Waiting for the host to start…</p><div class="gp-row"><button class="gp-sm" data-a="leave">Leave</button></div></div>`, a => { if (a === 'leave') leaveOnline(); });
    }
    function onData(d, from) {
      if (!d || !d.t || !api.alive || M.mode !== 'online') return;
      if (api.net.role === 'host') {
        if (M.role !== 'host' || !M.eng) return;
        const q = M.pids.indexOf(from);
        if (q < 0 || q === viewer || !M.human[q]) return;
        if (d.t === 'act' && d.a && typeof d.a === 'object') {
          if (M.eng.act(q, d.a)) flush(); else api.net.sendTo(from, { t: 'ev', es: [], v: M.eng.view(), sync: 1 });
        }
      } else {
        if (d.t === 'setup') {
          M.tok++; M.mode = 'online'; M.role = 'guest'; viewer = d.seat; M.ended = false;
          M.cpu = d.cpu; M.human = d.human; M.names = d.names; M.lastV = d.v; M.awaiting = false;
          scene = 'game'; paused = false; Q.length = 0; sched.length = 0; busyUntil = clk; hidePane(); bMenu.hidden = false; netEl.hidden = false;
          R.reset(d.v); idleDone = false; api.score(opt.wins || 0);
        } else if (M.role !== 'guest') return;
        else if (d.t === 'ev') {
          M.lastV = d.v; M.awaiting = false; idleDone = false;
          if (d.sync && !Q.length) R.reset(d.v);
          for (const e of d.es) Q.push(e);
        } else if (d.t === 'seats') { M.cpu = d.cpu; M.human = d.human; M.names = d.names; }
        else if (d.t === 'tm') { M.dl = clk + (+d.ms || 0); M.dlTid = d.tid; }
      }
    }

    function fit(force) {
      const port = (root.clientWidth || 900) < 640;
      if (!force && port === PORT) return;
      PORT = port;
      const d = R.dims(port); W = d[0]; H = d[1];
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      wrap.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px)) * ${(W / H).toFixed(4)}))`;
      wrap.style.aspectRatio = `${W} / ${H}`;
      wrap.classList.toggle('gp-port', port);
      R.resize(W, H, port, DPR);
    }
    api.on(window, 'resize', () => fit(false));
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => fit(false)); ro.observe(root); api.on(window, 'pagehide', () => ro.disconnect()); }
    const loc = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    api.on(cv, 'pointerdown', e => {
      snd.unlock();
      if (!pane.hidden || paused) return;
      const p = loc(e);
      if (R.pointer(p.x, p.y, 'down', e)) e.preventDefault();
    });
    api.on(cv, 'pointermove', e => {
      if (e.pointerType !== 'mouse' || !pane.hidden) return;
      const p = loc(e);
      cv.style.cursor = R.cursor(p.x, p.y) ? 'pointer' : '';
      R.pointer(p.x, p.y, 'move', e);
    });
    api.on(window, 'keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Escape' && scene === 'game' && M.mode === 'online') { e.preventDefault(); if (pane.hidden) showMenu(); else if (pane.dataset.k === 'menu') { hidePane(); paused = false; idleDone = false; } return; }
      if (scene !== 'game' || !pane.hidden || paused || e.ctrlKey || e.metaKey || e.altKey) return;
      if (R.key(e.code, e)) { e.preventDefault(); }
    });

    api.loop((dt, t) => {
      const d = paused ? 0 : dt;
      clk += d * 1000;
      runSched(); pump();
      if (!idleDone && isIdleNow() && scene === 'game') { idleDone = true; onIdle(); }
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const V = scene === 'game' ? view() : null, idle = isIdleNow();
      const nd = V && idle && V.phase !== 'over' ? G.need(V) : null;
      const myTurn = !!(nd && nd.p === viewer && !M.awaiting && pane.hidden && !paused && !nd.auto);
      R.draw(ctx, t, d, { scene, V, nd, idle, myTurn, viewer, dl: M.dl && M.dl > clk ? M.dl - clk : 0, paused, tid: V ? V.tid : -1, names: M.names, cpu: M.cpu, online: M.mode === 'online', paneOpen: !pane.hidden });
    });
    fit(true);
    root._gp = { M, Q, view, opt, app, get viewer() { return viewer; }, idle: isIdleNow, pane: () => pane.hidden ? '' : pane.dataset.k, clock: () => clk, R };
    if (api.net.invite) startOnline(); else showTitle();
    return { destroy() { M.tok++; snd.close(); } };
  }

  function mountGame(G) { return (root, api) => makeApp(root, api, G); }

  const LUDO_COLS = [
    { name: 'Red', main: '#e5322d', dark: '#8f1511', light: '#ff8f86', soft: '#ffd9d5' },
    { name: 'Green', main: '#1fa646', dark: '#0d6a26', light: '#7ee08f', soft: '#d3f4da' },
    { name: 'Yellow', main: '#f6bf10', dark: '#a87a00', light: '#ffe46b', soft: '#fff3bd' },
    { name: 'Blue', main: '#1f6fe0', dark: '#0f3f94', light: '#79b0ff', soft: '#d3e4ff' }
  ];
  const LUDO_RULES = { leave: '6', tri: true, capB: true, homeB: true, exact: true, safe: true, blocks: false, full: false, auto: true, timer: 0 };
  const LR = [];
  for (let c = 0; c <= 5; c++) LR.push([6, c]);
  for (let r = 5; r >= 0; r--) LR.push([r, 6]);
  LR.push([0, 7], [0, 8]);
  for (let r = 1; r <= 5; r++) LR.push([r, 8]);
  for (let c = 9; c <= 14; c++) LR.push([6, c]);
  LR.push([7, 14], [8, 14]);
  for (let c = 13; c >= 9; c--) LR.push([8, c]);
  for (let r = 9; r <= 14; r++) LR.push([r, 8]);
  LR.push([14, 7], [14, 6]);
  for (let r = 13; r >= 9; r--) LR.push([r, 6]);
  for (let c = 5; c >= 0; c--) LR.push([8, c]);
  LR.push([7, 0]);
  const LHOME = [[1, 2, 3, 4, 5].map(c => [7, c]), [1, 2, 3, 4, 5].map(r => [r, 7]), [13, 12, 11, 10, 9].map(c => [7, c]), [13, 12, 11, 10, 9].map(r => [r, 7])];
  const LBASE = [[0, 0], [0, 9], [9, 9], [9, 0]];
  const LSPOT = [[1.95, 1.95], [1.95, 4.05], [4.05, 1.95], [4.05, 4.05]];
  const LSAFE = new Set(); for (let c = 0; c < 4; c++) { LSAFE.add(1 + 13 * c); LSAFE.add(9 + 13 * c); }
  const lIdx = (c, pos) => (1 + 13 * c + pos) % 52;
  const LCOLS_N = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };

  function ludoEngine(o) {
    const R = o.rnd || Math.random, n = o.n;
    const s = { n, cols: LCOLS_N[n].slice(), rules: Object.assign({}, LUDO_RULES, o.rules), pos: Array.from({ length: n }, () => [-1, -1, -1, -1]), turn: 0, phase: 'roll', die: 0, sixes: 0, legal: [], order: [], tid: 0, rolls: 0 };
    let ev = [];
    const E = e => ev.push(e);
    const eng = {
      s, take() { const e = ev; ev = []; return e; },
      view() { return clone(s); },
      start() { s.turn = 0; s.phase = 'roll'; s.tid++; E({ k: 'turn', p: 0, first: true }); },
      act(p, a) { return ludoAct(s, p, a, R, E); }
    };
    return eng;
  }
  function ludoBlock(s, idx, except) {
    const cnt = {};
    for (let q = 0; q < s.n; q++) {
      if (q === except) continue;
      for (const pos of s.pos[q]) if (pos >= 0 && pos <= 50 && lIdx(s.cols[q], pos) === idx) cnt[q] = (cnt[q] || 0) + 1;
    }
    return Object.values(cnt).some(v => v >= 2);
  }
  function ludoTarget(s, p, k, roll) {
    const pos = s.pos[p][k], r = s.rules, c = s.cols[p];
    if (pos === 56) return null;
    if (pos < 0) {
      const ok = r.leave === 'any' || (r.leave === '16' ? roll === 1 || roll === 6 : roll === 6);
      if (!ok) return null;
      if (r.blocks && ludoBlock(s, lIdx(c, 0), p)) return null;
      return 0;
    }
    let np = pos + roll;
    if (np > 56) { if (r.exact) return null; np = 56; }
    if (r.blocks) for (let q = pos + 1; q <= Math.min(np, 50); q++) if (ludoBlock(s, lIdx(c, q), p)) return null;
    return np;
  }
  function ludoLegal(s, p, roll) {
    const out = [], seen = new Set();
    for (let k = 0; k < 4; k++) {
      if (ludoTarget(s, p, k, roll) == null) continue;
      const key = s.pos[p][k];
      if (seen.has(key)) continue;
      seen.add(key); out.push(k);
    }
    return out;
  }
  function ludoMove(s, p, k, roll, E) {
    const from = s.pos[p][k], to = ludoTarget(s, p, k, roll), r = s.rules, c = s.cols[p];
    s.pos[p][k] = to;
    E({ k: 'move', p, pawn: k, from, to, roll });
    let capped = false;
    if (to >= 0 && to <= 50) {
      const idx = lIdx(c, to);
      if (!(r.safe && LSAFE.has(idx))) {
        for (let q = 0; q < s.n; q++) {
          if (q === p) continue;
          for (let j = 0; j < 4; j++) {
            const pj = s.pos[q][j];
            if (pj >= 0 && pj <= 50 && lIdx(s.cols[q], pj) === idx) { s.pos[q][j] = -1; E({ k: 'cap', p: q, pawn: j, by: p, from: pj, at: idx }); capped = true; }
          }
        }
      }
    }
    const home = to === 56;
    if (home) E({ k: 'home', p, pawn: k });
    return { capped, home };
  }
  function ludoNext(s, E, extra) {
    s.tid++;
    if (extra) { s.phase = 'roll'; E({ k: 'turn', p: s.turn, extra: true }); return; }
    s.sixes = 0;
    let q = s.turn;
    do { q = (q + 1) % s.n; } while (s.order.includes(q));
    s.turn = q; s.phase = 'roll'; E({ k: 'turn', p: q });
  }
  function ludoProg(s, p) { return s.pos[p].reduce((a, v) => a + (v < 0 ? 0 : v + 1), 0); }
  function ludoAct(s, p, a, R, E) {
    if (s.phase === 'over' || p !== s.turn || !a) return false;
    const r = s.rules;
    if (s.phase === 'roll') {
      if (a.t !== 'roll') return false;
      const v = 1 + rint(R, 6);
      s.die = v; s.rolls++;
      s.sixes = v === 6 ? s.sixes + 1 : 0;
      E({ k: 'roll', p, v });
      if (s.sixes >= 3 && r.tri) { E({ k: 'tri', p }); s.sixes = 0; ludoNext(s, E, false); return true; }
      const lg = ludoLegal(s, p, v);
      if (!lg.length) { E({ k: 'nomove', p, v }); ludoNext(s, E, v === 6); return true; }
      s.legal = lg; s.phase = 'move'; s.tid++;
      return true;
    }
    if (a.t !== 'move' || !s.legal.includes(a.k)) return false;
    const roll = s.die, res = ludoMove(s, p, a.k, roll, E);
    s.legal = [];
    if (s.pos[p].every(v => v === 56)) {
      s.order.push(p);
      const left = [...Array(s.n).keys()].filter(q => !s.order.includes(q));
      if (!r.full || left.length <= 1) {
        left.sort((x, y) => ludoProg(s, y) - ludoProg(s, x));
        s.order.push(...left);
        s.phase = 'over'; s.tid++;
        E({ k: 'end', order: s.order.slice() });
        return true;
      }
      E({ k: 'place', p, place: s.order.length });
      ludoNext(s, E, false);
      return true;
    }
    const extra = roll === 6 || (res.capped && r.capB) || (res.home && r.homeB);
    ludoNext(s, E, extra);
    return true;
  }
  function ludoNeed(s) {
    if (s.phase === 'over') return { p: -1 };
    if (s.phase === 'roll') return { p: s.turn, kind: 'roll', moves: [{ t: 'roll' }] };
    const moves = s.legal.map(k => ({ t: 'move', k }));
    return { p: s.turn, kind: 'move', moves, auto: !!s.rules.auto && moves.length === 1 };
  }
  function ludoRisk(s, p, idx) {
    if (LSAFE.has(idx) && s.rules.safe) return 0;
    const hit = new Set();
    for (let q = 0; q < s.n; q++) {
      if (q === p) continue;
      for (const pos of s.pos[q]) {
        if (pos < 0 || pos > 50) continue;
        const d = (idx - lIdx(s.cols[q], pos) + 52) % 52;
        if (d >= 1 && d <= 6 && pos + d <= 50) hit.add(d);
      }
    }
    return hit.size / 6;
  }
  function ludoEval(s, p) {
    let v = 0;
    for (const pos of s.pos[p]) {
      if (pos < 0) continue;
      v += pos + 1 + 6;
      if (pos === 56) { v += 24; continue; }
      if (pos > 50) continue;
      const idx = lIdx(s.cols[p], pos), rk = ludoRisk(s, p, idx);
      v -= rk * (pos + 14);
      if (s.rules.safe && LSAFE.has(idx)) v += 3;
      for (let q = 0; q < s.n; q++) {
        if (q === p) continue;
        for (const po of s.pos[q]) {
          if (po < 0 || po > 50) continue;
          const d = (lIdx(s.cols[q], po) - idx + 52) % 52;
          if (d >= 1 && d <= 6 && !(s.rules.safe && LSAFE.has(lIdx(s.cols[q], po)))) v += (po + 8) * .1;
        }
      }
    }
    let opp = 0;
    for (let q = 0; q < s.n; q++) if (q !== p) opp += ludoProg(s, q);
    return v - opp * .42 / Math.max(1, s.n - 1) * 1.0;
  }
  function ludoAi(s, nd, diff, R) {
    if (nd.kind === 'roll') return nd.moves[0];
    const p = nd.p, mv = nd.moves;
    if (mv.length === 1) return mv[0];
    if (diff === 'Easy') {
      const t = mv.map(m => { const c = clone(s), ev = []; ludoMove(c, p, m.k, s.die, e => ev.push(e)); return { m, cap: ev.some(e => e.k === 'cap'), home: ev.some(e => e.k === 'home') }; });
      const good = t.filter(x => x.cap || x.home);
      if (good.length && R() < .5) return good[rint(R, good.length)].m;
      return mv[rint(R, mv.length)];
    }
    let best = null, bs = -1e9;
    for (const m of mv) {
      const c = clone(s), ev = [];
      ludoMove(c, p, m.k, s.die, e => ev.push(e));
      let sc = ludoEval(c, p);
      const caps = ev.filter(e => e.k === 'cap');
      if (caps.length) sc += 10 + caps.reduce((a, e) => a + e.from, 0) * .5;
      if (ev.some(e => e.k === 'home')) sc += 8;
      if (s.pos[p][m.k] < 0) sc += diff === 'Hard' ? 6 : 10;
      if (diff === 'Normal') sc += R() * 4;
      else {
        const nb = ludoEval(c, p) - ludoEval(s, p);
        sc += nb * .2;
        if (s.die === 6 || caps.length) sc += 2;
      }
      if (sc > bs) { bs = sc; best = m; }
    }
    return best || mv[0];
  }

  function ludoRenderer(app) {
    const snd = app.snd, fx = makeFx(), R = Math.random;
    let W = 900, H = 600, PORT = false, DPR = 1, bs = 584, bx = 10, by = 8, cs = 38.9, rotK = 0, bg = null, T = 0;
    const D = { pos: [], dice: [], movers: [], sel: 0, turn: 0, last: [], n: 0, cols: [], later: [], tri: [], names: [], hot: 0, over: false, place: [] };
    const later = (ms, fn) => D.later.push({ at: T + ms / 1000, fn });
    const clamp01 = v => clamp(v, 0, 1);

    function rot(x, y) {
      for (let i = 0; i < rotK; i++) { const t = x; x = 15 - y; y = t; }
      return [x, y];
    }
    const P = (x, y) => { const r = rot(x, y); return [bx + r[0] * cs, by + r[1] * cs]; };
    const cellC = (r, c) => P(c + .5, r + .5);
    function ringXY(c, pos) { const [r, cc] = LR[lIdx(c, pos)]; return [cc + .5, r + .5]; }
    function posXY(p, k, pos) {
      const c = D.cols[p];
      if (pos < 0) { const b = LBASE[c], sp = LSPOT[k]; return [b[1] + sp[1], b[0] + sp[0]]; }
      if (pos <= 50) return ringXY(c, pos);
      if (pos <= 55) { const h = LHOME[c][pos - 51]; return [h[1] + .5, h[0] + .5]; }
      const cen = [[6.62, 7.5, 0, 1], [7.5, 6.62, 1, 0], [8.38, 7.5, 0, 1], [7.5, 8.38, 1, 0]][c];
      return [cen[0] + cen[2] * ((k - 1.5) * .26), cen[1] + cen[3] * ((k - 1.5) * .26)];
    }
    function dims(port) { return port ? [360, 590] : [900, 600]; }
    function layout() {
      if (PORT) { bs = 344; bx = 8; by = 110; } else { bs = 584; bx = 10; by = 8; }
      cs = bs / 15;
    }
    function cardRect(p) {
      const i = p, c = D.cols[p];
      if (!PORT) return { x: 620, y: 30 + i * 116, w: 272, h: 108 };
      const corner = (c + rotK) % 4;
      const top = corner < 2;
      return { x: corner === 0 || corner === 3 ? 8 : 182, y: top ? 46 : by + bs + 4, w: 170, h: 60 };
    }
    function dieSpot(p) {
      const r = cardRect(p);
      return PORT ? [r.x + r.w - 30, r.y + r.h / 2, 40] : [r.x + r.w - 46, r.y + r.h / 2 + 2, 56];
    }

    function star(c, x, y, r, fill) {
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
      c.closePath(); c.fillStyle = fill; c.fill();
    }
    function drawBoard() {
      const S = bs, pad = 6;
      bg = document.createElement('canvas'); bg.width = Math.round((S + pad * 2) * DPR); bg.height = Math.round((S + pad * 2) * DPR);
      const c = bg.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
      c.translate(pad, pad);
      c.save(); c.translate(S / 2, S / 2); c.rotate(rotK * Math.PI / 2); c.translate(-S / 2, -S / 2);
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
      const fg = c.createLinearGradient(0, 0, S, S); fg.addColorStop(0, '#7a4a28'); fg.addColorStop(1, '#4b2a14');
      rr(c, -pad, -pad, S + pad * 2, S + pad * 2, 16); c.fillStyle = fg; c.fill(); c.shadowColor = 'transparent';
      rr(c, 0, 0, S, S, 10); c.fillStyle = '#fbf6e9'; c.fill();
      const U = S / 15;
      for (let k = 0; k < 4; k++) {
        const col = LUDO_COLS[k], b = LBASE[k], g = c.createLinearGradient(b[1] * U, b[0] * U, (b[1] + 6) * U, (b[0] + 6) * U);
        g.addColorStop(0, col.light); g.addColorStop(.35, col.main); g.addColorStop(1, col.dark);
        c.fillStyle = g;
        c.beginPath(); c.rect(b[1] * U, b[0] * U, 6 * U, 6 * U); c.fill();
        c.fillStyle = 'rgba(255,255,255,.96)'; rr(c, (b[1] + .9) * U, (b[0] + .9) * U, 4.2 * U, 4.2 * U, U * .7); c.fill();
        c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 2; c.stroke();
        for (const sp of LSPOT) {
          const x = (b[1] + sp[1]) * U, y = (b[0] + sp[0]) * U;
          const sg = c.createRadialGradient(x - U * .15, y - U * .15, U * .05, x, y, U * .62);
          sg.addColorStop(0, col.soft); sg.addColorStop(1, col.light);
          c.fillStyle = sg; c.beginPath(); c.arc(x, y, U * .6, 0, TAU); c.fill();
          c.strokeStyle = col.dark; c.globalAlpha = .55; c.lineWidth = 2; c.stroke(); c.globalAlpha = 1;
        }
      }
      c.strokeStyle = '#b9b3a2'; c.lineWidth = 1;
      const cell = (r, cc, fill) => { c.fillStyle = fill; c.fillRect(cc * U, r * U, U, U); c.strokeRect(cc * U, r * U, U, U); };
      for (const [r, cc] of LR) cell(r, cc, '#fffefa');
      for (let k = 0; k < 4; k++) {
        for (const [r, cc] of LHOME[k]) cell(r, cc, LUDO_COLS[k].main);
        const [r, cc] = LR[lIdx(k, 0)]; cell(r, cc, LUDO_COLS[k].main);
      }
      for (let i = 0; i < 52; i++) {
        const [r, cc] = LR[i];
        if (LSAFE.has(i) && i % 13 === 9) star(c, (cc + .5) * U, (r + .5) * U, U * .36, '#9aa0ad');
        else if (LSAFE.has(i)) star(c, (cc + .5) * U, (r + .5) * U, U * .34, 'rgba(255,255,255,.92)');
      }
      for (let k = 0; k < 4; k++) {
        const [r, cc] = LR[lIdx(k, 50)], h = LHOME[k][0];
        const dx = Math.sign(h[1] - cc), dy = Math.sign(h[0] - r), x = (cc + .5) * U, y = (r + .5) * U;
        c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx));
        c.fillStyle = LUDO_COLS[k].main; c.beginPath(); c.moveTo(U * .3, 0); c.lineTo(-U * .22, -U * .3); c.lineTo(-U * .22, U * .3); c.closePath(); c.fill();
        c.restore();
      }
      const tri = [[[6, 6], [6, 9], [7.5, 7.5]], [[6, 6], [9, 6], [7.5, 7.5]], [[9, 6], [9, 9], [7.5, 7.5]], [[6, 9], [9, 9], [7.5, 7.5]]];
      const order = [0, 1, 2, 3];
      for (const k of order) {
        const t = tri[k], col = LUDO_COLS[k];
        const g = c.createLinearGradient(t[0][0] * U, t[0][1] * U, 7.5 * U, 7.5 * U);
        g.addColorStop(0, col.dark); g.addColorStop(1, col.main);
        c.beginPath(); c.moveTo(t[0][0] * U, t[0][1] * U); c.lineTo(t[1][0] * U, t[1][1] * U); c.lineTo(t[2][0] * U, t[2][1] * U); c.closePath();
        c.fillStyle = g; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      }
      c.beginPath(); c.arc(7.5 * U, 7.5 * U, U * .32, 0, TAU); c.fillStyle = '#fff'; c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.strokeRect(6 * U, 6 * U, 3 * U, 3 * U);
      c.restore();
    }

    function reset(V) {
      D.movers.length = 0; D.later.length = 0; fx.clear(); D.over = false; D.place = [];
      if (!V) { D.n = 4; D.cols = [0, 1, 2, 3]; D.pos = [0, 1, 2, 3].map(() => [-1, -1, -1, -1]); D.dice = [0, 1, 2, 3].map(() => makeDie(R)); D.last = [0, 0, 0, 0]; D.names = []; rotK = 0; if (bg) drawBoard(); return; }
      D.n = V.n; D.cols = V.cols.slice(); D.pos = V.pos.map(a => a.slice());
      D.dice = V.pos.map(() => makeDie(R)); D.last = V.pos.map(() => 0);
      D.dice.forEach(d => d.set(1));
      D.turn = V.turn; D.sel = 0;
      const vc = V.cols[Math.min(app.viewer, V.n - 1)] || 0;
      rotK = app.opt.rot ? (3 - vc + 4) % 4 : 0;
      if (bg) drawBoard();
    }
    function settle(V) {
      if (!V || D.movers.length) return;
      for (let p = 0; p < V.n; p++) for (let k = 0; k < 4; k++) D.pos[p][k] = V.pos[p][k];
      D.turn = V.turn;
    }
    function hopTo(p, k, from, to) {
      const pts = [];
      if (from < 0) { const a = posXY(p, k, -1), b = posXY(p, k, 0); pts.push({ x: a[0], y: a[1] }, { x: b[0], y: b[1] }); }
      else for (let q = from; q <= to; q++) { const a = posXY(p, k, q); pts.push({ x: a[0], y: a[1] }); }
      const steps = pts.length - 1, dur = from < 0 ? 330 : steps > 8 ? 105 : steps > 4 ? 135 : 165;
      const path = hopPath(pts, dur, from < 0 ? 1.2 : .62, from < 0 ? easeInOut : null);
      return { path, total: pathLen(path) };
    }
    function event(e) {
      if (e.k === 'turn') { D.turn = e.p; D.sel = 0; return 120; }
      if (e.k === 'roll') {
        D.turn = e.p; const d = D.dice[e.p]; d.roll(e.v, 900); D.last[e.p] = e.v;
        snd.rattle(); later(780, () => snd.land());
        if (e.v === 6) later(930, () => { snd.six(); const sp = dieSpot(e.p); fx.text(sp[0], sp[1] - 36, 'SIX!', '#ffe14a', 24); });
        return 960;
      }
      if (e.k === 'move') {
        const h = hopTo(e.p, e.pawn, e.from, e.to);
        D.movers.push({ p: e.p, k: e.pawn, path: h.path, t0: T, total: h.total, to: e.to, seg: -1 });
        return h.total + 70;
      }
      if (e.k === 'cap') {
        const a = posXY(e.p, e.pawn, e.from), b = posXY(e.p, e.pawn, -1), q = P(a[0], a[1]);
        fx.burst(q[0], q[1] - cs * .5, [LUDO_COLS[D.cols[e.by]].main, '#fff', '#ffe14a'], 18, 190); fx.ring(q[0], q[1] - 6, '#fff', cs * 1.2);
        snd.cap();
        const path = { segs: [{ fn: u => ({ x: lerp(a[0], b[0], easeInOut(u)), y: lerp(a[1], b[1], easeInOut(u)), z: Math.sin(u * Math.PI) * 3.2, sx: 1, sy: 1 }), dur: 620, x1: b[0], y1: b[1] }] };
        D.movers.push({ p: e.p, k: e.pawn, path, t0: T, total: 620, to: -1, seg: 0, spin: true });
        return 700;
      }
      if (e.k === 'home') {
        const a = posXY(e.p, e.pawn, 56), q = P(a[0], a[1]);
        later(10, () => { fx.burst(q[0], q[1], [LUDO_COLS[D.cols[e.p]].main, LUDO_COLS[D.cols[e.p]].light, '#fff', '#ffe14a'], 26, 220, 1); fx.ring(q[0], q[1], '#ffe14a', cs * 1.6); snd.home(); });
        return 520;
      }
      if (e.k === 'nomove') { const sp = dieSpot(e.p); fx.text(sp[0], sp[1] - 38, 'No move', '#fff', 17); snd.bad(); return 700; }
      if (e.k === 'tri') { const sp = dieSpot(e.p); fx.text(sp[0], sp[1] - 38, 'Three sixes!', '#ff8a7a', 18, 1.5); snd.bad(); return 1100; }
      if (e.k === 'place') { D.place[e.p] = e.place; snd.good(); return 400; }
      if (e.k === 'end') { D.over = true; e.order.forEach((p, i) => { D.place[p] = i + 1; }); return 300; }
      return 0;
    }

    function moverFor(p, k) { return D.movers.find(m => m.p === p && m.k === k); }
    function drawPawns(st) {
      const items = [], groups = {};
      for (let p = 0; p < D.n; p++) for (let k = 0; k < 4; k++) {
        const mv = moverFor(p, k);
        if (mv) continue;
        const pos = D.pos[p][k], xy = posXY(p, k, pos);
        if (pos >= 0 && pos < 56) { const key = xy[0].toFixed(2) + ',' + xy[1].toFixed(2); (groups[key] = groups[key] || []).push({ p, k, pos, xy }); }
        else items.push({ p, k, pos, xy, off: [0, 0], sc: pos === 56 ? .62 : .9, z: 0 });
      }
      for (const key in groups) {
        const g = groups[key], m = g.length;
        g.forEach((it, i) => {
          let off = [0, 0], sc = 1;
          if (m === 2) { off = [(i - .5) * .46, 0]; sc = .8; }
          else if (m === 3) { off = [[-.4, .12], [.4, .12], [0, -.28]][i]; sc = .72; }
          else if (m >= 4) { off = [[-.4, -.2], [.4, -.2], [-.4, .3], [.4, .3]][i % 4]; sc = .66; }
          items.push({ p: it.p, k: it.k, pos: it.pos, xy: it.xy, off, sc, z: 0 });
        });
      }
      for (const mv of D.movers) {
        const r = pathAt(mv.path, (T - mv.t0) * 1000);
        items.push({ p: mv.p, k: mv.k, pos: mv.to, xy: [r.x, r.y], off: [0, 0], sc: 1, z: r.z * cs, sx: r.sx, sy: r.sy, mv: true, spin: mv.spin ? (r.u || 0) * TAU * 1.5 : 0 });
      }
      const legal = st.myTurn && st.nd && st.nd.kind === 'move' ? st.nd.moves.map(m => m.k) : [];
      const legalPos = new Set(legal.map(k => D.pos[st.viewer][k]));
      const selK = legal.length ? legal[D.sel % legal.length] : -1;
      for (const it of items) it.ys = P(it.xy[0] + it.off[0], it.xy[1] + it.off[1])[1];
      items.sort((a, b) => (a.mv ? 1 : 0) - (b.mv ? 1 : 0) || a.ys - b.ys);
      for (const it of items) {
        const q = P(it.xy[0] + it.off[0], it.xy[1] + it.off[1]);
        const mine = it.p === st.viewer && !it.mv && legalPos.has(D.pos[it.p][it.k]) && st.myTurn;
        const isSel = mine && selK >= 0 && D.pos[it.p][it.k] === D.pos[st.viewer][selK];
        const r = cs * .4 * it.sc;
        drawPawn(ctx2, q[0], q[1] + cs * .1, r, LUDO_COLS[D.cols[it.p]].main, { lift: it.z || 0, sx: it.sx, sy: it.sy, glow: mine ? T : 0, glowCol: '#fff', rot: it.spin, noShadow: false });
        if (isSel) { ctx2.save(); ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 2.5; ctx2.setLineDash([5, 4]); ctx2.lineDashOffset = -T * 20; ctx2.beginPath(); ctx2.ellipse(q[0], q[1] + cs * .1, r * 1.35, r * .62, 0, 0, TAU); ctx2.stroke(); ctx2.restore(); }
        it.q = q; it.r = r; it.mine = mine;
      }
      D.items = items;
      if (legal.length) {
        for (const k of legal) {
          const pos = D.pos[st.viewer][k], roll = st.V.die;
          const tg = pos < 0 ? 0 : Math.min(56, pos + roll), xy = posXY(st.viewer, k, tg), q = P(xy[0], xy[1]);
          const pu = (Math.sin(T * 6) + 1) / 2;
          ctx2.save(); ctx2.globalAlpha = .55 + pu * .4; ctx2.strokeStyle = k === selK ? '#fff' : LUDO_COLS[D.cols[st.viewer]].light; ctx2.lineWidth = 3;
          ctx2.beginPath(); ctx2.arc(q[0], q[1], cs * (.32 + pu * .08), 0, TAU); ctx2.stroke(); ctx2.restore();
        }
      }
    }
    let ctx2 = null;
    function drawCards(st) {
      for (let p = 0; p < D.n; p++) {
        const r = cardRect(p), col = LUDO_COLS[D.cols[p]], active = st.scene === 'game' && st.V && st.V.phase !== 'over' && D.turn === p;
        const pu = active ? (Math.sin(T * 5) + 1) / 2 : 0;
        ctx2.save();
        ctx2.shadowColor = 'rgba(0,0,0,.4)'; ctx2.shadowBlur = 8; ctx2.shadowOffsetY = 2;
        const g = ctx2.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
        g.addColorStop(0, active ? col.main : '#2b3558'); g.addColorStop(1, active ? col.dark : '#1b2342');
        rr(ctx2, r.x, r.y, r.w, r.h, 16); ctx2.fillStyle = g; ctx2.fill(); ctx2.shadowColor = 'transparent';
        ctx2.lineWidth = active ? 3 + pu * 2 : 2; ctx2.strokeStyle = active ? '#fff' : rgba(col.main, .85); ctx2.stroke();
        const ar = PORT ? 18 : 28, ax = r.x + (PORT ? 26 : 40), ay = r.y + (PORT ? r.h / 2 : 40);
        drawAvatar(ctx2, ax, ay, ar, p * 3 + D.cols[p] * 7 + 1, col.main, '#fff');
        const nm = st.names[p] || ('Player ' + (p + 1)), lim = PORT ? 8 : 12;
        text(ctx2, nm.length > lim ? nm.slice(0, lim - 1) + '…' : nm, ax + ar + 10, PORT ? r.y + 20 : r.y + 28, PORT ? 13 : 19, '#fff', 'left', 'rgba(0,0,0,.35)');
        const home = D.pos[p].filter(v => v === 56).length;
        const dots = PORT ? [r.x + 52, r.y + 44] : [r.x + 14, r.y + 82];
        for (let k = 0; k < 4; k++) {
          const v = D.pos[p][k];
          ctx2.beginPath(); ctx2.arc(dots[0] + k * (PORT ? 15 : 22) + (PORT ? 0 : 0), dots[1], PORT ? 5 : 7, 0, TAU);
          ctx2.fillStyle = v === 56 ? '#ffe14a' : v < 0 ? 'rgba(255,255,255,.16)' : col.light; ctx2.fill();
          ctx2.strokeStyle = 'rgba(255,255,255,.55)'; ctx2.lineWidth = 1.5; ctx2.stroke();
        }
        if (!PORT) text(ctx2, `${home}/4 home`, r.x + 98, r.y + 82, 14, 'rgba(255,255,255,.88)', 'left');
        if (D.place[p]) text(ctx2, D.place[p] + (['st', 'nd', 'rd'][D.place[p] - 1] || 'th'), r.x + r.w - (PORT ? 30 : 54), r.y + 18, 14, '#ffe14a', 'center', 'rgba(0,0,0,.4)');
        ctx2.restore();
        const sp = dieSpot(p), d = D.dice[p];
        const hot = st.myTurn && p === st.viewer && st.nd && st.nd.kind === 'roll';
        d.draw(ctx2, sp[0], sp[1], sp[2] * (d.rolling ? 1.28 : 1), { glow: hot ? T : 0, glowCol: '#fff', alpha: active || D.last[p] ? 1 : .35 });
        if (hot) text(ctx2, 'ROLL', sp[0], sp[1] + sp[2] * .88 + Math.sin(T * 8) * 1.5, PORT ? 10 : 13, '#fff', 'center', 'rgba(0,0,0,.5)');
        if (st.dl && p === D.turn) {
          const f = clamp01(st.dl / ((st.V.rules.timer || 1) * 1000));
          ctx2.strokeStyle = f < .25 ? '#ff5b4b' : '#fff'; ctx2.lineWidth = 4; ctx2.beginPath(); ctx2.arc(ax, ay, ar + 5, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx2.stroke();
        }
      }
    }
    function drawStatus(st) {
      const V = st.V; if (!V) return;
      const bar = PORT ? { x: 8, y: 526, w: 344, h: 58 } : { x: 620, y: 502, w: 272, h: 90 };
      ctx2.save();
      rr(ctx2, bar.x, bar.y, bar.w, bar.h, 14); ctx2.fillStyle = 'rgba(8,12,30,.55)'; ctx2.fill();
      let a = '', b = '';
      if (V.phase === 'over') { a = 'Game over'; }
      else if (st.nd && st.nd.p === st.viewer) {
        a = st.nd.kind === 'roll' ? (V.sixes ? 'Roll again!' : 'Your turn') : 'Pick a pawn';
        b = st.nd.kind === 'roll' ? 'Tap the dice or press Space' : 'Tap a glowing pawn · Tab · Enter';
      } else {
        const who = i => i === st.viewer ? 'You' : (st.names[i] || 'Player'), you = D.turn === st.viewer, rolling = D.dice[D.turn] && D.dice[D.turn].rolling;
        a = st.idle ? `${who(V.turn)} ${V.turn === st.viewer ? 'are' : 'is'} playing` : who(D.turn) + (rolling ? (you ? ' roll…' : ' rolls…') : '');
        b = st.online && st.nd && st.nd.p >= 0 && !st.cpu[st.nd.p] ? 'Waiting for their move' : '';
      }
      const c = LUDO_COLS[D.cols[D.turn]] || LUDO_COLS[0];
      ctx2.beginPath(); ctx2.arc(bar.x + 20, bar.y + bar.h / 2, 8, 0, TAU); ctx2.fillStyle = c.main; ctx2.fill(); ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 2; ctx2.stroke();
      text(ctx2, a, bar.x + 38, bar.y + (b ? bar.h * .36 : bar.h / 2), PORT ? 16 : 20, '#fff', 'left');
      if (b) text(ctx2, b, bar.x + 38, bar.y + bar.h * .72, PORT ? 11 : 13, 'rgba(255,255,255,.7)', 'left', null, 700);
      ctx2.restore();
    }
    function drawBack() {
      const g = ctx2.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, '#26306a'); g.addColorStop(.5, '#1b2352'); g.addColorStop(1, '#2b1f55');
      ctx2.fillStyle = g; ctx2.fillRect(0, 0, W, H);
      ctx2.globalAlpha = .06; ctx2.fillStyle = '#fff';
      for (let i = 0; i < 34; i++) { const x = (i * 97.3) % W, y = (i * 61.7) % H; ctx2.beginPath(); ctx2.arc(x, y, 14 + (i % 5) * 5, 0, TAU); ctx2.fill(); }
      ctx2.globalAlpha = 1;
    }
    function draw(ctx, t, dt, st) {
      ctx2 = ctx; T += dt;
      for (let i = D.later.length - 1; i >= 0; i--) if (T >= D.later[i].at) { const f = D.later[i].fn; D.later.splice(i, 1); f(); }
      D.dice.forEach(d => d.update(dt));
      for (let i = D.movers.length - 1; i >= 0; i--) {
        const m = D.movers[i], ms = (T - m.t0) * 1000, r = pathAt(m.path, ms);
        if (!m.spin && r.i !== m.seg) { m.seg = r.i; if (r.i > 0 || ms > 0) snd.hop(); }
        if (ms >= m.total) {
          D.pos[m.p][m.k] = m.to; D.movers.splice(i, 1);
          if (!m.spin && m.to >= 0 && m.to <= 50) snd.land();
        }
      }
      drawBack();
      if (!bg) drawBoard();
      ctx.drawImage(bg, bx - 6, by - 6, bs + 12, bs + 12);
      if (st.scene !== 'game') {
        for (let p = 0; p < 4; p++) for (let k = 0; k < 4; k++) { const xy = posXY(p, k, -1), q = P(xy[0], xy[1]); drawPawn(ctx, q[0], q[1] + cs * .1, cs * .4, LUDO_COLS[p].main); }
        fx.draw(ctx, dt);
        return;
      }
      drawPawns(st);
      fx.draw(ctx, dt);
      drawCards(st);
      drawStatus(st);
    }
    return {
      dims,
      resize(w, h, port, dpr) { W = w; H = h; PORT = port; DPR = dpr; layout(); drawBoard(); },
      reset, settle, event, draw,
      win() { fx.confetti(W, ['#e5322d', '#1fa646', '#f6bf10', '#1f6fe0', '#fff'], 120); },
      cursor(x, y) { return hit(x, y) != null; },
      pt(m) { if (m.t === 'roll') { const sp = dieSpot(app.viewer); return [sp[0], sp[1]]; } const it = (D.items || []).find(i => i.p === app.viewer && i.k === m.k && !i.mv); return it && it.q ? [it.q[0], it.q[1] - it.r * 1.1] : null; },
      pointer(x, y, type) {
        if (type !== 'down') return false;
        const h = hit(x, y);
        if (!h) return false;
        return app.act(h);
      },
      key(code) {
        const V = app.view(), nd = V && V.phase !== 'over' ? G_LUDO.need(V) : null;
        if (!nd || nd.p !== app.viewer || !app.idleNow()) return false;
        if (nd.kind === 'roll') { if (code === 'Space' || code === 'Enter') return app.act({ t: 'roll' }); return false; }
        if (nd.auto) return false;
        const m = nd.moves;
        if (code === 'Space' || code === 'Enter') return app.act(m[D.sel % m.length]);
        if (code === 'Tab' || code === 'ArrowRight' || code === 'ArrowDown') { D.sel = (D.sel + 1) % m.length; snd.tick(); return true; }
        if (code === 'ArrowLeft' || code === 'ArrowUp') { D.sel = (D.sel + m.length - 1) % m.length; snd.tick(); return true; }
        if (/^Digit[1-4]$/.test(code)) { const k = +code.slice(5) - 1; const mm = m.find(x => x.k === k); if (mm) return app.act(mm); const same = m.find(x => V.pos[nd.p][x.k] === V.pos[nd.p][k]); if (same) return app.act(same); }
        return false;
      },
    };
    function hit(x, y) {
      const V = app.view();
      if (!V || V.phase === 'over') return null;
      const nd = G_LUDO.need(V);
      if (!nd || nd.p !== app.viewer || !app.idleNow()) return null;
      if (nd.kind === 'roll') {
        const r = cardRect(app.viewer);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return nd.moves[0];
        const sp = dieSpot(app.viewer);
        if (Math.hypot(x - sp[0], y - sp[1]) < sp[2]) return nd.moves[0];
        return null;
      }
      if (nd.auto) return null;
      let best = null, bd = 1e9;
      for (const it of D.items || []) {
        if (!it.mine || !it.q) continue;
        const d = Math.hypot(x - it.q[0], y - (it.q[1] - it.r * 1.1));
        if (d < it.r * 1.9 && d < bd) { bd = d; best = it; }
      }
      if (!best) return null;
      const pos = V.pos[nd.p][best.k];
      return nd.moves.find(m => V.pos[nd.p][m.k] === pos) || null;
    }
  }

  const LUDO_HELP = `<p><b>Goal:</b> bring all four of your pawns around the board and into the centre home triangle before anyone else.</p>
<p><b>Rolling:</b> roll the dice on your turn. You need a <b>6</b> (or the rule you picked) to bring a pawn out of your base onto your coloured start square. A 6 also gives you another roll. Three sixes in a row cancel your turn.</p>
<p><b>Moving:</b> pawns travel clockwise round the outer track, then turn up your coloured home column. Choose which pawn moves by the number rolled. If you cannot move, the turn passes.</p>
<p><b>Capturing:</b> land exactly on an opponent's pawn to send it back to its base, and roll again. Pawns on a <b>star</b> or on any coloured start square are safe.</p>
<p><b>Home:</b> you need the exact number to land on the final home triangle (changeable in the rules). Reaching home gives another roll.</p>
<p><b>Keys:</b> <kbd>Space</kbd> roll or move, <kbd>Tab</kbd> or arrows choose a pawn, <kbd>1</kbd>-<kbd>4</kbd> pick a pawn.</p>`;
  const G_LUDO = {
    id: 'ludo', title: 'Ludo', tag: 'The classic race home. Roll a 6, capture, and get all four pawns to the centre.',
    minN: 2, maxN: 4, defN: 4, sizes: [2, 3, 4], diffs: ['Easy', 'Normal', 'Hard'], rotates: true,
    colors: LUDO_COLS, rulesDef: LUDO_RULES, help: LUDO_HELP,
    optSchema: [
      { k: 'leave', label: 'Leave base on', hint: 'Roll needed for a pawn to come out', vals: [['6', '6'], ['16', '1 or 6'], ['any', 'Any']] },
      { k: 'tri', label: 'Three sixes', hint: 'Third six in a row loses the turn', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'capB', label: 'Roll after capture', hint: '', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'homeB', label: 'Roll after home', hint: '', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'exact', label: 'Exact roll to finish', hint: 'Overshooting home is not allowed', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'safe', label: 'Safe stars', hint: 'Stars and start squares', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'blocks', label: 'Blocks', hint: 'Two same-colour pawns block the way', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'full', label: 'Play for places', hint: 'Keep playing after the first winner', vals: [[false, 'First'], [true, 'All']] },
      { k: 'auto', label: 'Auto-move', hint: 'Skip the choice when only one move', vals: [[false, 'Off'], [true, 'On']] }
    ],
    Engine: ludoEngine, need: ludoNeed, ai: ludoAi,
    auto: (s, nd, R) => nd.kind === 'roll' ? nd.moves[0] : ludoAi(s, nd, 'Normal', R),
    think: nd => nd.kind === 'roll' ? [350, 600] : [450, 800],
    endStat: (V, p) => V.pos[p].filter(v => v === 56).length + '/4 home',
    renderer: ludoRenderer
  };

  const TH_LUDO = { shadow: 'rgba(20,20,70,.35)', bg: '#1b2352', box: 'linear-gradient(#35407a,#222a5c)', accent: '#ffd84a', stroke: '#b6231a' };
  const fmtWins = v => v + (v === 1 ? ' win' : ' wins');
  const ICON_LUDO = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="10" width="44" height="44" rx="5"/><path d="M26 10v44M38 10v44M10 26h44M10 38h44"/><circle cx="32" cy="32" r="4"/></svg>';

  Ameplay.register({
    id: 'ludo', title: 'Ludo', category: 'Board', tint: '#e5322d',
    blurb: 'Roll a 6, race four pawns round the cross-shaped board and capture your rivals. 2 to 4 players.',
    help: 'Tap the dice to roll · tap a glowing pawn to move · <kbd>Space</kbd> roll or move · <kbd>Tab</kbd> next pawn',
    width: 900, format: fmtWins, icon: ICON_LUDO,
    _t: { ludoEngine, ludoNeed, ludoAi, ludoLegal, LUDO_RULES, LR, G_LUDO },
    css: baseCss('ludo', TH_LUDO),
    mount: mountGame(G_LUDO)
  });

  const CF = 'Nunito, Arial Rounded MT Bold, Arial, sans-serif';
  const coverPawn = (x, y, c, d) => `<g transform="translate(${x} ${y})"><ellipse cy="9" rx="9" ry="3" fill="#000" opacity=".3"/><path d="M-8 8C-8 2-3 2-3-8h6C3 2 8 2 8 8Z" fill="${c}" stroke="${d}" stroke-width="1.5"/><circle cy="-12" r="6.5" fill="${c}" stroke="${d}" stroke-width="1.5"/></g>`;
  const coverDie = (x, y, r, sz, pips) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" rx="${sz * .2}" fill="#000" opacity=".3" transform="translate(4 6)"/><rect x="${-sz / 2}" y="${-sz / 2}" width="${sz}" height="${sz}" rx="${sz * .2}" fill="#fbfaf5" stroke="#c9c6b8" stroke-width="2"/><g fill="#1d1f2a">${pips.map(q => `<circle cx="${q[0] * sz * .27}" cy="${q[1] * sz * .27}" r="${sz * .09}"/>`).join('')}</g></g>`;
  const P5 = [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]];
  Ameplay.covers['ludo'] = (() => {
    const col = ['#e5322d', '#1fa646', '#f6bf10', '#1f6fe0'], bx = 88, by = 8, u = 19.2;
    let s = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ldc-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d3a7d"/><stop offset="1" stop-color="#171d44"/></linearGradient></defs><rect width="400" height="300" fill="url(#ldc-g)"/>`;
    s += `<rect x="${bx - 5}" y="${by - 5}" width="${u * 15 + 10}" height="${u * 15 + 10}" rx="10" fill="#5a3418"/><rect x="${bx}" y="${by}" width="${u * 15}" height="${u * 15}" rx="5" fill="#fbf6e9"/>`;
    [[0, 0], [9, 0], [9, 9], [0, 9]].forEach((b, i) => {
      s += `<rect x="${bx + b[0] * u}" y="${by + b[1] * u}" width="${6 * u}" height="${6 * u}" fill="${col[i]}"/><rect x="${bx + (b[0] + .9) * u}" y="${by + (b[1] + .9) * u}" width="${4.2 * u}" height="${4.2 * u}" rx="6" fill="#fff"/>`;
      [[1.95, 1.95], [1.95, 4.05], [4.05, 1.95], [4.05, 4.05]].forEach(q => { s += `<circle cx="${bx + (b[0] + q[0]) * u}" cy="${by + (b[1] + q[1]) * u}" r="${u * .55}" fill="${col[i]}" opacity=".85"/>`; });
    });
    s += `<g fill="#fffefa" stroke="#b9b3a2" stroke-width=".8">`;
    for (let i = 0; i < 6; i++) for (const [x, y] of [[6, i], [7, i], [8, i], [6, 9 + i], [7, 9 + i], [8, 9 + i], [i, 6], [i, 7], [i, 8], [9 + i, 6], [9 + i, 7], [9 + i, 8]]) s += `<rect x="${bx + x * u}" y="${by + y * u}" width="${u}" height="${u}"/>`;
    s += `</g>`;
    for (let i = 1; i <= 5; i++) s += `<rect x="${bx + i * u}" y="${by + 7 * u}" width="${u}" height="${u}" fill="${col[0]}"/><rect x="${bx + 7 * u}" y="${by + i * u}" width="${u}" height="${u}" fill="${col[1]}"/><rect x="${bx + (14 - i) * u}" y="${by + 7 * u}" width="${u}" height="${u}" fill="${col[2]}"/><rect x="${bx + 7 * u}" y="${by + (14 - i) * u}" width="${u}" height="${u}" fill="${col[3]}"/>`;
    const tri = (a, b, c, f) => `<path d="M${bx + a[0] * u} ${by + a[1] * u}L${bx + b[0] * u} ${by + b[1] * u}L${bx + c[0] * u} ${by + c[1] * u}Z" fill="${f}"/>`;
    const m = [7.5, 7.5];
    s += tri([6, 6], [6, 9], m, col[0]) + tri([6, 6], [9, 6], m, col[1]) + tri([9, 6], [9, 9], m, col[2]) + tri([6, 9], [9, 9], m, col[3]);
    s += coverPawn(bx + 3.5 * u, by + 6.7 * u, col[0], '#7a0f0a') + coverPawn(bx + 9.4 * u, by + 11.2 * u, col[3], '#0b2f73');
    s += coverDie(335, 220, -12, 68, P5);
    s += `<text x="44" y="262" font-family="${CF}" font-weight="900" font-size="44" fill="#ffd84a" stroke="#7a1a10" stroke-width="7" paint-order="stroke" text-anchor="middle" transform="rotate(-8 44 262)">Ludo</text></svg>`;
    return s;
  })();
})();
