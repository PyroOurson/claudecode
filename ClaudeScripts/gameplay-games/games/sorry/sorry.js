(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FONT = 'Nunito, "Arial Rounded MT Bold", system-ui, sans-serif';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const rint = (R, k) => Math.floor(R() * k);
  const shuffle = (R, a) => { for (let i = a.length - 1; i > 0; i--) { const j = rint(R, i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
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

  const SORRY_COLS = [
    { name: 'Red', main: '#e0392f', dark: '#8c1912', light: '#ff8a7e', soft: '#ffd8d2' },
    { name: 'Blue', main: '#2870d8', dark: '#133f8a', light: '#7fb2ff', soft: '#d2e4ff' },
    { name: 'Yellow', main: '#f3c010', dark: '#a37800', light: '#ffe56e', soft: '#fff2b8' },
    { name: 'Green', main: '#27a24a', dark: '#106a2a', light: '#80de96', soft: '#d3f3dc' }
  ];
  const SORRY_RULES = { extra2: true, slides: true, split7: true, start1: false, auto: true, timer: 0 };
  const SCOLS_N = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
  const S_DECK = [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 7, 7, 7, 7, 8, 8, 8, 8, 10, 10, 10, 10, 11, 11, 11, 11, 12, 12, 12, 12, 0, 0, 0, 0];
  const S_FREQ = { 1: 5, 2: 4, 3: 4, 4: 4, 5: 4, 7: 4, 8: 4, 10: 4, 11: 4, 12: 4, 0: 4 };
  const S_TEXT = {
    1: 'Move a pawn from Start, or move a pawn 1 space forward',
    2: 'Move a pawn from Start, or 2 spaces forward. Then draw again',
    3: 'Move a pawn 3 spaces forward',
    4: 'Move a pawn 4 spaces backward',
    5: 'Move a pawn 5 spaces forward',
    7: 'Move one pawn 7 spaces forward, or split the 7 between two pawns',
    8: 'Move a pawn 8 spaces forward',
    10: 'Move a pawn 10 spaces forward, or 1 space backward',
    11: 'Move 11 spaces forward, or swap places with an opponent',
    12: 'Move a pawn 12 spaces forward',
    0: 'Take a pawn from Start and bump an opponent'
  };
  const sEntry = c => 15 * c + 2, sExit = c => 15 * c + 4;
  function sFwd(c, pos, n) {
    if (pos < 0 || pos === 200) return null;
    if (pos >= 100) { const j = pos - 100 + n; return j <= 5 ? 100 + j : j === 6 ? 200 : null; }
    const d = (sEntry(c) - pos + 60) % 60;
    if (n <= d) return (pos + n) % 60;
    const m = n - d;
    return m <= 5 ? 100 + m : m === 6 ? 200 : null;
  }
  function sBack(c, pos, n) {
    if (pos < 0 || pos === 200) return null;
    if (pos >= 100) { const j = pos - 100 - n; return j >= 1 ? 100 + j : (sEntry(c) + j + 60) % 60; }
    return (pos - n + 60) % 60;
  }
  function sSlideAt(pos) {
    for (let c = 0; c < 4; c++) { const b = 15 * c; if (pos === b + 1) return { c, end: b + 4 }; if (pos === b + 9) return { c, end: b + 13 }; }
    return null;
  }
  function sProg(c, pos) {
    if (pos < 0) return -6;
    if (pos === 200) return 70;
    if (pos >= 100) return 58 + pos - 100;
    return 64 - ((sEntry(c) - pos + 60) % 60 + 6);
  }
  function sFwOk(s, p, k, n) {
    const c = s.cols[p], from = s.pos[p][k];
    const to = sFwd(c, from, n);
    if (to == null) return null;
    if (to !== 200 && s.pos[p].includes(to)) return null;
    return to;
  }
  function sMoves(s) {
    if (s.phase === 'draw' || s.phase === 'over') return [];
    const p = s.turn, c = s.cols[p], pos = s.pos[p], card = s.card, out = [];
    const fw = n => { for (let k = 0; k < 4; k++) { const to = sFwOk(s, p, k, n); if (to != null) out.push({ t: 'fwd', k, n, to }); } };
    const bk = n => {
      for (let k = 0; k < 4; k++) {
        const to = sBack(c, pos[k], n);
        if (to == null || pos.includes(to)) continue;
        out.push({ t: 'back', k, n, to });
      }
    };
    if (s.phase === 'split') {
      for (let k = 0; k < 4; k++) { if (k === s.splitK) continue; const to = sFwOk(s, p, k, s.rem); if (to != null) out.push({ t: 'fwd', k, n: s.rem, to }); }
      return out;
    }
    const sk = pos.indexOf(-1);
    if (card === 1 || card === 2) {
      if (sk >= 0 && !pos.includes(sExit(c))) out.push({ t: 'out', k: sk, to: sExit(c) });
      fw(card);
    } else if (card === 3 || card === 5 || card === 8 || card === 12) fw(card);
    else if (card === 4) bk(4);
    else if (card === 10) { fw(10); bk(1); }
    else if (card === 7) {
      fw(7);
      if (s.rules.split7) {
        for (let k = 0; k < 4; k++) for (let n = 1; n <= 6; n++) {
          const to = sFwOk(s, p, k, n);
          if (to == null) continue;
          const c2 = clone(s); c2.phase = 'split'; c2.rem = 7 - n; c2.splitK = k;
          sApply(c2, p, { t: 'fwd', k, n, to }, () => {});
          let ok = false;
          for (let k2 = 0; k2 < 4 && !ok; k2++) if (k2 !== k && sFwOk(c2, p, k2, 7 - n) != null) ok = true;
          if (ok) out.push({ t: 'fwd', k, n, to });
        }
      }
    } else if (card === 11) {
      fw(11);
      const hasF = out.length > 0;
      for (let k = 0; k < 4; k++) {
        if (pos[k] < 0 || pos[k] >= 60) continue;
        for (let q = 0; q < s.n; q++) { if (q === p) continue; for (let j = 0; j < 4; j++) { const y = s.pos[q][j]; if (y >= 0 && y < 60) out.push({ t: 'swap', k, q, j, to: y }); } }
      }
      if (!hasF && out.length) out.push({ t: 'pass' });
    } else if (card === 0) {
      if (sk >= 0) for (let q = 0; q < s.n; q++) { if (q === p) continue; for (let j = 0; j < 4; j++) { const y = s.pos[q][j]; if (y >= 0 && y < 60) out.push({ t: 'sorry', k: sk, q, j, to: y }); } }
    }
    return out;
  }
  function sApply(s, p, a, E) {
    const c = s.cols[p];
    if (a.t === 'pass') { E({ k: 'pass', p }); return; }
    const k = a.k, from = s.pos[p][k];
    const bump = (q, j, x) => { s.pos[q][j] = -1; E({ k: 'bump', p: q, pawn: j, from: x, by: p }); };
    if (a.t === 'out') { s.pos[p][k] = a.to; E({ k: 'out', p, pawn: k, to: a.to }); }
    else if (a.t === 'fwd' || a.t === 'back') { s.pos[p][k] = a.to; E({ k: 'move', p, pawn: k, from, to: a.to, n: a.n, dir: a.t === 'fwd' ? 1 : -1 }); }
    else if (a.t === 'swap') { const b = s.pos[a.q][a.j]; s.pos[a.q][a.j] = from; s.pos[p][k] = b; E({ k: 'swap', p, pawn: k, q: a.q, j: a.j, a: from, b }); }
    else if (a.t === 'sorry') { const b = s.pos[a.q][a.j]; s.pos[p][k] = b; E({ k: 'sorry', p, pawn: k, q: a.q, j: a.j, to: b, from: -1 }); s.pos[a.q][a.j] = -1; E({ k: 'bump', p: a.q, pawn: a.j, from: b, by: p, quiet: true }); }
    const slide = (q0, j0) => {
      const x = s.pos[q0][j0], sl = x >= 0 && x < 60 && s.rules.slides ? sSlideAt(x) : null;
      if (!sl || sl.c === s.cols[q0]) return;
      const hits = [];
      for (let i = 1; i <= (sl.end - x + 60) % 60; i++) {
        const y = (x + i) % 60;
        for (let q = 0; q < s.n; q++) for (let j = 0; j < 4; j++) if (!(q === q0 && j === j0) && s.pos[q][j] === y) { s.pos[q][j] = -1; hits.push({ q, j, at: y, i }); }
      }
      s.pos[q0][j0] = sl.end;
      E({ k: 'slide', p: q0, pawn: j0, from: x, to: sl.end, hits, col: sl.c });
    };
    const x = s.pos[p][k];
    if (x >= 0 && x < 60 && a.t !== 'sorry' && a.t !== 'swap') for (let q = 0; q < s.n; q++) for (let j = 0; j < 4; j++) if (!(q === p && j === k) && s.pos[q][j] === x) bump(q, j, x);
    slide(p, k);
    if (a.t === 'swap') slide(a.q, a.j);
    if (s.pos[p][k] === 200) E({ k: 'home', p, pawn: k });
  }
  function sorryEngine(o) {
    const R = o.rnd || Math.random, n = o.n, rules = Object.assign({}, SORRY_RULES, o.rules);
    const s = { n, cols: SCOLS_N[n].slice(), rules, pos: Array.from({ length: n }, () => [-1, -1, -1, -1]), turn: 0, phase: 'draw', card: -1, top: -1, rem: 0, splitK: -1, deck: shuffle(R, S_DECK.slice()), disc: [], deckN: 45, order: [], tid: 0, draws: 0 };
    if (rules.start1) for (let p = 0; p < n; p++) s.pos[p][0] = sExit(s.cols[p]);
    let ev = [];
    const E = e => ev.push(e);
    const next = (p, extra) => {
      s.tid++;
      if (extra) { s.phase = 'draw'; E({ k: 'again', p }); E({ k: 'turn', p, extra: true }); }
      else { s.turn = (p + 1) % n; s.phase = 'draw'; E({ k: 'turn', p: s.turn }); }
    };
    const finish = p => {
      if (s.pos[p].every(v => v === 200)) {
        s.order.push(p);
        const rest = [...Array(n).keys()].filter(q => q !== p).sort((a, b) => s.pos[b].reduce((x, v) => x + sProg(s.cols[b], v), 0) - s.pos[a].reduce((x, v) => x + sProg(s.cols[a], v), 0));
        s.order.push(...rest); s.phase = 'over'; s.tid++;
        E({ k: 'end', order: s.order.slice() });
        return;
      }
      next(p, s.card === 2 && rules.extra2);
    };
    const draw = p => {
      if (!s.deck.length) { s.deck = shuffle(R, s.disc.slice(0, -1)); s.disc = s.disc.slice(-1); E({ k: 'shuffle' }); if (!s.deck.length) s.deck = shuffle(R, S_DECK.slice()); }
      const card = s.deck.pop();
      s.disc.push(card); s.card = card; s.top = card; s.deckN = s.deck.length; s.draws++;
      E({ k: 'card', p, card, deckN: s.deckN });
      s.phase = 'play';
      if (!sMoves(s).length) { E({ k: 'nomove', p, card }); finish(p); }
      else s.tid++;
    };
    return {
      s, take() { const e = ev; ev = []; return e; },
      view() { const v = clone(Object.assign({}, s, { deck: [], disc: [] })); return v; },
      start() { s.tid++; E({ k: 'turn', p: 0, first: true }); },
      act(p, a) {
        if (s.phase === 'over' || p !== s.turn || !a) return false;
        if (s.phase === 'draw') { if (a.t !== 'draw') return false; draw(p); return true; }
        const m = sMoves(s).find(x => same(x, a));
        if (!m) return false;
        const wasSplit = s.phase === 'split';
        sApply(s, p, m, E);
        if (!wasSplit && s.card === 7 && m.t === 'fwd' && m.n < 7) { s.phase = 'split'; s.rem = 7 - m.n; s.splitK = m.k; s.tid++; return true; }
        s.phase = 'play'; s.rem = 0; s.splitK = -1;
        finish(p);
        return true;
      }
    };
  }
  let sNeedKey = '', sNeedVal = null;
  function sorryNeed(s) {
    if (s.phase === 'over') return { p: -1 };
    if (s.phase === 'draw') return { p: s.turn, kind: 'draw', moves: [{ t: 'draw' }] };
    const key = s.tid + '|' + s.phase + '|' + s.turn + '|' + s.card + '|' + s.rem + '|' + s.splitK + '|' + s.rules.auto + s.rules.split7 + s.rules.slides + '|' + JSON.stringify(s.pos);
    if (key === sNeedKey) return sNeedVal;
    const moves = sMoves(s);
    sNeedKey = key; sNeedVal = { p: s.turn, kind: s.phase === 'split' ? 'split' : 'move', moves, auto: !!s.rules.auto && moves.length === 1 };
    return sNeedVal;
  }
  function sorryLeft(s) {
    const fr = Object.assign({}, S_FREQ);
    let n = 45;
    for (const c of s.disc || []) if (fr[c] > 0) { fr[c]--; n--; }
    return n > 0 ? { fr, n } : { fr: S_FREQ, n: 45 };
  }
  function sorryEval(s, p, hard, left) {
    let v = 0;
    const N = left ? (left.n + 45) / 2 : 45, cnt = x => left ? ((left.fr[x] || 0) + (S_FREQ[x] || 0)) / 2 : S_FREQ[x] || 0;
    for (let q = 0; q < s.n; q++) {
      const w = q === p ? 1 : -.78 / Math.max(1, s.n - 1) * (s.n > 2 ? 1.6 : 1);
      for (const pos of s.pos[q]) {
        let g = sProg(s.cols[q], pos);
        if (pos >= 100 && pos < 200) g += 3;
        v += g * w;
        if (q === p && hard && pos >= 0 && pos < 60) {
          let risk = 0;
          for (let o = 0; o < s.n; o++) {
            if (o === p) continue;
            for (const y of s.pos[o]) {
              if (y < 0 || y >= 60) continue;
              const d = (pos - y + 60) % 60;
              if (d > 0 && d <= 12) risk += cnt(d) / N;
              const e = (y - pos + 60) % 60;
              if (e === 4) risk += cnt(4) / N; if (e === 1) risk += cnt(10) / N * .5;
              risk += cnt(11) / N * .35;
            }
            if (s.pos[o].includes(-1)) risk += cnt(0) / N;
          }
          v -= Math.min(1, risk) * (g + 8) * .6;
        }
      }
    }
    return v;
  }
  function sorryAi(s, nd, diff, R) {
    if (nd.kind === 'draw') return nd.moves[0];
    const mv = nd.moves, p = nd.p;
    if (mv.length === 1) return mv[0];
    if (diff === 'Easy' && R() < .55) return mv[rint(R, mv.length)];
    let best = null, bs = -1e9;
    const top = diff === 'Hardest', left = top ? sorryLeft(s) : null;
    for (const m of mv) {
      const c = clone(s), ev = [];
      sApply(c, p, m, e => ev.push(e));
      let sc = sorryEval(c, p, top || diff === 'Hard', left);
      if (m.t === 'pass') sc -= .1;
      if (s.card === 7 && m.n < 7) sc += .2;
      if (diff === 'Normal') sc += R() * 3;
      else if (diff === 'Easy') sc += R() * 12;
      if (sc > bs) { bs = sc; best = m; }
    }
    return best || mv[0];
  }

  const SCARD_COL = { 1: '#e0392f', 2: '#e8742a', 3: '#c99700', 4: '#2fa24c', 5: '#13969b', 7: '#2870d8', 8: '#5a49d1', 10: '#9a3fc4', 11: '#d63f8b', 12: '#6a4a2a', 0: '#222637' };
  const SDIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const SIN = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  const SORG = [[0, 0], [15, 0], [15, 15], [0, 15]];
  const sRing = pos => { const c = Math.floor(pos / 15), j = pos % 15; return [SORG[c][0] + SDIR[c][0] * j, SORG[c][1] + SDIR[c][1] * j]; };
  const sSafe = (c, i) => { const b = sRing(15 * c + 2); return [b[0] + SIN[c][0] * i, b[1] + SIN[c][1] * i]; };
  const sStartC = c => { const b = sRing(15 * c + 4); return [b[0] + .5 + SIN[c][0] * 2, b[1] + .5 + SIN[c][1] * 2]; };
  const sHomeC = c => { const h = sSafe(c, 6); return [h[0] + .5, h[1] + .5]; };
  const SSLOT = [[-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]];
  const SHSLOT = [[-.34, -.3], [.34, -.3], [-.34, .34], [.34, .34]];
  const sCardName = v => v === 0 ? 'Sorry!' : String(v);

  function sorryRenderer(app) {
    const snd = app.snd, fx = makeFx();
    let W = 900, H = 600, PORT = false, DPR = 1, bs = 584, bx = 10, by = 8, cs = 36.5, rotK = 0, bg = null, T = 0, ctx2 = null;
    const D = { pos: [], movers: [], later: [], n: 0, cols: [], top: -1, deckN: 45, flip: null, last: [], turn: 0, sel: -1, mi: 0, kb: false, items: [], over: false, place: [], tx: [], pass: null };
    const later = (ms, fn) => D.later.push({ at: T + ms / 1000, fn });
    const clamp01 = v => clamp(v, 0, 1);
    const colOf = p => SORRY_COLS[D.cols[p]];

    function rot(x, y) {
      for (let i = 0; i < rotK; i++) { const t = x; x = 16 - y; y = t; }
      return [x, y];
    }
    const P = (x, y) => { const r = rot(x, y); return [bx + r[0] * cs, by + r[1] * cs]; };
    function posXY(p, k, pos) {
      const c = D.cols[p];
      if (pos < 0) { const s = sStartC(c), o = SSLOT[k]; return [s[0] + o[0], s[1] + o[1]]; }
      if (pos < 60) { const r = sRing(pos); return [r[0] + .5, r[1] + .5]; }
      if (pos >= 100 && pos < 200) { const r = sSafe(c, pos - 100); return [r[0] + .5, r[1] + .5]; }
      const h = sHomeC(c), o = SHSLOT[k];
      return [h[0] + o[0], h[1] + o[1]];
    }
    function dims(port) { return port ? [360, 590] : [900, 600]; }
    function layout() {
      if (PORT) { bs = 344; bx = 8; by = 110; } else { bs = 560; bx = 48; by = 20; }
      cs = bs / 16;
    }
    function cardRect(p) {
      if (!PORT) return { x: 620, y: 30 + p * 116, w: 272, h: 108 };
      const s = (D.cols[p] + rotK) % 4, top = s < 2;
      return { x: s === 0 || s === 3 ? 8 : 182, y: top ? 46 : by + bs + 4, w: 170, h: 60 };
    }
    const deckC = () => [bx + 6.75 * cs, by + 8.7 * cs], discC = () => [bx + 9.45 * cs, by + 8.7 * cs];
    const cardWH = () => [cs * 2.5, cs * 3.5];

    function drawBoard() {
      const S = bs, pad = 6, U = S / 16;
      bg = document.createElement('canvas'); bg.width = Math.round((S + pad * 2) * DPR); bg.height = Math.round((S + pad * 2) * DPR);
      const c = bg.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
      c.translate(pad, pad);
      c.save(); c.translate(S / 2, S / 2); c.rotate(rotK * Math.PI / 2); c.translate(-S / 2, -S / 2);
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 4;
      const fg = c.createLinearGradient(0, 0, S, S); fg.addColorStop(0, '#2d3a63'); fg.addColorStop(1, '#161c38');
      rr(c, -pad, -pad, S + pad * 2, S + pad * 2, 16); c.fillStyle = fg; c.fill(); c.shadowColor = 'transparent';
      const sg = c.createLinearGradient(0, 0, S, S); sg.addColorStop(0, '#f7f3e6'); sg.addColorStop(1, '#e6e9ee');
      rr(c, 0, 0, S, S, 10); c.fillStyle = sg; c.fill();
      c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1;
      for (let i = 1; i < 16; i++) { c.beginPath(); c.moveTo(i * U, U); c.lineTo(i * U, S - U); c.moveTo(U, i * U); c.lineTo(S - U, i * U); c.stroke(); }
      c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(U * 1.5, U * 1.5, S - U * 3, S - U * 3);
      c.strokeStyle = '#a9a28d'; c.lineWidth = 1.2;
      for (let pos = 0; pos < 60; pos++) {
        const [x, y] = sRing(pos);
        c.fillStyle = '#fffdf6'; c.fillRect(x * U, y * U, U, U); c.strokeRect(x * U, y * U, U, U);
      }
      for (let k = 0; k < 4; k++) {
        const col = SORRY_COLS[k], d = SDIR[k];
        for (const [a, b] of [[1, 4], [9, 13]]) {
          for (let j = a; j <= b; j++) {
            const [x, y] = sRing(15 * k + j);
            c.fillStyle = rgba(col.main, .22); c.fillRect(x * U, y * U, U, U); c.strokeRect(x * U, y * U, U, U);
          }
          const p0 = sRing(15 * k + a), p1 = sRing(15 * k + b);
          const x0 = (p0[0] + .5) * U, y0 = (p0[1] + .5) * U, x1 = (p1[0] + .5) * U, y1 = (p1[1] + .5) * U;
          c.strokeStyle = col.main; c.lineWidth = U * .22; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x0 + d[0] * U * .2, y0 + d[1] * U * .2); c.lineTo(x1, y1); c.stroke();
          c.save(); c.translate(x0, y0); c.rotate(Math.atan2(d[1], d[0]));
          c.fillStyle = col.main; c.beginPath(); c.moveTo(U * .36, 0); c.lineTo(-U * .26, -U * .36); c.lineTo(-U * .26, U * .36); c.closePath(); c.fill();
          c.restore();
          c.fillStyle = col.main; c.beginPath(); c.arc(x1, y1, U * .26, 0, TAU); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(x1, y1, U * .1, 0, TAU); c.fill();
          c.strokeStyle = '#a9a28d'; c.lineWidth = 1.2;
        }
      }
      for (let k = 0; k < 4; k++) {
        const col = SORRY_COLS[k];
        for (let i = 1; i <= 5; i++) {
          const [x, y] = sSafe(k, i);
          const g = c.createLinearGradient(x * U, y * U, (x + 1) * U, (y + 1) * U); g.addColorStop(0, col.light); g.addColorStop(1, col.main);
          c.fillStyle = g; c.fillRect(x * U, y * U, U, U); c.strokeStyle = col.dark; c.lineWidth = 1.5; c.strokeRect(x * U, y * U, U, U);
        }
        const hc = sHomeC(k), sc = sStartC(k);
        const hg = c.createRadialGradient(hc[0] * U - U * .2, hc[1] * U - U * .2, U * .1, hc[0] * U, hc[1] * U, U * 1.05);
        hg.addColorStop(0, col.light); hg.addColorStop(1, col.dark);
        c.fillStyle = hg; c.beginPath(); c.arc(hc[0] * U, hc[1] * U, U * .98, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
        c.fillStyle = col.soft; c.beginPath(); c.arc(hc[0] * U, hc[1] * U, U * .72, 0, TAU); c.fill();
        const sg2 = c.createRadialGradient(sc[0] * U - U * .3, sc[1] * U - U * .3, U * .1, sc[0] * U, sc[1] * U, U * 1.2);
        sg2.addColorStop(0, '#fff'); sg2.addColorStop(1, col.soft);
        c.fillStyle = sg2; c.beginPath(); c.arc(sc[0] * U, sc[1] * U, U * 1.12, 0, TAU); c.fill();
        c.strokeStyle = col.main; c.lineWidth = 4; c.stroke();
      }
      c.restore();
    }

    function reset(V) {
      D.movers.length = 0; D.later.length = 0; fx.clear(); D.over = false; D.place = []; D.flip = null; D.sel = -1; D.mi = 0; D.kb = false;
      if (!V) { D.n = 4; D.cols = [0, 1, 2, 3]; D.pos = [0, 1, 2, 3].map(() => [-1, -1, -1, -1]); D.top = -1; D.deckN = 45; D.last = [-1, -1, -1, -1]; rotK = 0; if (bg) drawBoard(); return; }
      D.n = V.n; D.cols = V.cols.slice(); D.pos = V.pos.map(a => a.slice());
      D.top = V.top; D.deckN = V.deckN; D.last = V.pos.map(() => -1); D.turn = V.turn;
      if (V.top >= 0) D.last[V.turn] = V.top;
      const vc = V.cols[Math.min(app.viewer, V.n - 1)] || 0;
      rotK = app.opt.rot ? (2 - vc + 4) % 4 : 0;
      if (bg) drawBoard();
    }
    function settle(V) {
      if (!V || D.movers.length || D.later.length || D.flip) return;
      for (let p = 0; p < V.n; p++) for (let k = 0; k < 4; k++) D.pos[p][k] = V.pos[p][k];
      D.turn = V.turn; D.top = V.top; D.deckN = V.deckN;
    }
    function stepPath(c, from, to, dir) {
      const out = [from]; let p = from, g = 0;
      while (p !== to && g++ < 80) { p = dir > 0 ? sFwd(c, p, 1) : sBack(c, p, 1); if (p == null) break; out.push(p); }
      return out;
    }
    function addMover(p, k, path, to, extra) {
      const m = Object.assign({ p, k, path, t0: T, total: pathLen(path), to, seg: -1 }, extra || {});
      D.movers.push(m); return m;
    }
    function arc(a, b, dur, h, spin) {
      return { segs: [{ fn: u => { const e = easeInOut(u); return { x: lerp(a[0], b[0], e), y: lerp(a[1], b[1], e), z: Math.sin(u * Math.PI) * h, sx: 1, sy: 1 }; }, dur, x1: b[0], y1: b[1] }] };
    }
    function bumpMover(q, j, from, by, quiet) {
      const a = posXY(q, j, from), b = posXY(q, j, -1), pt = P(a[0], a[1]);
      fx.burst(pt[0], pt[1] - cs * .4, [colOf(by).main, '#fff', '#ffe14a'], 16, 180); fx.ring(pt[0], pt[1] - 4, '#fff', cs * 1.1);
      snd.bump();
      return addMover(q, j, arc(a, b, 640, 3.2), -1, { spin: true });
    }
    function event(e) {
      if (e.k === 'turn') { D.turn = e.p; D.sel = -1; D.mi = 0; return 120; }
      if (e.k === 'card') {
        D.flip = { v: e.card, t0: T, ms: 620 }; D.deckN = e.deckN; D.last[e.p] = e.card; D.turn = e.p;
        snd.card(); later(520, () => snd.card());
        return 700;
      }
      if (e.k === 'shuffle') { snd.card(); later(120, () => snd.card()); later(240, () => snd.card()); const d = deckC(); fx.text(d[0], d[1] + cs * 1.9, 'Shuffling', '#fff', 16); return 520; }
      if (e.k === 'nomove') { const d = discC(); fx.text(d[0], d[1] + cs * 1.9, 'No move', '#fff', 18); snd.bad(); return 950; }
      if (e.k === 'again') { const d = discC(); fx.text(d[0], d[1] + cs * 1.9, 'Draw again!', '#ffe14a', 18); snd.good(); return 600; }
      if (e.k === 'pass') { const d = discC(); fx.text(d[0], d[1] + cs * 1.9, 'Pass', '#fff', 17); return 400; }
      if (e.k === 'out') {
        const a = posXY(e.p, e.pawn, -1), b = posXY(e.p, e.pawn, e.to);
        addMover(e.p, e.pawn, hopPath([{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }], 380, 1.3, easeInOut), e.to);
        return 450;
      }
      if (e.k === 'move') {
        const c = D.cols[e.p], ps = stepPath(c, e.from, e.to, e.dir);
        const pts = ps.map(q => { const a = posXY(e.p, e.pawn, q); return { x: a[0], y: a[1] }; });
        const steps = pts.length - 1, dur = steps > 8 ? 95 : steps > 4 ? 125 : 160;
        const path = hopPath(pts, dur, .55);
        addMover(e.p, e.pawn, path, e.to);
        return pathLen(path) + 60;
      }
      if (e.k === 'sorry') {
        const a = posXY(e.p, e.pawn, -1), b = posXY(e.p, e.pawn, e.to);
        fx.text(P(a[0], a[1])[0], P(a[0], a[1])[1] - cs * 1.4, 'Sorry!', '#ff5b4b', 22);
        addMover(e.p, e.pawn, arc(a, b, 780, 2.2), e.to);
        return 860;
      }
      if (e.k === 'swap') {
        const a = posXY(e.p, e.pawn, e.a), b = posXY(e.p, e.pawn, e.b);
        addMover(e.p, e.pawn, arc(a, b, 760, 1.6), e.b);
        addMover(e.q, e.j, arc(b, a, 760, 1.0), e.a);
        snd.swap(); later(700, () => { const q = P(a[0], a[1]), r = P(b[0], b[1]); fx.ring(q[0], q[1], '#fff', cs); fx.ring(r[0], r[1], '#fff', cs); });
        return 840;
      }
      if (e.k === 'bump') {
        if (e.quiet) { later(700, () => bumpMover(e.p, e.pawn, e.from, e.by)); return 1320; }
        bumpMover(e.p, e.pawn, e.from, e.by);
        return 700;
      }
      if (e.k === 'slide') {
        const c = D.cols[e.p], pts = [];
        for (let q = e.from, g = 0; g < 20; g++) { const a = posXY(e.p, e.pawn, q); pts.push([a[0], a[1]]); if (q === e.to) break; q = (q + 1) % 60; }
        const steps = pts.length - 1, per = 80, dur = Math.max(260, steps * per);
        const path = { segs: [{ fn: u => { const f = u * steps, i = Math.min(steps - 1, Math.floor(f)), t = f - i; return { x: lerp(pts[i][0], pts[i + 1][0], t), y: lerp(pts[i][1], pts[i + 1][1], t), z: Math.sin(u * Math.PI) * .45, sx: 1, sy: 1 }; }, dur, x1: pts[steps][0], y1: pts[steps][1] }] };
        addMover(e.p, e.pawn, path, e.to);
        snd.slide();
        for (const h of e.hits) later(h.i * per - 10, () => bumpMover(h.q, h.j, h.at, e.p));
        return dur + (e.hits.length ? 720 : 120);
      }
      if (e.k === 'home') {
        const a = posXY(e.p, e.pawn, 200), q = P(a[0], a[1]), c = colOf(e.p);
        later(10, () => { fx.burst(q[0], q[1], [c.main, c.light, '#fff', '#ffe14a'], 26, 220, 1); fx.ring(q[0], q[1], '#ffe14a', cs * 1.6); snd.home(); });
        return 520;
      }
      if (e.k === 'end') { D.over = true; e.order.forEach((p, i) => { D.place[p] = i + 1; }); return 300; }
      return 0;
    }

    function moverFor(p, k) { return D.movers.find(m => m.p === p && m.k === k); }
    function moveKey(V, nd) {
      const set = new Set();
      if (!nd || nd.p !== app.viewer) return set;
      for (const m of nd.moves) if (m.k != null) set.add(m.k);
      return set;
    }
    function movePt(nd, m) {
      if (m.to == null) return null;
      const who = m.t === 'swap' || m.t === 'sorry' ? m.q : nd.p, k = m.t === 'swap' || m.t === 'sorry' ? m.j : m.k;
      const xy = posXY(who, k, m.to);
      return P(xy[0], xy[1]);
    }
    function drawPawns(st) {
      const items = [], V = st.V, nd = st.nd, me = st.viewer;
      for (let p = 0; p < D.n; p++) for (let k = 0; k < 4; k++) {
        if (moverFor(p, k)) continue;
        const pos = D.pos[p][k], xy = posXY(p, k, pos);
        items.push({ p, k, pos, xy, sc: pos === 200 ? .6 : pos < 0 ? .86 : 1, z: 0 });
      }
      for (const mv of D.movers) {
        const r = pathAt(mv.path, (T - mv.t0) * 1000);
        items.push({ p: mv.p, k: mv.k, pos: mv.to, xy: [r.x, r.y], sc: 1, z: r.z * cs, sx: r.sx, sy: r.sy, mv: true, spin: mv.spin ? (r.u || 0) * TAU * 1.5 : 0 });
      }
      const mk = st.myTurn && nd && nd.p === me ? nd.moves : [];
      const startK = D.pos[me] ? D.pos[me].indexOf(-1) : -1;
      const legal = new Set(mk.filter(m => m.k != null).map(m => m.k));
      const cur = mk.length && D.kb ? mk[D.mi % mk.length] : null;
      for (const it of items) it.ys = P(it.xy[0], it.xy[1])[1];
      items.sort((a, b) => (a.mv ? 1 : 0) - (b.mv ? 1 : 0) || a.ys - b.ys);
      for (const it of items) {
        const q = P(it.xy[0], it.xy[1]);
        const mine = it.p === me && !it.mv && st.myTurn && (legal.has(it.k) || (it.pos < 0 && legal.has(startK)));
        const isSel = mine && (D.sel === it.k || (cur && (cur.k === it.k || (it.pos < 0 && cur.k === startK))));
        const r = cs * (PORT ? .42 : .4) * it.sc;
        drawPawn(ctx2, q[0], q[1] + cs * .1, r, colOf(it.p).main, { lift: it.z || 0, sx: it.sx, sy: it.sy, glow: mine ? T : 0, glowCol: '#fff', rot: it.spin });
        if (isSel) { ctx2.save(); ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 2.5; ctx2.setLineDash([5, 4]); ctx2.lineDashOffset = -T * 20; ctx2.beginPath(); ctx2.ellipse(q[0], q[1] + cs * .1, r * 1.35, r * .62, 0, 0, TAU); ctx2.stroke(); ctx2.restore(); }
        it.q = q; it.r = r; it.mine = mine;
      }
      D.items = items;
    }
    function drawTargets(st) {
      const nd = st.nd;
      D.tx = [];
      if (!st.myTurn || !nd || nd.p !== st.viewer) return;
      const mk = nd.moves, V = st.V, cur = D.kb && mk.length ? mk[D.mi % mk.length] : null, pu = (Math.sin(T * 6) + 1) / 2;
      mk.forEach((m, i) => {
        const pt = movePt(nd, m);
        if (!pt) return;
        D.tx.push({ m, pt });
        const dim = D.sel >= 0 && m.k !== D.sel;
        const hot = m === cur;
        let col = colOf(nd.p).light, dash = false;
        if (m.t === 'swap') { col = '#ffd84a'; dash = true; }
        else if (m.t === 'sorry') { col = '#ff6b5b'; dash = true; }
        else if (m.to < 60 && m.to >= 0) { for (let q = 0; q < V.n; q++) if (q !== nd.p && V.pos[q].includes(m.to)) col = '#ff7a4a'; }
        ctx2.save(); ctx2.globalAlpha = dim ? .3 : .6 + pu * .4;
        ctx2.strokeStyle = hot ? '#fff' : col; ctx2.lineWidth = hot ? 4 : 3;
        if (dash) { ctx2.setLineDash([6, 4]); ctx2.lineDashOffset = -T * 22; }
        ctx2.beginPath(); ctx2.arc(pt[0], pt[1], cs * (.42 + pu * .06), 0, TAU); ctx2.stroke();
        if (!dim && (D.sel === m.k || hot)) { ctx2.fillStyle = rgba('#ffffff', .18); ctx2.fill(); }
        ctx2.restore();
        if (hot || D.sel === m.k) {
          const a = posXY(nd.p, m.k, D.pos[nd.p][m.k]), pa = P(a[0], a[1]);
          ctx2.save(); ctx2.globalAlpha = .55; ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 2; ctx2.setLineDash([3, 5]); ctx2.beginPath(); ctx2.moveTo(pa[0], pa[1]); ctx2.lineTo(pt[0], pt[1]); ctx2.stroke(); ctx2.restore();
        }
      });
    }
    function drawCard(c, cx, cy, w, h, v, back, o) {
      o = o || {};
      c.save(); c.translate(cx, cy); c.rotate(o.rot || 0); c.scale(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy);
      if (o.glow) { c.shadowColor = '#fff'; c.shadowBlur = 16; }
      else { c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.shadowOffsetY = 3; }
      rr(c, -w / 2, -h / 2, w, h, w * .1);
      if (back) {
        const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#2a62c9'); g.addColorStop(1, '#173a82');
        c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
        c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, w * .05); c.stroke();
        rr(c, -w * .38, -h * .4, w * .76, h * .8, w * .06); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1.5; c.stroke();
        c.save(); c.rotate(-.5); text(c, 'SORRY!', 0, 0, w * .27, '#ffe14a', 'center', '#7a1410'); c.restore();
      } else {
        c.fillStyle = '#fffdf6'; c.fill(); c.shadowColor = 'transparent';
        const col = SCARD_COL[v] || '#333';
        c.strokeStyle = col; c.lineWidth = Math.max(2, w * .05); c.stroke();
        const nm = sCardName(v), small = w < 60, big = v === 0 ? w * (small ? .2 : .3) : w * .62;
        text(c, nm, 0, h * .02, big, col, 'center', 'rgba(255,255,255,.9)');
        if (!small) { text(c, nm, -w * .32, -h * .39, w * .2, col, 'center'); c.save(); c.rotate(Math.PI); text(c, nm, -w * .32, -h * .39, w * .2, col, 'center'); c.restore(); }
        const cap = { 4: 'back', 0: 'bump!', 7: 'split', 11: 'swap', 2: '+ draw' }[v];
        if (cap && !small) text(c, cap, 0, h * .34, w * .17, col, 'center', null, 800);
      }
      c.restore();
    }
    function drawLabels() {
      for (let k = 0; k < 4; k++) {
        const h = P(...sHomeC(k)), s = P(...sStartC(k)), c = SORRY_COLS[k];
        text(ctx2, 'HOME', h[0], h[1], cs * .3, c.dark, 'center');
        text(ctx2, 'START', s[0], s[1], cs * .27, rgba(c.dark, .55), 'center');
      }
    }
    function drawCenter(st) {
      const [dw, dh] = cardWH(), dc = deckC(), cc = discC();
      text(ctx2, 'Sorry!', bx + 8 * cs, by + 5.7 * cs, cs * 1.3, '#d6301f', 'center', '#fff', 900);
      for (let i = 3; i >= 0; i--) if (D.deckN > i * 8) drawCard(ctx2, dc[0] - i * 1.4, dc[1] - i * 1.6, dw, dh, 0, true, {});
      const hot = st.myTurn && st.nd && st.nd.kind === 'draw';
      if (hot) {
        ctx2.save(); ctx2.globalAlpha = .6 + .4 * Math.sin(T * 7); ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 3; ctx2.shadowColor = '#fff'; ctx2.shadowBlur = 12;
        rr(ctx2, dc[0] - dw / 2 - 5, dc[1] - dh / 2 - 5, dw + 10, dh + 10, dw * .12); ctx2.stroke(); ctx2.restore();
        text(ctx2, 'DRAW', dc[0], dc[1] + dh * .5 + cs * .62 + Math.sin(T * 8) * 1.5, PORT ? 10 : 14, '#fff', 'center', 'rgba(0,0,0,.55)');
      }
      text(ctx2, String(D.deckN), dc[0], dc[1] + dh * .5 + (hot ? cs * 1.4 : cs * .55), PORT ? 9 : 12, 'rgba(0,0,0,.45)', 'center', null, 800);
      if (D.top >= 0 || D.flip) {
        if (D.flip) {
          const u = (T - D.flip.t0) * 1000 / D.flip.ms;
          if (u >= 1) { D.top = D.flip.v; D.flip = null; }
        }
        if (D.top >= 0) drawCard(ctx2, cc[0], cc[1], dw, dh, D.top, false, {});
      }
      if (D.flip) {
        const u = clamp01((T - D.flip.t0) * 1000 / D.flip.ms), e = easeInOut(u);
        const x = lerp(dc[0], cc[0], e), y = lerp(dc[1], cc[1], e) - Math.sin(u * Math.PI) * cs * 1.1, sc = 1 + Math.sin(u * Math.PI) * .22;
        const ang = u * Math.PI, sx = Math.abs(Math.cos(ang));
        drawCard(ctx2, x, y, dw * sc, dh * sc, D.flip.v, u < .5, { sx: Math.max(.04, sx) });
      }
    }
    function wrap(s, w, size) {
      ctx2.font = `800 ${size}px ${FONT}`;
      const words = s.split(' '), lines = []; let cur = '';
      for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (ctx2.measureText(t).width > w && cur) { lines.push(cur); cur = wd; } else cur = t; }
      if (cur) lines.push(cur);
      return lines;
    }
    function drawCards(st) {
      for (let p = 0; p < D.n; p++) {
        const r = cardRect(p), col = colOf(p), active = st.scene === 'game' && st.V && st.V.phase !== 'over' && D.turn === p;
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
        const home = D.pos[p].filter(v => v === 200).length;
        const dots = PORT ? [r.x + 52, r.y + 44] : [r.x + 14, r.y + 82];
        for (let k = 0; k < 4; k++) {
          const v = D.pos[p][k];
          ctx2.beginPath(); ctx2.arc(dots[0] + k * (PORT ? 15 : 22), dots[1], PORT ? 5 : 7, 0, TAU);
          ctx2.fillStyle = v === 200 ? '#ffe14a' : v < 0 ? 'rgba(255,255,255,.16)' : v >= 100 ? '#fff' : col.light; ctx2.fill();
          ctx2.strokeStyle = 'rgba(255,255,255,.55)'; ctx2.lineWidth = 1.5; ctx2.stroke();
        }
        if (!PORT) text(ctx2, `${home}/4 home`, r.x + 110, r.y + 82, 14, 'rgba(255,255,255,.88)', 'left');
        if (D.place[p]) text(ctx2, D.place[p] + (['st', 'nd', 'rd'][D.place[p] - 1] || 'th'), r.x + r.w - (PORT ? 30 : 36), r.y + 18, 14, '#ffe14a', 'center', 'rgba(0,0,0,.4)');
        const lv = D.last[p];
        if (lv >= 0) {
          const mw = PORT ? 26 : 44, mh = PORT ? 36 : 62;
          drawCard(ctx2, r.x + r.w - mw / 2 - (PORT ? 8 : 12), r.y + r.h / 2 + (PORT ? 0 : 4), mw, mh, lv, false, { sx: 1, rot: .06 });
        }
        ctx2.restore();
        if (st.dl && p === D.turn) {
          const f = clamp01(st.dl / ((st.V.rules.timer || app.opt.timer || 1) * 1000));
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
      const mine = st.nd && st.nd.p === st.viewer;
      if (V.phase === 'over') a = 'Game over';
      else if (mine && st.nd.kind === 'draw') { a = 'Your turn'; b = 'Tap the deck or press Space to draw a card'; }
      else if (mine && st.nd.kind === 'split') { a = `Split: ${V.rem} more`; b = `Move another pawn ${V.rem} forward`; }
      else if (mine) { a = `You drew ${V.card === 0 ? 'Sorry!' : V.card}`; b = S_TEXT[V.card] || ''; }
      else {
        const you = V.turn === st.viewer, nm = you ? 'You' : (st.names[V.turn] || 'Player');
        a = V.phase === 'draw' ? `${nm} ${you ? 'are' : 'is'} drawing` : `${nm} drew ${V.card === 0 ? 'Sorry!' : V.card}`;
        b = V.phase === 'draw' ? '' : (S_TEXT[V.card] || '');
        if (st.online && st.nd && st.nd.p >= 0 && !st.cpu[st.nd.p] && V.phase !== 'draw') b = 'Waiting for their move';
      }
      const c = colOf(D.turn) || SORRY_COLS[0], hasPass = mine && st.nd.moves.some(m => m.t === 'pass');
      ctx2.beginPath(); ctx2.arc(bar.x + 18, bar.y + 18, 8, 0, TAU); ctx2.fillStyle = c.main; ctx2.fill(); ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 2; ctx2.stroke();
      text(ctx2, a, bar.x + 34, bar.y + 18, PORT ? 15 : 18, '#fff', 'left');
      const sz = PORT ? 11 : 12.5, lines = b ? wrap(b, bar.w - 24 - (hasPass ? 72 : 0), sz) : [];
      lines.slice(0, PORT ? 2 : 3).forEach((ln, i) => text(ctx2, ln, bar.x + 14, bar.y + 38 + i * (sz + 3), sz, 'rgba(255,255,255,.78)', 'left', null, 700));
      D.pass = null;
      if (hasPass) {
        const pr = { x: bar.x + bar.w - 70, y: bar.y + bar.h - 36, w: 60, h: 28 };
        rr(ctx2, pr.x, pr.y, pr.w, pr.h, 10); ctx2.fillStyle = 'rgba(255,255,255,.16)'; ctx2.fill(); ctx2.strokeStyle = '#fff'; ctx2.lineWidth = 2; ctx2.stroke();
        text(ctx2, 'Pass', pr.x + pr.w / 2, pr.y + pr.h / 2, 14, '#fff', 'center');
        D.pass = pr;
      }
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
      for (let i = D.movers.length - 1; i >= 0; i--) {
        const m = D.movers[i], ms = (T - m.t0) * 1000, r = pathAt(m.path, ms);
        if (!m.spin && r.i !== m.seg) { m.seg = r.i; if (m.path.segs.length > 1 && (r.i > 0 || ms > 0)) snd.hop(); }
        if (ms >= m.total) {
          D.pos[m.p][m.k] = m.to; D.movers.splice(i, 1);
          if (!m.spin && m.to !== -1) snd.land();
        }
      }
      drawBack();
      if (!bg) drawBoard();
      ctx.drawImage(bg, bx - 6, by - 6, bs + 12, bs + 12);
      drawLabels();
      if (st.scene !== 'game') {
        for (let p = 0; p < 4; p++) for (let k = 0; k < 4; k++) { const xy = posXY(p, k, -1), q = P(xy[0], xy[1]); drawPawn(ctx, q[0], q[1] + cs * .1, cs * .36, SORRY_COLS[p].main); }
        fx.draw(ctx, dt);
        return;
      }
      drawCenter(st);
      drawTargets(st);
      drawPawns(st);
      fx.draw(ctx, dt);
      drawCards(st);
      drawStatus(st);
    }
    function pick(x, y) {
      const V = app.view();
      if (!V || V.phase === 'over' || !app.idleNow()) return null;
      const nd = G_SORRY.need(V);
      if (!nd || nd.p !== app.viewer) return null;
      if (nd.kind === 'draw') {
        const [dw, dh] = cardWH();
        for (const c of [deckC(), discC()]) if (Math.abs(x - c[0]) < dw * .75 && Math.abs(y - c[1]) < dh * .65) return { m: nd.moves[0] };
        const r = cardRect(app.viewer);
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { m: nd.moves[0] };
        return null;
      }
      if (D.pass && x >= D.pass.x && x <= D.pass.x + D.pass.w && y >= D.pass.y && y <= D.pass.y + D.pass.h) return { m: nd.moves.find(m => m.t === 'pass') };
      const tg = D.tx.filter(o => Math.hypot(x - o.pt[0], y - o.pt[1]) < cs * .62).sort((a, b) => Math.hypot(x - a.pt[0], y - a.pt[1]) - Math.hypot(x - b.pt[0], y - b.pt[1]));
      let near = null, bd = 1e9;
      for (const it of D.items || []) {
        if (!it.mine || !it.q) continue;
        const d = Math.hypot(x - it.q[0], y - (it.q[1] - it.r * 1.1));
        if (d < Math.max(it.r * 1.9, cs * .6) && d < bd) { bd = d; near = it; }
      }
      if (near && (!tg.length || near.mine)) {
        const startK = V.pos[nd.p].indexOf(-1), k = near.pos < 0 ? startK : near.k;
        const mv = nd.moves.filter(m => m.k === k);
        if (mv.length === 1) return { m: mv[0] };
        if (mv.length > 1) return { sel: k };
      }
      if (tg.length) {
        let c = tg.filter(o => D.sel < 0 || o.m.k === D.sel);
        if (!c.length) c = tg;
        const first = c[0].m;
        const same = c.filter(o => o.m.to === first.to && o.m.t === first.t && o.m.q === first.q && o.m.j === first.j);
        if (same.length === 1) return { m: first };
        return { amb: true };
      }
      return null;
    }
    return {
      dims,
      resize(w, h, port, dpr) { W = w; H = h; PORT = port; DPR = dpr; layout(); drawBoard(); },
      reset, settle, event, draw,
      win() { fx.confetti(W, ['#e0392f', '#2870d8', '#f3c010', '#27a24a', '#fff'], 120); },
      cursor(x, y) { return pick(x, y) != null; },
      pt(m, mode) {
        if (m.t === 'draw') { const c = deckC(); return [c[0], c[1]]; }
        if (m.t === 'pass') return D.pass ? [D.pass.x + D.pass.w / 2, D.pass.y + D.pass.h / 2] : null;
        if (mode === 'pawn') { const V = app.view(), k = V.pos[V.turn][m.k] < 0 ? V.pos[V.turn].indexOf(-1) : m.k; const it = (D.items || []).find(i => i.p === V.turn && i.k === k && !i.mv); return it && it.q ? [it.q[0], it.q[1] - it.r * 1.1] : null; }
        const o = D.tx.find(o => same(o.m, m));
        return o ? [o.pt[0], o.pt[1]] : null;
      },
      pointer(x, y, type) {
        if (type !== 'down') return false;
        D.kb = false;
        const h = pick(x, y);
        if (!h) { if (D.sel >= 0) { D.sel = -1; return true; } return false; }
        if (h.sel != null) { D.sel = D.sel === h.sel ? -1 : h.sel; snd.tick(); return true; }
        if (h.amb) { app.toast('Tap the pawn you want to move first'); snd.bad(); return true; }
        D.sel = -1;
        return app.act(h.m);
      },
      key(code) {
        const V = app.view(), nd = V && V.phase !== 'over' ? G_SORRY.need(V) : null;
        if (!nd || nd.p !== app.viewer || !app.idleNow()) return false;
        if (nd.kind === 'draw') { if (code === 'Space' || code === 'Enter') return app.act(nd.moves[0]); return false; }
        if (nd.auto) return false;
        const m = nd.moves;
        if (code === 'Space' || code === 'Enter') { const mv = m[D.mi % m.length]; D.kb = false; return app.act(mv); }
        if (code === 'Tab' || code === 'ArrowRight' || code === 'ArrowDown') { D.kb = true; D.sel = -1; D.mi = (D.mi + 1) % m.length; snd.tick(); return true; }
        if (code === 'ArrowLeft' || code === 'ArrowUp') { D.kb = true; D.sel = -1; D.mi = (D.mi + m.length - 1) % m.length; snd.tick(); return true; }
        if (code === 'KeyP') { const mv = m.find(x => x.t === 'pass'); if (mv) return app.act(mv); }
        return false;
      }
    };
  }

  const SORRY_HELP = `<p><b>Goal:</b> get all four of your pawns from Start, around the board and into Home before anyone else.</p>
<p><b>Your turn:</b> draw a card and move as it says. A <b>2</b> lets you draw again. You must move if you can, otherwise the turn passes.</p>
<p><b>Cards:</b> <b>1</b> or <b>2</b> take a pawn out of Start, or move forward. <b>3, 5, 8, 12</b> move forward. <b>4</b> moves backward. <b>7</b> moves one pawn 7 forward, or splits the 7 between two pawns (never to leave Start). <b>10</b> is forward 10 or back 1. <b>11</b> is forward 11, or swap places with an opponent's pawn (you may stay put if you cannot move 11). <b>Sorry!</b> takes a pawn from Start to an opponent's square and sends their pawn back to Start.</p>
<p><b>Bumping:</b> landing on an opponent's pawn sends it back to Start. You can never land on your own pawn.</p>
<p><b>Slides:</b> land on the start of a slide of another colour and you shoot to its end, bumping every pawn along it, even your own.</p>
<p><b>Safety zone:</b> the five coloured squares in front of Home are safe. You need the exact count to reach Home. You cannot go backward into the safety zone.</p>
<p><b>Controls:</b> tap the deck to draw, tap a glowing pawn and then a ringed square. <kbd>Space</kbd> draw or play, <kbd>Tab</kbd> or arrows cycle the moves, <kbd>P</kbd> pass.</p>`;
  const G_SORRY = {
    id: 'sorry', title: 'Sorry!', tag: 'Draw a card, race your pawns home and bump everyone else back to Start.',
    minN: 2, maxN: 4, defN: 4, sizes: [2, 3, 4], diffs: ['Easy', 'Normal', 'Hard', 'Hardest'], rotates: true,
    colors: SORRY_COLS, rulesDef: SORRY_RULES, help: SORRY_HELP,
    optSchema: [
      { k: 'extra2', label: 'Draw again on 2', hint: '', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'slides', label: 'Slides', hint: 'Shoot along other colours\' slides', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'split7', label: 'Split the 7', hint: '', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'start1', label: 'Pawn out at start', hint: 'Everyone begins with one pawn out', vals: [[false, 'Off'], [true, 'On']] },
      { k: 'auto', label: 'Auto-move', hint: 'Skip the choice when only one move', vals: [[false, 'Off'], [true, 'On']] }
    ],
    Engine: sorryEngine, need: sorryNeed, ai: sorryAi,
    auto: (s, nd, R) => nd.kind === 'draw' ? nd.moves[0] : sorryAi(s, nd, 'Normal', R),
    think: nd => nd.kind === 'draw' ? [350, 600] : [550, 950],
    endStat: (V, p) => V.pos[p].filter(v => v === 200).length + '/4 home',
    renderer: sorryRenderer
  };
  const TH_SORRY = { shadow: 'rgba(60,20,20,.35)', bg: '#1b2352', box: 'linear-gradient(#35407a,#222a5c)', accent: '#ff7a5a', stroke: '#6b100a' };
  const fmtWins = v => v + (v === 1 ? ' win' : ' wins');
  const ICON_SORRY = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="8" width="30" height="42" rx="4" transform="rotate(-10 29 29)"/><path d="M32 56h24"/><circle cx="46" cy="44" r="6"/><path d="M46 30v8"/></svg>';
  Ameplay.register({
    id: 'sorry', title: 'Sorry!', category: 'Board', tint: '#e0392f',
    blurb: 'Draw a card, race your pawns home, slide and bump everyone else back to Start. 2 to 4 players.',
    help: 'Tap the deck to draw · tap a glowing pawn then a ringed square · <kbd>Space</kbd> draw or play · <kbd>Tab</kbd> next move · <kbd>P</kbd> pass',
    width: 900, format: fmtWins, icon: ICON_SORRY,
    _t: { sorryEngine, sorryNeed, sorryAi, sMoves, sApply, sFwd, sBack, sProg, S_DECK, SORRY_RULES, G_SORRY },
    css: baseCss('sorry', TH_SORRY),
    mount: mountGame(G_SORRY)
  });

  const CF = 'Nunito, Arial Rounded MT Bold, Arial, sans-serif';
  const coverPawn = (x, y, c, d) => `<g transform="translate(${x} ${y})"><ellipse cy="9" rx="9" ry="3" fill="#000" opacity=".3"/><path d="M-8 8C-8 2-3 2-3-8h6C3 2 8 2 8 8Z" fill="${c}" stroke="${d}" stroke-width="1.5"/><circle cy="-12" r="6.5" fill="${c}" stroke="${d}" stroke-width="1.5"/></g>`;
  Ameplay.covers['sorry'] = (() => {
    const bx = 100, by = 10, u = 17.4, col = ['#e0392f', '#2870d8', '#f3c010', '#27a24a'], dir = [[0, 1], [-1, 0], [0, -1], [1, 0]];
    let s = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="soc-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2d3a7d"/><stop offset="1" stop-color="#171d44"/></linearGradient></defs><rect width="400" height="300" fill="url(#soc-g)"/>`;
    s += `<rect x="${bx - 5}" y="${by - 5}" width="${u * 16 + 10}" height="${u * 16 + 10}" rx="10" fill="#101530"/><rect x="${bx}" y="${by}" width="${u * 16}" height="${u * 16}" rx="5" fill="#f4f0e2"/>`;
    for (let i = 0; i < 60; i++) {
      const q = sRing(i), side = Math.floor(i / 15), j = i % 15, sl = (j >= 1 && j <= 4) || (j >= 9 && j <= 13);
      s += `<rect x="${bx + q[0] * u}" y="${by + q[1] * u}" width="${u}" height="${u}" fill="${sl ? col[side] : '#fffdf6'}" fill-opacity="${sl ? .4 : 1}" stroke="#a9a28d" stroke-width=".6"/>`;
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 1; i <= 5; i++) { const q = sSafe(k, i); s += `<rect x="${bx + q[0] * u}" y="${by + q[1] * u}" width="${u}" height="${u}" fill="${col[k]}" stroke="#fff" stroke-width=".6"/>`; }
      const h = sHomeC(k), st = sStartC(k);
      s += `<circle cx="${bx + h[0] * u}" cy="${by + h[1] * u}" r="${u * .9}" fill="${col[k]}" stroke="#fff" stroke-width="1.5"/><circle cx="${bx + st[0] * u}" cy="${by + st[1] * u}" r="${u * 1.05}" fill="#fff" stroke="${col[k]}" stroke-width="2.5"/>`;
    }
    const at = (c, pos) => { const q = sRing(pos); return [bx + (q[0] + .5) * u, by + (q[1] + .5) * u]; };
    const pp = [[at(0, 6), 0, '#6e0f0a'], [at(1, 25), 1, '#0b2f73'], [at(2, 41), 2, '#7a5a00'], [at(3, 51), 3, '#0c4a1a']];
    pp.forEach(a => { s += coverPawn(a[0][0], a[0][1] - 2, col[a[1]], a[2]); });
    s += `<g transform="translate(305 172) rotate(12)"><rect x="-38" y="-54" width="76" height="108" rx="9" fill="#000" opacity=".3" transform="translate(4 6)"/><rect x="-38" y="-54" width="76" height="108" rx="9" fill="#fffdf6" stroke="#222637" stroke-width="3"/><text y="10" font-family="${CF}" font-weight="900" font-size="24" fill="#222637" text-anchor="middle">Sorry!</text></g>`;
    s += `<g transform="translate(78 196) rotate(-14)"><rect x="-32" y="-46" width="64" height="92" rx="8" fill="#000" opacity=".3" transform="translate(4 6)"/><rect x="-32" y="-46" width="64" height="92" rx="8" fill="#fffdf6" stroke="#2870d8" stroke-width="3"/><text y="22" font-family="${CF}" font-weight="900" font-size="64" fill="#2870d8" text-anchor="middle">7</text></g>`;
    s += `<text x="200" y="172" font-family="${CF}" font-weight="900" font-size="36" fill="#e0392f" stroke="#fff" stroke-width="6" paint-order="stroke" text-anchor="middle">Sorry!</text></svg>`;
    return s;
  })();
})();
