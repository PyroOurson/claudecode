
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const svCopy = v => JSON.parse(JSON.stringify(v));
  const svFix = (def, s) => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return svCopy(def);
    const out = Object.assign({}, s);
    for (const k of Object.keys(def)) {
      const a = def[k], b = s[k];
      if (typeof a === 'number') out[k] = typeof b === 'number' && isFinite(b) ? b : a;
      else if (typeof a === 'boolean') out[k] = b == null ? a : !!b;
      else if (typeof a === 'string') out[k] = typeof b === 'string' && b ? b : a;
      else if (Array.isArray(a)) out[k] = Array.isArray(b) ? b : svCopy(a);
      else if (a && typeof a === 'object') out[k] = svFix(a, b);
      else if (b === undefined) out[k] = a;
    }
    return out;
  };
  const svOnly = (def, s) => { for (const k of Object.keys(s)) if (!Object.prototype.hasOwnProperty.call(def, k)) delete s[k]; return s; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];
  const eo = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const eio = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  const FONT = '"Trebuchet MS", "Segoe UI", "Arial Rounded MT Bold", system-ui, sans-serif';
  const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'];
  const short = n => {
    n = Math.floor(n);
    if (n < 10000) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    let i = 0, v = n;
    while (v >= 1000 && i < SUF.length - 1) { v /= 1000; i++; }
    return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, '') + SUF[i];
  };
  const money = n => '$' + short(n);
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const shade = (c, k) => {
    let [r, g, b] = rgb(c);
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | (b | 0)).toString(16).slice(1);
  };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + ((1 << 24) | (Math.round(lerp(x[0], y[0], t)) << 16) | (Math.round(lerp(x[1], y[1], t)) << 8) | Math.round(lerp(x[2], y[2], t))).toString(16).slice(1); };
  const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  const rrp = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tr = (s, o) => { const g = window.gpI18n; if (g && g.t) return g.t(s, o); return o ? String(s).replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : s; };

  const makeAudio = api => {
    let ac = null, master = null, nb = null;
    const get = () => {
      if (!ac) {
        try {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          master = ac.createGain(); master.gain.value = .55; master.connect(ac.destination);
          nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
          const d = nb.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) { ac = null; }
      }
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const tone = (f, d = .12, type = 'sine', v = .08, f2 = 0, delay = 0) => {
      if (api.muted) return;
      const a = get(); if (!a) return;
      const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g).connect(master); o.start(t); o.stop(t + d + .04);
    };
    const noise = (d = .2, v = .1, fc = 1500, delay = 0, type = 'lowpass', f2 = 0) => {
      if (api.muted) return;
      const a = get(); if (!a) return;
      const t = a.currentTime + delay, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nb; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(fc, t);
      if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      s.connect(fl).connect(g).connect(master); s.start(t); s.stop(t + d + .05);
    };
    const close = () => { if (ac) { try { ac.close(); } catch (e) {} ac = null; } };
    return { tone, noise, get, close };
  };

  const makeMusic = (au, o) => {
    const { bpm = 100, root = 261.63, scale = [0, 2, 4, 7, 9], pat = [0, 2, 4, 2, 5, 4, 2, 1], bass = [0, 0, 3, 4], wave = 'triangle', vol = .035 } = o;
    let acc = 0, step = 0, on = true;
    const sp = 60 / bpm / 2;
    const deg = (d, oct = 0) => root * Math.pow(2, (scale[((d % scale.length) + scale.length) % scale.length] + 12 * (Math.floor(d / scale.length) + oct)) / 12);
    return {
      get on() { return on; },
      toggle() { on = !on; return on; },
      update(dt) {
        if (!on) return;
        acc += dt;
        if (acc > .5) acc = 0;
        while (acc >= sp) {
          acc -= sp;
          const n = pat[step % pat.length];
          if (n >= 0) au.tone(deg(n, 1), sp * 1.7, wave, vol, 0);
          if (step % 4 === 0) au.tone(deg(bass[(step >> 2) % bass.length], -1), sp * 3.2, 'sine', vol * 1.6, 0);
          if (step % 2 === 1) au.noise(.03, vol * .5, 6000, 0, 'highpass');
          step++;
        }
      }
    };
  };

  const makeStage = (api, W, H, P) => {
    const A = api.canvas(W, H), B = P ? api.canvas(P.w, P.h) : null, work = P ? document.createElement('canvas') : null;
    const ctx = P ? work.getContext('2d') : A.ctx;
    const cvs = B ? [A.canvas, B.canvas] : [A.canvas];
    cvs.forEach(cv => { cv.style.touchAction = 'none'; });
    if (B) B.canvas.style.display = 'none';
    const S = {
      W, H, ctx, canvas: A.canvas, port: false, api, mx: -999, my: -999, down: false, downX: 0, downY: 0, pressed: false, released: false, moved: 0,
      keys: new Set(), hit: new Set(), hitS: new Set(), pressedS: false, lock: false, mkScr: false, downBtn: false, cursor: 'default', t: 0, fx: [], shake: 0, onKey: null, onWheel: null, wheel: 0, touch: false
    };
    const au = S.au = makeAudio(api);
    const coarse = window.matchMedia ? matchMedia('(pointer: coarse)') : { matches: false };
    S.rotOn = () => !P && !S.rotOff && coarse.matches && innerHeight > innerWidth * 1.1;
    S.portWant = () => !!P && innerHeight > innerWidth * 1.1 && innerWidth < 900;
    S.setPort = on => {
      if (!P || on === S.port) return;
      S.port = on; S.W = on ? P.w : W; S.H = on ? P.h : H;
      A.canvas.style.display = on ? 'none' : ''; B.canvas.style.display = on ? '' : 'none';
      S.canvas = on ? B.canvas : A.canvas; S.down = false; S.mx = -999; S.my = -999;
    };
    S.begin = () => {
      if (!P) return;
      const cv = S.canvas;
      if (work.width !== cv.width || work.height !== cv.height) { work.width = cv.width; work.height = cv.height; }
      ctx.setTransform(cv.width / S.W, 0, 0, cv.height / S.H, 0, 0);
    };
    S.present = () => { if (!P) return; const v = S.port ? B : A; v.ctx.clearRect(0, 0, S.W, S.H); v.ctx.drawImage(work, 0, 0, S.W, S.H); };
    const toLocal = e => { const cv = e.currentTarget && e.currentTarget.getBoundingClientRect ? e.currentTarget : S.canvas, r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * S.W / Math.max(1, r.width), y: (e.clientY - r.top) * S.H / Math.max(1, r.height) }; };
    const up = e => {
      if (e.type === 'pointercancel') { S.down = false; return; }
      const p = toLocal(e);
      S.mx = p.x; S.my = p.y;
      if (S.down) { S.down = false; S.released = true; }
    };
    cvs.forEach(canvas => {
      api.on(canvas, 'pointerdown', e => {
        if (S.rotOn()) { S.rotOff = true; e.preventDefault(); return; }
        const p = toLocal(e);
        S.mx = p.x; S.my = p.y; S.downX = p.x; S.downY = p.y; S.down = true; S.pressed = true; S.moved = 0;
        S.touch = e.pointerType === 'touch'; S.downBtn = false; S.pressedS = true;
        try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
        au.get();
        e.preventDefault();
      });
      api.on(canvas, 'pointermove', e => {
        const p = toLocal(e);
        S.moved += Math.abs(p.x - S.mx) + Math.abs(p.y - S.my);
        S.mx = p.x; S.my = p.y;
        if (e.pointerType === 'touch') S.touch = true;
      });
      api.on(canvas, 'pointerup', up);
      api.on(canvas, 'pointercancel', up);
      api.on(canvas, 'pointerleave', e => { if (!S.down && e.pointerType !== 'touch') { S.mx = -999; S.my = -999; } });
      api.on(canvas, 'wheel', e => { S.wheel += Math.sign(e.deltaY); if (S.onWheel) { e.preventDefault(); } }, { passive: false });
    });
    api.on(window, 'keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (!S.keys.has(e.code)) { S.hit.add(e.code); S.hitS.add(e.code); }
      S.keys.add(e.code);
      S.lastKey = e.key;
      if (S.onKey) S.onKey(e);
    });
    api.on(window, 'keyup', e => S.keys.delete(e.code));
    api.on(window, 'blur', () => { S.keys.clear(); S.down = false; });
    S.inside = (x, y, w, h, px = S.mx, py = S.my) => px >= x && px <= x + w && py >= y && py <= y + h;
    S.hover = (x, y, w, h) => !S.lock && S.inside(x, y, w, h);
    S.clickIn = (x, y, w, h) => !S.lock && S.released && S.inside(x, y, w, h) && S.inside(x, y, w, h, S.downX, S.downY);
    S.pressIn = (x, y, w, h) => !S.lock && S.pressed && S.inside(x, y, w, h);
    S.key = c => S.hit.has(c);
    S.ks = c => S.hitS.has(c);
    S.clearSim = () => { S.hitS.clear(); S.pressedS = false; };
    S.view = (tx, ty, k, fn) => {
      const m = [S.mx, S.my, S.downX, S.downY];
      S.mx = (m[0] - tx) / k; S.my = (m[1] - ty) / k; S.downX = (m[2] - tx) / k; S.downY = (m[3] - ty) / k;
      ctx.save(); ctx.translate(tx, ty); ctx.scale(k, k);
      try { fn(); } finally { ctx.restore(); S.mx = m[0]; S.my = m[1]; S.downX = m[2]; S.downY = m[3]; }
    };
    S.endFrame = () => {
      if (S.rotOn()) {
        const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(20,14,44,.94)'); g.addColorStop(1, 'rgba(46,24,80,.94)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        const a = clamp(Math.sin(S.t * 1.4) * 1.3 + .3, 0, 1) * Math.PI / 2;
        ctx.save(); ctx.translate(W / 2, 200); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 150, -2.6, -1.2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(60, -150); ctx.lineTo(48, -122); ctx.lineTo(78, -126); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
        ctx.rotate(-a); rrp(ctx, -58, -104, 116, 208, 20); ctx.fillStyle = '#2a2438'; ctx.fill(); ctx.lineWidth = 9; ctx.strokeStyle = '#fff'; ctx.stroke(); const sg = ctx.createLinearGradient(0, -84, 0, 84); sg.addColorStop(0, '#4cc9f0'); sg.addColorStop(1, '#7b6ad8'); ctx.fillStyle = sg; rrp(ctx, -44, -84, 88, 160, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 92, 5, 0, TAU); ctx.fill(); ctx.restore();
        S.text('Turn your phone sideways', W / 2, 392, 64, '#fff', 'center', '#2a2438');
        S.text('This game plays best in landscape.', W / 2, 452, 34, '#ffe9c4', 'center', null, 800);
        rrp(ctx, W / 2 - 230, 494, 460, 76, 38); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
        S.text('Tap to play anyway', W / 2, 533, S.fit(tr('Tap to play anyway'), 420, 36), '#fff', 'center', null, 900);
      }
      S.pressed = false; S.released = false; S.hit.clear(); S.wheel = 0;
      const cur = S.lock ? 'default' : S.cursor;
      if (S.canvas.style.cursor !== cur) S.canvas.style.cursor = cur;
      S.cursor = 'default'; S.lock = false;
      if (P) S.present();
    };
    S.text = (s, x, y, size, fill = '#fff', align = 'center', stroke = null, weight = 900, base = 'middle') => {
      s = tr(String(s));
      ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = base;
      if (stroke) { ctx.lineWidth = Math.max(2, size * .2); ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); }
      ctx.fillStyle = fill; ctx.fillText(s, x, y);
    };
    S.tw = (s, size, weight = 900) => { ctx.font = `${weight} ${size}px ${FONT}`; return ctx.measureText(tr(String(s))).width; };
    S.fit = (s, maxW, size, weight = 900) => { s = tr(String(s)); let z = size; ctx.font = `${weight} ${z}px ${FONT}`; while (z > 8 && ctx.measureText(s).width > maxW) { z -= 1; ctx.font = `${weight} ${z}px ${FONT}`; } return z; };
    S.wrap = (s, x, y, maxW, lh, size, fill = '#fff', align = 'left', weight = 800, stroke = null) => {
      ctx.font = `${weight} ${size}px ${FONT}`;
      const words = tr(String(s)).split(' '), lines = []; let cur = '';
      for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
      if (cur) lines.push(cur);
      lines.forEach((l, i) => S.text(l, x, y + i * lh, size, fill, align, stroke, weight, 'top'));
      return lines.length * lh;
    };
    S.panel = (x, y, w, h, o = {}) => {
      const { fill = '#fff', line = '#2a2438', r = 14, lw = 3, sh = 5, grad = null } = o;
      if (sh) { rrp(ctx, x, y + sh, w, h, r); ctx.fillStyle = alpha(line, .85); ctx.fill(); }
      rrp(ctx, x, y, w, h, r);
      if (grad) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, grad[0]); g.addColorStop(1, grad[1]); ctx.fillStyle = g; } else ctx.fillStyle = fill;
      ctx.fill();
      if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(); }
    };
    S.btn = (x, y, w, h, label, o = {}) => {
      const { color = '#ff9f1c', textc = '#fff', size = 20, enabled = true, sub = null, r = 14, line = '#2a2438', badge = null, on = false, icon = null } = o;
      const en = enabled && !S.lock;
      if (!S.lock && S.pressed && S.inside(x, y, w, h)) S.downBtn = true;
      const hov = en && S.inside(x, y, w, h);
      const prs = hov && S.down && S.inside(x, y, w, h, S.downX, S.downY);
      const off = prs ? 4 : 0, base = enabled ? color : '#9a96a6';
      const top = prs ? shade(base, -.08) : hov ? shade(base, .12) : base;
      rrp(ctx, x, y + 5, w, h, r); ctx.fillStyle = shade(base, -.5); ctx.fill();
      ctx.save(); ctx.translate(0, off);
      rrp(ctx, x, y, w, h, r);
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, shade(top, .22)); g.addColorStop(.55, top); g.addColorStop(1, shade(top, -.14));
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = line; ctx.stroke();
      ctx.save(); rrp(ctx, x + 3, y + 3, w - 6, h * .42, r - 3); ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fill(); ctx.restore();
      if (icon) icon(x + (label ? 22 : w / 2), y + h / 2);
      const lx = x + w / 2 + (icon && label ? 12 : 0);
      if (label) {
        const sz = S.fit(label, w - 18 - (icon ? 28 : 0), size);
        S.text(label, lx, y + h / 2 - (sub ? sz * .32 : 0), sz, enabled ? textc : '#e6e3ee', 'center', shade(base, -.55));
        if (sub) S.text(sub, lx, y + h / 2 + sz * .62, Math.max(10, sz * .62), enabled ? '#fff' : '#e6e3ee', 'center', shade(base, -.55), 800);
      }
      if (on) { rrp(ctx, x - 3, y - 3, w + 6, h + 6, r + 2); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); }
      ctx.restore();
      if (badge != null && badge !== '') {
        ctx.beginPath(); ctx.arc(x + w - 4, y + 4, 11, 0, TAU); ctx.fillStyle = '#e63946'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = line; ctx.stroke();
        S.text(String(badge), x + w - 4, y + 5, 13, '#fff');
      }
      if (hov) S.cursor = 'pointer';
      return en && S.released && S.inside(x, y, w, h) && S.inside(x, y, w, h, S.downX, S.downY);
    };
    const add = o => { o.scr = S.mkScr; S.fx.push(o); };
    S.pop = (x, y, s, col = '#fff', size = 22, o = {}) => add({ k: 'text', x, y, s, col, size, t: 0, life: o.life || 1.1, vy: o.vy == null ? -60 : o.vy, sc: o.sc || 1, stroke: o.stroke || '#2a2438', vx: o.vx || 0 });
    S.spark = (x, y, n = 8, col = '#ffd23f', sp = 160, g = 300, life = .7) => {
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rnd(.3, 1) * sp; add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, g, col: Array.isArray(col) ? pick(col) : col, r: rnd(2, 5), t: 0, life: life * rnd(.6, 1.2) }); }
    };
    S.confetti = (x, y, n = 40) => {
      const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff9f1c'];
      for (let i = 0; i < n; i++) { const a = rnd(-Math.PI * .95, -Math.PI * .05), v = rnd(180, 520); add({ k: 'conf', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col: pick(cols), w: rnd(5, 10), h: rnd(3, 6), rot: rnd(0, TAU), vr: rnd(-9, 9), t: 0, life: rnd(1.1, 2.0) }); }
    };
    S.stepFx = dt => {
      const f = S.fx;
      for (let i = f.length - 1; i >= 0; i--) {
        const p = f[i]; p.t += dt;
        if (p.t >= p.life) { f.splice(i, 1); continue; }
        if (p.k === 'text') { p.y += p.vy * dt; p.x += p.vx * dt; p.vy *= Math.pow(.2, dt); }
        else if (p.k === 'dot' || p.k === 'conf') { p.vy += (p.g == null ? 520 : p.g) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(.4, dt); if (p.k === 'conf') p.rot += p.vr * dt; }
        else if (p.k === 'ring') { }
      }
      if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 30);
    };
    S.drawFx = scr => {
      for (const p of S.fx) {
        if (!!p.scr !== !!scr) continue;
        const u = p.t / p.life;
        if (p.k === 'text') {
          const sc = p.sc * (u < .15 ? .6 + eo(u / .15) * .5 + Math.sin(u / .15 * Math.PI) * .25 : 1.1 - u * .15);
          ctx.save(); ctx.globalAlpha = u > .65 ? 1 - (u - .65) / .35 : 1; ctx.translate(p.x, p.y); ctx.scale(sc, sc);
          S.text(p.s, 0, 0, p.size, p.col, 'center', p.stroke); ctx.restore();
        } else if (p.k === 'dot') {
          ctx.globalAlpha = 1 - u * u; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - u * .5), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        } else if (p.k === 'conf') {
          ctx.save(); ctx.globalAlpha = u > .7 ? 1 - (u - .7) / .3 : 1; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.t * 8 + p.rot)); ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
        } else if (p.k === 'ring') {
          ctx.globalAlpha = 1 - u; ctx.strokeStyle = p.col; ctx.lineWidth = p.lw || 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * eo(u), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
        }
      }
    };
    S.ring = (x, y, r0, r1, col = '#fff', life = .5, lw = 3) => add({ k: 'ring', x, y, r0, r1, col, t: 0, life, lw });
    return S;
  };

  const modalFrame = (S, x, y, w, h, title, o = {}) => {
    const { ctx } = S;
    ctx.fillStyle = 'rgba(15,10,30,.55)'; ctx.fillRect(0, 0, S.W, S.H);
    S.panel(x, y, w, h, { fill: o.fill || '#fff8e7', r: 20, lw: 4, sh: 7 });
    if (title) {
      S.panel(x + 24, y - 20, w - 48, 44, { fill: o.head || '#ff7b54', r: 14, lw: 3, sh: 4 });
      S.text(title, x + w / 2, y + 2, 24, '#fff', 'center', '#7a2e12');
    }
  };

  const icoCoin = (c, x, y, r = 10) => {
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#ffc928'; c.fill(); c.lineWidth = Math.max(2, r * .18); c.strokeStyle = '#8a5a00'; c.stroke();
    c.beginPath(); c.arc(x, y, r * .62, 0, TAU); c.strokeStyle = '#ffe58a'; c.lineWidth = Math.max(1.5, r * .14); c.stroke();
    c.fillStyle = '#b57a00'; c.font = `900 ${r * 1.1}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', x, y + r * .06);
  };
  const star = (c, x, y, r, fill, stroke = '#8a5a00') => {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = Math.max(1.5, r * .16); c.lineJoin = 'round'; c.strokeStyle = stroke; c.stroke();
  };
  const note = (c, x, y, col = '#fff') => {
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.ellipse(x - 4, y + 7, 5, 4, -.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, y - 8); c.lineTo(x + 7, y - 5); c.stroke();
  };

  const FISH = [
    { id: 'minnow', n: 'Minnow', d0: 0, d1: 34, v: 1, len: 30, h: 13, c: '#9fd8d4', c2: '#f4fffd', k: 'fish' },
    { id: 'sardine', n: 'Sardine', d0: 12, d1: 60, v: 3, len: 38, h: 14, c: '#a8b9c9', c2: '#e8f1f8', k: 'fish', pat: 'stripe' },
    { id: 'bluegill', n: 'Bluegill', d0: 24, d1: 90, v: 7, len: 42, h: 24, c: '#4f8fd0', c2: '#ffb347', k: 'fish', pat: 'belly' },
    { id: 'clown', n: 'Clownfish', d0: 40, d1: 130, v: 14, len: 40, h: 22, c: '#ff7b1c', c2: '#ffffff', k: 'fish', pat: 'bands' },
    { id: 'mackerel', n: 'Mackerel', d0: 70, d1: 190, v: 28, len: 58, h: 20, c: '#2f8f83', c2: '#d7efe9', k: 'fish', pat: 'wave' },
    { id: 'puffer', n: 'Pufferfish', d0: 120, d1: 270, v: 52, len: 42, h: 40, c: '#e3c05c', c2: '#fff4c9', k: 'puffer' },
    { id: 'angel', n: 'Angelfish', d0: 180, d1: 360, v: 95, len: 46, h: 54, c: '#f4d35e', c2: '#2b6cb0', k: 'angel' },
    { id: 'lion', n: 'Lionfish', d0: 260, d1: 460, v: 170, len: 58, h: 38, c: '#c0392b', c2: '#fff1e0', k: 'lion' },
    { id: 'tuna', n: 'Bluefin Tuna', d0: 360, d1: 620, v: 310, len: 82, h: 34, c: '#274c8f', c2: '#c8d6e8', k: 'tuna' },
    { id: 'squid', n: 'Squid', d0: 500, d1: 800, v: 560, len: 66, h: 30, c: '#e07a8f', c2: '#ffd1da', k: 'squid' },
    { id: 'sword', n: 'Swordfish', d0: 640, d1: 980, v: 980, len: 104, h: 30, c: '#4a5d8a', c2: '#d9e2f2', k: 'sword' },
    { id: 'jelly', n: 'Moon Jelly', d0: 800, d1: 1200, v: 1700, len: 52, h: 56, c: '#c77dff', c2: '#f2d9ff', k: 'jelly' },
    { id: 'angler', n: 'Anglerfish', d0: 1000, d1: 1500, v: 3000, len: 60, h: 46, c: '#4a3b57', c2: '#fff27a', k: 'angler' },
    { id: 'lantern', n: 'Lanternfish', d0: 1250, d1: 1800, v: 5200, len: 46, h: 20, c: '#3b6fd4', c2: '#8ff7ff', k: 'lantern' },
    { id: 'viper', n: 'Viperfish', d0: 1500, d1: 2100, v: 9000, len: 72, h: 24, c: '#1f5f5b', c2: '#a8ffe8', k: 'viper' },
    { id: 'gulper', n: 'Gulper Eel', d0: 1800, d1: 2500, v: 16000, len: 120, h: 24, c: '#2a2336', c2: '#ff5d8f', k: 'eel' },
    { id: 'oar', n: 'Oarfish', d0: 2100, d1: 3000, v: 30000, len: 150, h: 20, c: '#c9d6e3', c2: '#ff3b3b', k: 'oar' },
    { id: 'kraken', n: 'Giant Squid', d0: 2500, d1: 3600, v: 60000, len: 120, h: 50, c: '#a02c4b', c2: '#ffb3c6', k: 'squid' }
  ];
  const FBY = {}; FISH.forEach(f => { FBY[f.id] = f; });
  const JUNK = { id: 'junk', n: 'Old Boot', v: 1, len: 30, h: 24, c: '#6b4b2a', c2: '#a98254', k: 'junk', d0: 0, d1: 400 };
  FBY.junk = JUNK;
  const GOLD_X = 12;
  const TF_PXM = 5;
  const TF_UP = {
    depth: { n: 'Line Length', max: 80, cost: l => Math.round(20 * Math.pow(1.38, l) + l * 8), eff: l => `${tfDepth(l)} m`, ic: 'depth' },
    cap: { n: 'Strength', max: 150, cost: l => Math.round(14 * Math.pow(1.26, l) + l * 6), eff: l => `${tfCap(l)} fish`, ic: 'cap' },
    val: { n: 'Fish Value', max: 80, cost: l => Math.round(120 * Math.pow(1.45, l)), eff: l => `x${(1 + .12 * l).toFixed(2)}`, ic: 'val' },
    reel: { n: 'Reel Speed', max: 24, cost: l => Math.round(260 * Math.pow(1.8, l)), eff: l => `x${(1 + .06 * l).toFixed(2)}`, ic: 'reel' },
    off: { n: 'Offline Earnings', max: 40, cost: l => Math.round(120 * Math.pow(1.4, l)), eff: l => `${Math.round(tfOffFrac(l) * 100)}% / ${tfOffHours(l)}h`, ic: 'off' }
  };
  const tfDepth = l => Math.round(40 + 12 * l + .3 * l * l);
  const tfCap = l => 3 + l;
  const tfOffFrac = l => Math.min(1, .1 + .02 * l);
  const tfOffHours = l => 2 + Math.floor(l / 4);
  const AUTO_COST = 3000;
  const BOATS = [[0, 'Rowboat'], [150, 'Fishing Boat'], [600, 'Trawler'], [1500, 'Research Ship']];

  const tfSpawn = (maxM, lvlVal, rng = Math.random) => {
    const out = [], n = Math.ceil(maxM * .16) + 4, W = 960;
    for (let i = 0; i < n; i++) {
      const d = 2 + rng() * (maxM - 6);
      let sp = null;
      if (rng() < (d < 300 ? .055 : 0)) sp = JUNK;
      else {
        const cands = FISH.filter(f => d >= f.d0 && d <= f.d1);
        if (!cands.length) sp = FISH[FISH.length - 1];
        else {
          let tot = 0; const w = cands.map(f => { const m = (f.d0 + f.d1) / 2, r = (f.d1 - f.d0) / 2; const x = 1 - Math.abs(d - m) / r; tot += .15 + x; return .15 + x; });
          let r = rng() * tot, j = 0; while (j < w.length - 1 && r > w[j]) { r -= w[j]; j++; }
          sp = cands[j];
        }
      }
      const size = .85 + rng() * .5, gold = sp !== JUNK && rng() < .025;
      const dir = rng() < .5 ? -1 : 1;
      out.push({ sp, size, gold, x: rng() * W, y: d * TF_PXM, dir, v: (22 + rng() * 52) * (sp.k === 'sword' || sp.k === 'tuna' ? 1.6 : sp.k === 'jelly' ? .45 : 1), ph: rng() * TAU, hooked: false, val: 0 });
    }
    out.forEach(f => { f.val = tfFishVal(f, lvlVal); });
    return out;
  };
  const tfFishVal = (f, lv) => Math.max(1, Math.round(f.sp.v * f.size * f.size * (f.gold ? GOLD_X : 1) * (1 + .12 * lv)));

  const drawFishBody = (c, sp, s, t, ph, gold) => {
    const L = sp.len * s, Hh = sp.h * s, wag = Math.sin(t * 7 + ph);
    const col = gold ? '#ffcf33' : sp.c, col2 = gold ? '#fff2a8' : sp.c2, ol = shade(col, -.58);
    c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = Math.max(1.8, 2.2 * s);
    const eye = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.2; c.strokeStyle = '#222'; c.stroke(); c.beginPath(); c.arc(x + r * .25, y, r * .5, 0, TAU); c.fillStyle = '#111'; c.fill(); };
    const body = (cx, rx, ry) => { c.beginPath(); c.ellipse(cx, 0, rx, ry, 0, 0, TAU); };
    const tail = (x, w, hh, fill) => { c.beginPath(); c.moveTo(x, 0); c.lineTo(x - w, -hh + wag * hh * .35); c.quadraticCurveTo(x - w * .65, wag * hh * .2, x - w, hh + wag * hh * .35); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = ol; c.stroke(); };
    const k = sp.k;
    if (k === 'jelly') {
      const pul = Math.sin(t * 3 + ph) * .08;
      c.strokeStyle = alpha(col2, .8); c.lineWidth = 2.2 * s;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * Hh * .13, Hh * .1); for (let j = 1; j <= 5; j++) c.lineTo(i * Hh * .13 + Math.sin(t * 4 + j + i + ph) * 4 * s, Hh * .1 + j * Hh * .13); c.stroke(); }
      c.beginPath(); c.ellipse(0, 0, L * .5 * (1 - pul), Hh * .38 * (1 + pul), 0, Math.PI, TAU); c.quadraticCurveTo(L * .2, Hh * .18, 0, Hh * .12); c.quadraticCurveTo(-L * .2, Hh * .18, -L * .5 * (1 - pul), 0);
      const g = c.createRadialGradient(0, -Hh * .1, 2, 0, 0, L * .5); g.addColorStop(0, '#f6e6ff'); g.addColorStop(1, alpha(col, .9)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(col, -.45); c.lineWidth = 2.2 * s; c.stroke();
      c.fillStyle = alpha('#fff', .55); c.beginPath(); c.ellipse(-L * .15, -Hh * .2, L * .12, Hh * .06, -.4, 0, TAU); c.fill();
      return;
    }
    if (k === 'squid') {
      c.strokeStyle = ol; c.fillStyle = col2;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-L * .12, i * Hh * .09); c.quadraticCurveTo(-L * .35, i * Hh * .13 + wag * 4 * s, -L * .55, i * Hh * .17 + wag * 6 * s); c.lineWidth = 4 * s; c.stroke(); c.lineWidth = 2.4 * s; c.strokeStyle = col; c.stroke(); c.strokeStyle = ol; }
      c.beginPath(); c.moveTo(L * .5, 0); c.quadraticCurveTo(L * .22, -Hh * .55, -L * .12, -Hh * .3); c.lineTo(-L * .12, Hh * .3); c.quadraticCurveTo(L * .22, Hh * .55, L * .5, 0); c.fillStyle = col; c.fill(); c.lineWidth = 2.2 * s; c.stroke();
      c.beginPath(); c.moveTo(L * .5, 0); c.lineTo(L * .64, -Hh * .35); c.lineTo(L * .4, -Hh * .1); c.closePath(); c.fillStyle = col; c.fill(); c.stroke();
      c.fillStyle = alpha(col2, .6); for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(L * (.05 + i * .08), -Hh * .1 + (i % 2) * Hh * .12, 2.2 * s, 0, TAU); c.fill(); }
      eye(L * .08, -Hh * .08, 5 * s); return;
    }
    if (k === 'puffer') {
      const r = Hh * .5;
      c.strokeStyle = ol; c.fillStyle = col2;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * .9, Math.sin(a) * r * .9); c.lineTo(Math.cos(a) * (r + 7 * s), Math.sin(a) * (r + 7 * s)); c.lineWidth = 2.2 * s; c.stroke(); }
      tail(-r * .85, r * .8, r * .55, col);
      body(0, r * 1.05, r); const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, col); g.addColorStop(.65, col); g.addColorStop(1, col2); c.fillStyle = g; c.fill(); c.strokeStyle = ol; c.stroke();
      c.fillStyle = alpha(ol, .35); for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-r * .4 + (i % 3) * r * .35, -r * .45 + (i >> 1) * r * .12, 2 * s, 0, TAU); c.fill(); }
      c.beginPath(); c.arc(r * .95, r * .15, 3 * s, 0, TAU); c.fillStyle = '#ff8a8a'; c.fill(); eye(r * .45, -r * .2, 6 * s); return;
    }
    if (k === 'eel' || k === 'oar') {
      const seg = 18, thick = Hh * (k === 'oar' ? .38 : .5);
      c.beginPath();
      for (let i = 0; i <= seg; i++) { const u = i / seg, x = L * (.5 - u), y = Math.sin(u * 6 - t * 5 + ph) * Hh * .45 * u; c.lineTo(x, y - thick * (1 - u * .8)); }
      for (let i = seg; i >= 0; i--) { const u = i / seg, x = L * (.5 - u), y = Math.sin(u * 6 - t * 5 + ph) * Hh * .45 * u; c.lineTo(x, y + thick * (1 - u * .8)); }
      c.closePath(); const g = c.createLinearGradient(0, -thick, 0, thick); g.addColorStop(0, col); g.addColorStop(1, shade(col, k === 'oar' ? -.2 : .15)); c.fillStyle = g; c.fill(); c.strokeStyle = ol; c.stroke();
      if (k === 'oar') { c.strokeStyle = col2; c.lineWidth = 3 * s; c.beginPath(); for (let i = 1; i < 8; i++) { const u = i / 12; c.moveTo(L * (.5 - u), Math.sin(u * 6 - t * 5 + ph) * Hh * .45 * u - thick); c.lineTo(L * (.5 - u) + 4, Math.sin(u * 6 - t * 5 + ph) * Hh * .45 * u - thick - 14 * s); } c.stroke(); }
      else { c.beginPath(); c.arc(L * .46, thick * .4, thick * 1.1, .1, Math.PI * .95); c.strokeStyle = ol; c.lineWidth = 2.5 * s; c.stroke(); c.fillStyle = col2; c.beginPath(); c.arc(L * .5, -thick * .35, 3 * s, 0, TAU); c.fill(); }
      eye(L * .4, -thick * .35, 4.5 * s); return;
    }
    if (k === 'junk') {
      c.fillStyle = col; c.strokeStyle = ol; c.beginPath(); c.moveTo(-L * .2, -Hh * .5); c.lineTo(L * .05, -Hh * .5); c.lineTo(L * .08, Hh * .1); c.quadraticCurveTo(L * .5, Hh * .1, L * .5, Hh * .45); c.lineTo(-L * .2, Hh * .45); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = col2; c.fillRect(-L * .2, Hh * .3, L * .7, Hh * .15); return;
    }
    if (k === 'sword') {
      c.beginPath(); c.moveTo(L * .5, 0); c.lineTo(L * .3, -2 * s); c.lineTo(L * .3, 2 * s); c.closePath(); c.fillStyle = '#cfd6e6'; c.fill(); c.strokeStyle = ol; c.stroke();
    }
    if (k === 'angler') {
      c.beginPath(); c.moveTo(L * .1, -Hh * .45); c.quadraticCurveTo(L * .35, -Hh * 1.05, L * .55, -Hh * .5); c.strokeStyle = ol; c.lineWidth = 2 * s; c.stroke();
      const gl = c.createRadialGradient(L * .55, -Hh * .5, 1, L * .55, -Hh * .5, 12 * s); gl.addColorStop(0, '#fffbd0'); gl.addColorStop(1, 'rgba(255,242,122,0)'); c.fillStyle = gl; c.beginPath(); c.arc(L * .55, -Hh * .5, 12 * s, 0, TAU); c.fill();
    }
    tail(-L * .38, L * .26, Hh * (k === 'tuna' ? .55 : .42), k === 'lion' || k === 'angel' ? shade(col, .1) : shade(col, -.1));
    if (k === 'lion') {
      c.fillStyle = col2; c.strokeStyle = ol;
      for (let i = 0; i < 7; i++) { const a = -Math.PI * .88 + i * .26; c.beginPath(); c.moveTo(Math.cos(a) * L * .1, Math.sin(a) * Hh * .4); c.lineTo(Math.cos(a) * L * .38 - 6 * s, Math.sin(a) * Hh * 1.05); c.lineTo(Math.cos(a) * L * .1 + 8 * s, Math.sin(a) * Hh * .4); c.closePath(); c.fill(); c.stroke(); }
    }
    if (k === 'angel') {
      c.fillStyle = shade(col, -.08); c.strokeStyle = ol;
      c.beginPath(); c.moveTo(-L * .05, -Hh * .35); c.quadraticCurveTo(-L * .1, -Hh * .85, -L * .42, -Hh * .8); c.quadraticCurveTo(-L * .2, -Hh * .4, -L * .25, -Hh * .25); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-L * .05, Hh * .35); c.quadraticCurveTo(-L * .1, Hh * .85, -L * .42, Hh * .8); c.quadraticCurveTo(-L * .2, Hh * .4, -L * .25, Hh * .25); c.closePath(); c.fill(); c.stroke();
    }
    if (k === 'tuna' || k === 'fish' || k === 'viper' || k === 'lantern' || k === 'sword') {
      c.fillStyle = shade(col, -.15); c.beginPath(); c.moveTo(-L * .05, -Hh * .45); c.quadraticCurveTo(L * .08, -Hh * .85, L * .18, -Hh * .42); c.closePath(); c.fill(); c.strokeStyle = ol; c.stroke();
    }
    c.save(); body(L * .02, L * .4, Hh * .5);
    const g = c.createLinearGradient(0, -Hh * .5, 0, Hh * .5); g.addColorStop(0, shade(col, -.12)); g.addColorStop(.55, col); g.addColorStop(1, k === 'tuna' || k === 'lion' ? col2 : shade(col2, -.1)); c.fillStyle = g; c.fill();
    c.clip();
    if (sp.pat === 'bands' || k === 'lion') { c.fillStyle = k === 'lion' ? '#fff1e0' : '#fff'; for (const bx of [.18, -.08, -.3]) { c.fillRect(L * bx, -Hh, L * .08, Hh * 2); c.strokeStyle = ol; c.lineWidth = 1.4; c.strokeRect(L * bx, -Hh, L * .08, Hh * 2); } }
    if (sp.pat === 'stripe') { c.fillStyle = alpha('#3a5a8c', .55); c.fillRect(-L * .5, -Hh * .15, L, Hh * .12); }
    if (sp.pat === 'belly') { c.fillStyle = col2; c.beginPath(); c.ellipse(L * .05, Hh * .55, L * .4, Hh * .3, 0, 0, TAU); c.fill(); }
    if (sp.pat === 'wave') { c.strokeStyle = alpha(ol, .5); c.lineWidth = 2 * s; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-L * .3 + i * L * .12, -Hh * .5); c.quadraticCurveTo(-L * .24 + i * L * .12, -Hh * .1, -L * .3 + i * L * .12, Hh * .1); c.stroke(); } }
    if (k === 'angel') { c.fillStyle = col2; for (const bx of [.1, -.12]) c.fillRect(L * bx, -Hh, L * .06, Hh * 2); }
    if (k === 'lantern' || k === 'viper') { c.fillStyle = col2; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-L * .25 + i * L * .1, Hh * .28, 1.8 * s, 0, TAU); c.fill(); } }
    c.restore();
    c.beginPath(); c.ellipse(L * .02, 0, L * .4, Hh * .5, 0, 0, TAU); c.strokeStyle = ol; c.lineWidth = Math.max(1.8, 2.2 * s); c.stroke();
    c.fillStyle = alpha('#fff', .35); c.beginPath(); c.ellipse(L * .05, -Hh * .27, L * .2, Hh * .08, -.05, 0, TAU); c.fill();
    c.fillStyle = shade(col, -.1); c.beginPath(); c.moveTo(-L * .05, Hh * .05); c.quadraticCurveTo(-L * .18, Hh * .3 + wag * 3, -L * .02, Hh * .32); c.quadraticCurveTo(L * .02, Hh * .2, -L * .05, Hh * .05); c.fill(); c.strokeStyle = ol; c.lineWidth = 1.6; c.stroke();
    if (k === 'viper') { c.strokeStyle = '#eefaf6'; c.lineWidth = 1.8 * s; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(L * .36 - i * 2.2 * s, Hh * .12); c.lineTo(L * .34 - i * 2.2 * s, Hh * .34); } c.stroke(); }
    c.beginPath(); c.moveTo(L * .4, Hh * .08); c.quadraticCurveTo(L * .35, Hh * .14, L * .3, Hh * .1); c.strokeStyle = ol; c.lineWidth = 1.6; c.stroke();
    eye(L * (k === 'puffer' ? .28 : .27), -Hh * .1, Math.max(3, Hh * (k === 'viper' || k === 'lantern' ? .2 : .15)));
    if (gold) { c.strokeStyle = '#fff'; c.lineWidth = 1.6; const q = (t * 2 + ph) % 3; if (q < 1) { const x = L * (.4 - q * .8); c.beginPath(); c.moveTo(x - 5, -Hh * .3); c.lineTo(x + 5, -Hh * .3); c.moveTo(x, -Hh * .3 - 5); c.lineTo(x, -Hh * .3 + 5); c.stroke(); } }
  };

  const drawBoat = (c, x, t, tier, bob) => {
    c.save(); c.translate(x, bob);
    const hull = ['#c1432c', '#2f6db5', '#3d4b5c', '#e8edf2'][tier], trim = ['#fff', '#ffcf5c', '#e8c547', '#2f6db5'][tier];
    const s = [1, 1.25, 1.6, 1.9][tier];
    c.scale(s, s);
    c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438';
    if (tier >= 2) { c.fillStyle = tier === 3 ? '#f4f7fa' : '#d9e0e8'; c.beginPath(); c.moveTo(-26, -34); c.lineTo(10, -34); c.lineTo(10, -8); c.lineTo(-26, -8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#7fd0ff'; c.fillRect(-22, -30, 10, 12); c.fillRect(-8, -30, 10, 12); c.strokeRect(-22, -30, 10, 12); c.strokeRect(-8, -30, 10, 12); c.fillStyle = '#e63946'; c.fillRect(-14, -44, 12, 10); c.strokeRect(-14, -44, 12, 10); }
    c.beginPath(); c.moveTo(-72, -16); c.lineTo(72, -16); c.quadraticCurveTo(62, 14, 40, 18); c.lineTo(-44, 18); c.quadraticCurveTo(-66, 14, -72, -16); c.closePath();
    const g = c.createLinearGradient(0, -16, 0, 18); g.addColorStop(0, shade(hull, .12)); g.addColorStop(1, shade(hull, -.18)); c.fillStyle = g; c.fill(); c.stroke();
    c.fillStyle = trim; c.beginPath(); c.moveTo(-70, -14); c.lineTo(70, -14); c.lineTo(68, -8); c.lineTo(-68, -8); c.closePath(); c.fill(); c.stroke();
    if (tier < 2) {
      c.fillStyle = '#f4c7a1'; c.beginPath(); c.arc(-22, -50, 11, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(-22, -57, 20, 5, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(-22, -58, 10, Math.PI, TAU); c.fill(); c.stroke();
      c.fillStyle = '#222'; c.beginPath(); c.arc(-18, -51, 1.8, 0, TAU); c.fill();
      c.fillStyle = '#3a86ff'; c.beginPath(); c.moveTo(-34, -16); c.quadraticCurveTo(-36, -44, -22, -42); c.quadraticCurveTo(-8, -44, -10, -16); c.closePath(); c.fill(); c.stroke();
    }
    const rx = tier < 2 ? 52 : 70;
    c.strokeStyle = '#2a2438'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(tier < 2 ? -8 : 20, tier < 2 ? -30 : -14); c.quadraticCurveTo(24, -64, rx, -52); c.stroke();
    c.strokeStyle = '#a0703c'; c.lineWidth = 2.6; c.stroke();
    c.restore();
    return [x + (tier < 2 ? 52 : 70) * s, bob - 52 * s];
  };

  const mountFishing = (root, api) => {
    const W = 960, H = 600, S = makeStage(api, W, H), c = S.ctx, au = S.au;
    const music = makeMusic(au, { bpm: 92, root: 220, scale: [0, 2, 4, 7, 9], pat: [4, -1, 2, 4, 5, -1, 4, 2, 0, -1, 2, 4, 2, -1, -1, -1], bass: [0, 3, 4, 2], vol: .03 });
    const defSave = { coins: 0, lv: { depth: 0, cap: 0, val: 0, reel: 0, off: 0 }, hold: [], dex: {}, auto: false, hasAuto: false, last: Date.now(), earned: 0, casts: 0, bestHaul: 0, deepest: 0, mk: {}, tut: 0, mus: true, sold: 0, mkT: 0 };
    const sv = svOnly(defSave, svFix(defSave, api.load()));
    for (const k of Object.keys(defSave.lv)) sv.lv[k] = clamp(Math.floor(sv.lv[k]) || 0, 0, TF_UP[k].max);
    sv.hold = sv.hold.filter(h => h && typeof h === 'object' && FBY[h.id] && isFinite(h.v) && isFinite(h.size)).slice(0, 400);
    for (const k of Object.keys(sv.dex)) { const q = sv.dex[k]; if (!q || typeof q !== 'object' || Array.isArray(q) || !FBY[k]) delete sv.dex[k]; else sv.dex[k] = { n: clamp(Math.floor(+q.n || 0), 0, 1e9), best: clamp(+q.best || 0, 0, 10), gold: clamp(Math.floor(+q.gold || 0), 0, 1e9) }; }
    for (const k of ['casts', 'bestHaul', 'deepest', 'tut', 'sold']) sv[k] = clamp(+sv[k] || 0, 0, 1e15);
    if (typeof sv.mkT !== 'number' || !isFinite(sv.mkT)) sv.mkT = 0;
    for (const k of Object.keys(sv.mk)) if (typeof sv.mk[k] !== 'number' || !isFinite(sv.mk[k]) || sv.mk[k] <= 0) delete sv.mk[k];
    sv.coins = Math.max(0, sv.coins); sv.earned = Math.max(0, sv.earned);
    if (sv.last > Date.now()) sv.last = Date.now();
    if (!sv.mus && music.on) music.toggle();
    const persist = () => { sv.last = Date.now(); api.save(sv); if (Date.now() - lastSub > 30000) { lastSub = Date.now(); api.submit(sv.earned); } };
    const maxM = () => tfDepth(sv.lv.depth), maxPx = () => maxM() * TF_PXM;
    const capN = () => tfCap(sv.lv.cap);
    const reel = () => 1 + .06 * sv.lv.reel;
    const diveTime = () => (4 + .5 * Math.sqrt(maxM())) / reel();
    const tier = () => { let t = 0; BOATS.forEach((b, i) => { if (maxM() >= b[0]) t = i; }); return t; };
    const mult = id => sv.mk[id] || 1;
    const sellPrice = h => Math.max(1, Math.round(h.v * mult(h.id)));
    const holdValue = () => sv.hold.reduce((a, h) => a + sellPrice(h), 0);
    const estHaul = () => {
      const r = mulberry(7), fs = tfSpawn(maxM(), sv.lv.val, r);
      fs.sort((a, b) => b.val - a.val);
      return fs.slice(0, capN()).reduce((a, f) => a + (f.gold ? f.val * .3 : f.val), 0) * .72;
    };
    const castSecs = () => diveTime() * 1.6 + 3.2;
    const offRate = () => estHaul() / castSecs() * tfOffFrac(sv.lv.off);

    const sPop = (...a) => { S.mkScr = true; S.pop(...a); S.mkScr = false; };
    let lastSub = 0;
    let state = 'idle', hook = { x: W / 2, y: 0, tx: W / 2, vx: 0 }, fishes = [], hooked = [], camY = -170, t0 = 0, haulQ = [], haulT = 0, haulTot = 0, haulN = 0;
    let modal = null, scrollY = 0, trail = [], bubbles = [], snow = [], clouds = [], gulls = [], shakeT = 0, idleT = 0, comboN = 0, fullFlash = 0, coinFly = [], sellT = 0, msg = null, coinsShown = sv.coins, depthShown = 0, newDex = [], lastTier = tier();
    for (let i = 0; i < 70; i++) snow.push({ x: rnd(0, W), y: rnd(0, 2000), r: rnd(1, 2.6), s: rnd(.3, 1) });
    for (let i = 0; i < 6; i++) clouds.push({ x: rnd(0, W), y: rnd(10, 110), s: rnd(.6, 1.4), v: rnd(4, 10) });
    for (let i = 0; i < 3; i++) gulls.push({ x: rnd(0, W), y: rnd(30, 120), ph: rnd(0, TAU), v: rnd(20, 40) });
    let skyT = Math.random() * 100;

    const offline = () => {
      const el = Math.max(0, (Date.now() - (sv.last || Date.now())) / 1000);
      if (el < 45 || sv.casts < 2) return;
      const cap = tfOffHours(sv.lv.off) * 3600, secs = Math.min(el, cap), earn = Math.floor(offRate() * secs);
      if (earn < 1) return;
      sv.coins += earn; sv.earned += earn;
      modal = { k: 'welcome', earn, secs, capped: el > cap, t: 0 };
    };
    offline();
    if (!sv.hasAuto) sv.auto = false;
    const startHint = () => { if (sv.tut < 3 && !modal) msg = { s: sv.tut === 0 ? 'Tap or press Space to cast the hook' : sv.tut === 1 ? 'Steer with the mouse or A/D and dodge fish going down' : 'Fish you meet on the way up are caught', t: 0 }; };
    startHint();

    const cast = () => {
      if (state !== 'idle' || modal) return;
      fishes = tfSpawn(maxM(), sv.lv.val);
      hooked = []; hook.y = 0; hook.vx = 0; state = 'drop'; t0 = 0; comboN = 0; trail = [];
      sv.casts++;
      au.noise(.35, .12, 1400, 0, 'bandpass', 500); au.tone(520, .16, 'sine', .06, 180);
      S.ring(hook.x, 8, 4, 36, '#fff', .5, 3);
      for (let i = 0; i < 10; i++) bubbles.push({ x: hook.x + rnd(-8, 8), y: rnd(0, 10), r: rnd(2, 5), v: rnd(30, 90), life: rnd(.6, 1.4), t: 0 });
      if (msg) msg = null;
    };
    const endCast = () => {
      state = 'haul'; haulQ = hooked.slice(); hooked = []; haulT = 0; haulTot = 0; haulN = 0;
      hook.y = 0;
    };
    const finishHaul = () => {
      if (haulTot > sv.bestHaul) sv.bestHaul = haulTot;
      sPop(W / 2, 150, haulN ? tr('HAUL  {n} fish  {m}', { n: haulN, m: money(haulTot) }) : 'Nothing this time!', haulN ? '#fff' : '#ffd0d0', 30, { life: 1.8, vy: -20 });
      state = 'idle'; idleT = 0;
      if (sv.tut < 3) { sv.tut++; startHint(); }
      if (sv.auto && sv.hasAuto) sellAll(true);
      persist();
      const nt = tier(); if (nt !== lastTier) { lastTier = nt; msg = { s: tr('New boat: {b}!', { b: tr(BOATS[nt][1]) }), t: 0 }; au.tone(523, .5, 'triangle', .08, 1046); S.mkScr = true; S.confetti(W / 2, 260, 40); S.mkScr = false; }
    };
    const sellAll = quiet => {
      if (!sv.hold.length) return;
      const tot = holdValue();
      sv.coins += tot; sv.earned += tot; sv.sold += sv.hold.length;
      sv.hold = []; sellT = .01;
      au.tone(880, .18, 'square', .05, 1320); au.tone(1175, .25, 'sine', .06, 1760, .09); au.noise(.2, .05, 5000, 0, 'highpass');
      sPop(150, 105, '+' + money(tot), '#ffe14d', 30, { life: 1.4 });
      for (let i = 0; i < 14; i++) coinFly.push({ x: 160 + rnd(-30, 30), y: 115, t: -i * .03, vx: rnd(-40, 40) });
      persist();
    };
    const sellOne = id => {
      const list = sv.hold.filter(h => h.id === id); if (!list.length) return;
      const tot = list.reduce((a, h) => a + sellPrice(h), 0);
      sv.hold = sv.hold.filter(h => h.id !== id); sv.coins += tot; sv.earned += tot; sv.sold += list.length;
      au.tone(880, .15, 'square', .05, 1320); sPop(S.mx, S.my - 10, '+' + money(tot), '#ffe14d', 22); persist();
    };
    const upCost = k => TF_UP[k].cost(sv.lv[k]);
    const buy = k => {
      const U = TF_UP[k]; if (sv.lv[k] >= U.max) return;
      const cst = upCost(k); if (sv.coins < cst) { au.tone(160, .15, 'sawtooth', .05); sPop(S.mx, S.my - 20, 'Not enough coins', '#ff9b9b', 16); return; }
      sv.coins -= cst; sv.lv[k]++;
      au.tone(660, .12, 'square', .05, 990); au.tone(990, .2, 'sine', .07, 1480, .08);
      S.mkScr = true; S.spark(S.mx, S.my, 14, ['#ffe14d', '#fff', '#7ff0b2']); S.ring(S.mx, S.my, 6, 50, '#ffe14d', .5); S.mkScr = false;
      if (k === 'depth') { sv.deepest = Math.max(sv.deepest, 0); }
      persist();
    };
    const buyAuto = () => {
      if (sv.hasAuto) { sv.auto = !sv.auto; au.tone(sv.auto ? 800 : 400, .12, 'square', .04); persist(); return; }
      if (sv.coins < AUTO_COST) { au.tone(160, .15, 'sawtooth', .05); sPop(S.mx, S.my - 20, 'Not enough coins', '#ff9b9b', 16); return; }
      sv.coins -= AUTO_COST; sv.hasAuto = true; sv.auto = true; au.tone(660, .2, 'triangle', .07, 1320); S.mkScr = true; S.confetti(S.mx, S.my, 24); S.mkScr = false; persist();
    };

    const hookRad = 15;
    const stepFish = dt => {
      for (const f of fishes) {
        if (f.hooked) continue;
        f.x += f.dir * f.v * dt; f.ph += dt;
        if (f.x > W + 120) f.x = -120; else if (f.x < -120) f.x = W + 120;
      }
    };
    const tryHook = () => {
      if (hooked.length >= capN()) return;
      for (const f of fishes) {
        if (f.hooked) continue;
        const L = f.sp.len * f.size * .5 + hookRad - 4, Hh = f.sp.h * f.size * .5 + hookRad - 2;
        const dx = (f.x - hook.x) / L, dy = (f.y + Math.sin(f.ph * 2) * 4 - hook.y) / Hh;
        if (dx * dx + dy * dy <= 1) {
          f.hooked = true; f.hx = f.x; f.hy = f.y; hooked.push(f); comboN++;
          const pitch = Math.min(1900, 520 * Math.pow(1.07, hooked.length));
          au.tone(pitch, .12, 'triangle', .07, pitch * 1.5); au.noise(.1, .04, 3000, 0, 'bandpass');
          S.pop(f.x, f.y - Hh - 6 - camY * 0, `+${short(f.val)}`, f.gold ? '#ffe14d' : '#fff', f.gold ? 24 : 18, { life: .8 });
          S.ring(f.x, f.y, 6, 34, '#fff', .35, 2.5); S.spark(f.x, f.y, 6, f.gold ? ['#ffe14d', '#fff'] : ['#fff', '#aef'], 140, 200, .5);
          if (state === 'drop') { shakeT = .12; S.shake = Math.max(S.shake, 5); }
          if (hooked.length >= capN()) { fullFlash = 1; au.tone(1200, .25, 'sine', .07, 600); S.pop(hook.x, hook.y - 40, 'FULL!', '#ffb703', 28); if (state === 'drop') { state = 'rise'; } }
          if (hooked.length >= capN()) break;
        }
      }
    };
    const aiSteer = dt => {
      const mxp = maxPx();
      if (state === 'drop') {
        let best = hook.tx, bs = -1e9;
        for (let x = 60; x <= W - 60; x += 30) {
          let sc = -Math.abs(x - hook.x) * .12, near = 1e9;
          for (const f of fishes) {
            if (f.hooked) continue;
            const dy = f.y - hook.y;
            if (dy < -30 || dy > 230) continue;
            const reach = f.sp.len * f.size * .5 + 20 + Math.abs(f.v) * dy / 220 * .9;
            const g = Math.abs(f.x - x) - reach;
            if (g < near) near = g;
          }
          sc += Math.min(near, 80) * 2;
          if (sc > bs) { bs = sc; best = x; }
        }
        hook.tx = lerp(hook.tx, best, Math.min(1, dt * 3));
      } else if (state === 'rise') {
        let tgt = null, bd = 1e9;
        for (const f of fishes) {
          if (f.hooked) continue;
          const dy = hook.y - f.y;
          if (dy < 0 || dy > 260) continue;
          const sc = dy - f.val * .002;
          if (sc < bd) { bd = sc; tgt = f; }
        }
        hook.tx = tgt ? lerp(hook.tx, tgt.x + tgt.dir * tgt.v * .25, Math.min(1, dt * 3.5)) : lerp(hook.tx, W / 2 + 60, dt * .8);
      }
    };

    const update = dt => {
      S.t += dt; skyT += dt;
      if (msg) msg.t += dt;
      if (music) music.update(dt);
      mk(dt);
      if (modal) {
        if (modal.k === 'welcome') modal.t += dt;
        stepFish(dt);
        return;
      }
      const inPlay = state === 'drop' || state === 'rise';
      if (state === 'idle') {
        idleT += dt;
        if (sv.auto && sv.hasAuto && idleT > .9 && !modal) cast();
        hook.x = lerp(hook.x, boatTip[0], Math.min(1, dt * 6)); hook.tx = hook.x;
      }
      if (inPlay) {
        if (sv.auto && sv.hasAuto && !S.down && !S.keys.size) aiSteer(dt);
        else {
          let dx = 0;
          if (S.keys.has('ArrowLeft') || S.keys.has('KeyA')) dx -= 1;
          if (S.keys.has('ArrowRight') || S.keys.has('KeyD')) dx += 1;
          if (dx) hook.tx = clamp(hook.tx + dx * 620 * dt, 20, W - 20);
          else if (S.down || (!S.touch && S.mx > 0 && S.mx < W)) hook.tx = clamp(S.mx, 20, W - 20);
        }
        const ax = (hook.tx - hook.x) * 14 - hook.vx * 6.5;
        hook.vx += ax * dt; hook.vx = clamp(hook.vx, -560, 560); hook.x = clamp(hook.x + hook.vx * dt, 14, W - 14);
        const spd = maxPx() / diveTime();
        if (state === 'drop') {
          hook.y += spd * dt * (1 + Math.min(.35, hook.y / maxPx() * .35));
          if (hook.y >= maxPx()) { hook.y = maxPx(); state = 'rise'; S.ring(hook.x, hook.y, 4, 40, '#9ff', .5); au.tone(300, .25, 'sine', .05, 150); sv.deepest = Math.max(sv.deepest, maxM()); }
        } else {
          const full = hooked.length >= capN();
          hook.y -= spd * dt * (full ? 2.8 : 1.7);
          if (hook.y <= 0) { hook.y = 0; endCast(); }
        }
        tryHook();
        stepFish(dt);
        trail.push({ x: hook.x, y: hook.y, t: 0 }); if (trail.length > 24) trail.shift();
        if (Math.random() < dt * 14) bubbles.push({ x: hook.x + rnd(-6, 6), y: hook.y - 6, r: rnd(1.5, 4), v: rnd(30, 70), life: rnd(.8, 1.6), t: 0 });
        hooked.forEach((f, i) => {
          const a = i * 2.4 + S.t * 2.2, rr = 14 + Math.sqrt(i) * 13;
          const tx = hook.x + Math.cos(a) * rr * .9, ty = hook.y - 20 - Math.abs(Math.sin(a)) * rr * .9 - Math.floor(i / 3) * 6;
          f.x = lerp(f.x, tx, Math.min(1, dt * 14)); f.y = lerp(f.y, ty, Math.min(1, dt * 14));
        });
      }
      if (state === 'haul') {
        haulT += dt;
        while (haulQ.length && haulT >= .09 * (haulN + 1) * .9) {
          const f = haulQ.shift(); haulN++; haulTot += f.val;
          const id = f.sp.id;
          sv.hold.push({ id, v: f.val, size: f.size, gold: f.gold });
          const dx = sv.dex[id] || (sv.dex[id] = { n: 0, best: 0, gold: 0 });
          if (!dx.n) { newDex.push(f.sp.n); sPop(W / 2, 200 + newDex.length * 30, tr('NEW: {f}!', { f: tr(f.sp.n) }), '#9ef0ff', 26, { life: 1.8, vy: -15 }); au.tone(784, .15, 'triangle', .07); au.tone(1047, .3, 'triangle', .07, 0, .12); }
          dx.n++; dx.best = Math.max(dx.best, f.size); if (f.gold) dx.gold++;
          const pit = Math.min(2200, 480 * Math.pow(1.045, haulN));
          au.tone(pit, .1, 'sine', .08, pit * 1.6); au.noise(.05, .04, 4000, 0, 'highpass');
          const big = f.val >= 500 || f.gold;
          S.pop(boatTip[0] - 70 + rnd(-24, 24), boatTip[1] + 10 - 40, '+' + short(f.val), f.gold ? '#ffe14d' : f.val >= 1000 ? '#ffb347' : '#fff', big ? 26 : 19, { life: .9, vy: -90 });
          S.spark(boatTip[0] - 70, 10, 5, f.gold ? ['#ffe14d', '#fff'] : ['#fff', '#8ef'], 150, 300, .5);
          if (big) { S.shake = 6; S.confetti(boatTip[0] - 60, 0, 8); }
        }
        if (!haulQ.length && haulT > .09 * haulN * .9 + .25) finishHaul();
      }
      coinsShown = lerp(coinsShown, sv.coins, Math.min(1, dt * 9)); if (Math.abs(coinsShown - sv.coins) < 1) coinsShown = sv.coins;
      if (fullFlash > 0) fullFlash -= dt * 2.5;
      if (sellT > 0) sellT += dt;
    };
    const mk = dt => {
      sv.mkT = (sv.mkT || 0) + dt;
      if (sv.mkT > 40) {
        sv.mkT = 0;
        FISH.forEach(f => { const m = sv.mk[f.id] || 1; sv.mk[f.id] = clamp(m + (1 - m) * .18 + rnd(-.16, .2), .65, 1.7); });
      }
    };

    let boatTip = [W / 2 + 62, -50];
    const depthCol = d => {
      const st = [[0, '#58d0ee'], [60, '#2fa3de'], [200, '#1c64b5'], [500, '#12388a'], [1000, '#0a1d58'], [2000, '#050f33'], [3500, '#02050f']];
      let i = 0; while (i < st.length - 2 && d > st[i + 1][0]) i++;
      return mix(st[i][1], st[i + 1][1], clamp((d - st[i][0]) / (st[i + 1][0] - st[i][0]), 0, 1));
    };
    const drawSky = sy => {
      const g = c.createLinearGradient(0, 0, 0, sy); g.addColorStop(0, '#74c8ff'); g.addColorStop(1, '#d6f3ff'); c.fillStyle = g; c.fillRect(0, 0, W, sy + 2);
      c.fillStyle = '#fff6b0'; c.beginPath(); c.arc(790, sy - 120 - Math.sin(skyT * .02) * 6, 46, 0, TAU); c.fill(); c.fillStyle = alpha('#fff6b0', .35); c.beginPath(); c.arc(790, sy - 120, 70, 0, TAU); c.fill();
      for (const cl of clouds) {
        cl.x += cl.v * .016; if (cl.x > W + 120) cl.x = -120;
        const x = cl.x, y = sy - 130 + cl.y * .55 - 20;
        c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(x, y, 22 * cl.s, 0, TAU); c.arc(x + 24 * cl.s, y - 8 * cl.s, 28 * cl.s, 0, TAU); c.arc(x + 52 * cl.s, y, 22 * cl.s, 0, TAU); c.rect(x, y, 52 * cl.s, 22 * cl.s); c.fill();
      }
      for (const gl of gulls) {
        gl.x += gl.v * .016; if (gl.x > W + 40) gl.x = -40;
        const x = gl.x, y = sy - 90 + gl.y * .4 + Math.sin(skyT + gl.ph) * 6, fl = Math.sin(skyT * 6 + gl.ph) * 5;
        c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 12, y + fl); c.quadraticCurveTo(x - 5, y - 6, x, y); c.quadraticCurveTo(x + 5, y - 6, x + 12, y + fl); c.stroke();
      }
    };
    const drawWorld = () => {
      const surf = -camY;
      if (surf > 0) drawSky(surf);
      const wy0 = Math.max(0, surf), top = camY, bot = camY + H;
      const dTop = Math.max(0, top) / TF_PXM, dBot = bot / TF_PXM;
      const g = c.createLinearGradient(0, wy0, 0, H), span = H - wy0;
      for (let i = 0; i <= 8; i++) { const u = i / 8; g.addColorStop(u, depthCol(Math.max(0, (camY + wy0 + u * span) / TF_PXM))); }
      c.fillStyle = g; c.fillRect(0, wy0, W, H - wy0);
      c.save(); c.translate(0, -camY);
      const dm = Math.max(0, camY) / TF_PXM;
      const rayA = clamp(1 - dm / 220, 0, 1) * .22;
      if (rayA > .01) {
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 6; i++) { const x = 90 + i * 170 + Math.sin(S.t * .5 + i * 2) * 36; const g2 = c.createLinearGradient(0, 0, 0, 520); g2.addColorStop(0, alpha('#ffffff', rayA)); g2.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g2; c.beginPath(); c.moveTo(x - 24, 0); c.lineTo(x + 24, 0); c.lineTo(x + 100 + Math.sin(S.t * .4 + i) * 30, 520); c.lineTo(x - 70, 520); c.closePath(); c.fill(); }
        c.restore();
      }
      const surfaceWave = (y, col, amp, ph) => { c.beginPath(); c.moveTo(0, y + 30); for (let x = 0; x <= W; x += 16) c.lineTo(x, y + Math.sin(x * .03 + S.t * 1.6 + ph) * amp); c.lineTo(W, y + 30); c.closePath(); c.fillStyle = col; c.fill(); };
      for (const p of snow) {
        const wy = camY + (((p.y - S.t * 6 * p.s - camY * (.25 + p.s * .3)) % (H + 40) + (H + 40)) % (H + 40)) - 20;
        if (wy < 8) continue;
        c.globalAlpha = .35 + p.s * .4; c.fillStyle = '#d9f6ff'; c.beginPath(); c.arc(p.x + Math.sin(S.t * .6 + p.y) * 8, wy, p.r, 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
      for (let m = 50; m <= maxM() + 50; m += m < 200 ? 25 : m < 1000 ? 50 : 100) {
        const y = m * TF_PXM; if (y < top - 20 || y > bot + 20) continue;
        c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]);
        S.text(m + ' m', 14, y - 10, 15, 'rgba(255,255,255,.55)', 'left', null, 800);
      }
      const floor = maxPx() + 70;
      if (bot > floor - 40) {
        c.fillStyle = '#c7a86a'; c.beginPath(); c.moveTo(0, floor); for (let x = 0; x <= W; x += 20) c.lineTo(x, floor + Math.sin(x * .02) * 8 + (x % 80 === 0 ? -4 : 0)); c.lineTo(W, floor + 400); c.lineTo(0, floor + 400); c.closePath();
        const gs = c.createLinearGradient(0, floor - 10, 0, floor + 200); gs.addColorStop(0, '#d9bf86'); gs.addColorStop(1, '#8c7240'); c.fillStyle = gs; c.fill(); c.strokeStyle = '#4a3a1c'; c.lineWidth = 3; c.stroke();
        const deepc = depthCol(maxM());
        for (let i = 0; i < 9; i++) { const x = 60 + i * 110 + (i % 3) * 14, h = 40 + (i * 37) % 60; c.strokeStyle = mix('#2fa86a', deepc, .55); c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, floor + 4); for (let j = 1; j <= 5; j++) c.lineTo(x + Math.sin(S.t * 1.2 + j + i) * 6 * (j / 5), floor - h * j / 5); c.stroke(); }
        for (let i = 0; i < 5; i++) { const x = 100 + i * 190, cc = ['#ff6b8b', '#ff9f43', '#c77dff', '#4dd4ac', '#ff6b6b'][i]; c.fillStyle = mix(cc, deepc, .4); c.strokeStyle = shade(cc, -.5); c.lineWidth = 3; c.beginPath(); c.moveTo(x - 24, floor + 6); c.quadraticCurveTo(x - 30, floor - 30, x - 14, floor - 38); c.quadraticCurveTo(x - 8, floor - 18, x, floor - 44); c.quadraticCurveTo(x + 10, floor - 18, x + 16, floor - 36); c.quadraticCurveTo(x + 34, floor - 28, x + 26, floor + 6); c.closePath(); c.fill(); c.stroke(); }
        c.fillStyle = '#7a6a50'; c.strokeStyle = '#2a2438'; c.lineWidth = 3; for (const [x, w] of [[300, 50], [640, 70], [860, 40]]) { c.beginPath(); c.ellipse(x, floor + 10, w, w * .5, 0, Math.PI, TAU); c.fill(); c.stroke(); }
        S.text('Ocean floor', W / 2, floor + 60, 20, 'rgba(255,255,255,.65)', 'center', null, 800);
        S.text('Buy Line Length to dive deeper', W / 2, floor + 88, 14, 'rgba(255,255,255,.5)', 'center', null, 700);
      }
      const bob = Math.sin(S.t * 1.7) * 3;
      surfaceWave(0, alpha('#8fe3ff', .5), 4, 0);
      boatTip = drawBoat(c, W / 2, S.t, tier(), bob - 10 + 4);
      surfaceWave(6, alpha('#2fa3de', .55), 5, 2);
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 14) c[x ? 'lineTo' : 'moveTo'](x, Math.sin(x * .03 + S.t * 1.6) * 4); c.stroke();
      for (const f of fishes) {
        if (f.hooked) continue;
        const sy = f.y - camY; if (sy < -80 || sy > H + 80) continue;
        const d = f.dir;
        c.save(); c.translate(f.x, f.y + Math.sin(f.ph * 2) * 4); c.scale(d, 1);
        if (f.sp.k === 'angler' || f.sp.k === 'lantern') { c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(0, 0, 4, 0, 0, 60); gl.addColorStop(0, alpha(f.sp.c2, .28)); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
        if (f.gold) { c.globalCompositeOperation = 'lighter'; const gl = c.createRadialGradient(0, 0, 4, 0, 0, 55); gl.addColorStop(0, 'rgba(255,214,70,.55)'); gl.addColorStop(1, 'rgba(255,214,70,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, 55, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
        drawFishBody(c, f.sp, f.size, S.t, f.ph, f.gold);
        c.restore();
      }
      if (state !== 'idle') {
        if (state !== 'haul') {
          c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); trail.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p.x, p.y)); c.stroke();
          c.strokeStyle = '#f5f1e6'; c.lineWidth = 2; c.beginPath(); c.moveTo(boatTip[0], boatTip[1]); const mx = (boatTip[0] + hook.x) / 2, my = Math.min(hook.y, 80) * .5; c.quadraticCurveTo(mx, my + 20, hook.x, hook.y - 14); c.stroke();
        }
      } else {
        c.strokeStyle = '#f5f1e6'; c.lineWidth = 2; c.beginPath(); c.moveTo(boatTip[0], boatTip[1]); c.lineTo(boatTip[0], boatTip[1] + 30); c.stroke();
      }
      if (state === 'idle' || state === 'drop' || state === 'rise') {
        c.save(); c.translate(hook.x, state === 'idle' ? boatTip[1] + 30 : hook.y);
        c.strokeStyle = '#d6dde6'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, 4); c.arc(-7, 4, 7, 0, Math.PI * .95); c.stroke(); c.strokeStyle = '#6a7686'; c.lineWidth = 1.5; c.stroke();
        c.fillStyle = '#ff5d5d'; c.beginPath(); c.ellipse(-12, 3, 3, 2, 0, 0, TAU); c.fill();
        c.restore();
      }
      for (const f of hooked) {
        c.save(); c.translate(f.x, f.y); c.rotate(Math.sin(S.t * 8 + f.ph) * .3 + (state === 'drop' ? Math.PI / 2 : -Math.PI / 2 + .0) * 0 + Math.PI / 2 * (f.x > hook.x ? 1 : -1) * .5); c.scale(f.dir, 1);
        drawFishBody(c, f.sp, f.size, S.t * 1.6, f.ph, f.gold); c.restore();
      }
      if (state === 'haul') {
        for (const f of haulQ) { c.save(); c.translate(boatTip[0] - 50, boatTip[1] + 20); c.rotate(Math.sin(S.t * 9 + f.ph) * .4); drawFishBody(c, f.sp, f.size * .7, S.t * 2, f.ph, f.gold); c.restore(); break; }
      }
      for (const b of bubbles) { c.globalAlpha = Math.max(0, 1 - b.t / b.life) * .8; c.strokeStyle = '#d6f7ff'; c.lineWidth = 1.6; c.beginPath(); c.arc(b.x + Math.sin(b.t * 6 + b.r) * 3, b.y, b.r, 0, TAU); c.stroke(); }
      c.globalAlpha = 1;
      S.drawFx(false);
      c.restore();
      const dd = (camY + H * .5) / TF_PXM;
      const vg = c.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .95); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,10,30,${clamp(.15 + dd / 1500, 0, .55)})`); c.fillStyle = vg; c.fillRect(0, 0, W, H);
    };

    const upIcon = (k, x, y, r = 16) => {
      c.save(); c.translate(x, y); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#2a2438'; c.lineWidth = 3;
      if (k === 'depth') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .8, -r * .1); c.lineTo(r * .3, -r * .1); c.lineTo(r * .3, r); c.lineTo(-r * .3, r); c.lineTo(-r * .3, -r * .1); c.lineTo(-r * .8, -r * .1); c.closePath(); c.scale(1, -1); c.fill(); c.stroke(); }
      else if (k === 'cap') { c.fillStyle = '#fff'; drawFishBody(c, FBY.minnow, .85, 0, 0, false); }
      else if (k === 'val') icoCoin(c, 0, 0, r);
      else if (k === 'reel') { c.fillStyle = '#e8eef5'; c.beginPath(); c.arc(0, 0, r * .85, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#6a7686'; c.beginPath(); c.arc(0, 0, r * .3, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(r * .3, 0); c.lineTo(r * 1.1, -r * .4); c.stroke(); }
      else if (k === 'off') { c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r * .9, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -r * .55); c.lineTo(0, 0); c.lineTo(r * .4, r * .3); c.stroke(); }
      c.restore();
    };
    const drawUpgradeBar = () => {
      const keys = ['depth', 'cap', 'val', 'reel', 'off'];
      const bw = 142, gap = 8, x0 = 14, y = H - 104;
      keys.forEach((k, i) => {
        const U = TF_UP[k], lv = sv.lv[k], x = x0 + i * (bw + gap), maxed = lv >= U.max, cst = U.cost(lv), can = sv.coins >= cst && !maxed;
        const pulse = can ? .5 + Math.sin(S.t * 5 + i) * .5 : 0;
        S.panel(x, y, bw, 92, { fill: '#fff8e7', r: 14, lw: 3, sh: 4 });
        c.save(); rrp(c, x + 3, y + 3, bw - 6, 24, 11); c.fillStyle = can ? '#7bd88f' : '#ffd5a0'; c.fill(); c.restore();
        upIcon(k === 'cap' ? 'cap' : k, x + 20, y + 15, 9);
        S.text(U.n, x + 38 + (bw - 38) / 2 - 2, y + 15, S.fit(U.n, bw - 52, 13), '#2a2438', 'center', null, 900);
        S.text(maxed ? 'MAX' : U.eff(lv) + '  >  ' + U.eff(lv + 1), x + bw / 2, y + 40, S.fit(maxed ? 'MAX' : U.eff(lv) + ' > ' + U.eff(lv + 1), bw - 10, 12), '#5a4a6a', 'center', null, 800);
        S.text(tr('Lv {n}', { n: lv + 1 }), x + bw / 2, y + 55, 11, '#8a7a9a', 'center', null, 800);
        if (S.btn(x + 8, y + 62, bw - 16, 24, maxed ? 'MAXED' : money(cst), { color: can ? '#3ecf6c' : '#c9c1d6', size: 14, enabled: can, r: 10 })) buy(k);
        if (pulse) { c.save(); c.globalAlpha = pulse * .5; rrp(c, x - 2, y - 2, bw + 4, 96, 16); c.strokeStyle = '#7bff9a'; c.lineWidth = 3; c.stroke(); c.restore(); }
      });
      const x = x0 + 5 * (bw + gap), w = W - x - 14;
      S.panel(x, y, w, 92, { fill: '#e9f6ff', r: 14, lw: 3, sh: 4 });
      S.text('Auto-Fisher', x + w / 2, y + 17, 13, '#2a2438', 'center', null, 900);
      S.text(sv.hasAuto ? (sv.auto ? 'Casting for you' : 'Paused') : 'Fishes by itself', x + w / 2, y + 38, 11, '#5a4a6a', 'center', null, 800);
      if (S.btn(x + 8, y + 52, w - 16, 32, sv.hasAuto ? (sv.auto ? 'ON' : 'OFF') : money(AUTO_COST), { color: sv.hasAuto ? (sv.auto ? '#3ecf6c' : '#8a7fa8') : sv.coins >= AUTO_COST ? '#3ecf6c' : '#c9c1d6', size: 16, enabled: sv.hasAuto || sv.coins >= AUTO_COST, r: 10 })) buyAuto();
    };
    const hudBtn = (x, y, label, fn, o = {}) => { if (S.btn(x, y, o.w || 92, 36, label, Object.assign({ color: '#5e7ce2', size: 14, r: 12 }, o))) fn(); };
    const drawHud = () => {
      S.panel(14, 12, 236, 46, { fill: '#2a2a44', line: '#14122a', r: 23, lw: 3, sh: 4 });
      icoCoin(c, 40, 35, 16); S.text(short(coinsShown), 62, 36, S.fit(short(coinsShown), 170, 26), '#ffe14d', 'left', '#14122a');
      const hv = holdValue(), hn = sv.hold.length;
      if (hn) {
        S.panel(14, 70, 236, 76, { fill: '#fff8e7', r: 16, lw: 3, sh: 4 });
        S.text(tr('Catch: {n} fish', { n: hn }), 28, 88, 15, '#2a2438', 'left', null, 900);
        S.text(tr('worth {m}', { m: money(hv) }), 28, 108, 13, '#6a4a2a', 'left', null, 800);
        if (S.btn(142, 82, 100, 54, 'SELL', { color: '#ffb703', size: 24, sub: money(hv), r: 14 }) || (state === 'idle' && S.key('KeyE'))) sellAll();
        if (sellT > 0 && sellT < .6) { c.save(); c.globalAlpha = 1 - sellT / .6; c.fillStyle = '#fff'; rrp(c, 14, 70, 236, 76, 16); c.fill(); c.restore(); }
      }
      if (state === 'idle') {
        hudBtn(W - 14 - 100, 14, 'Fish Book', () => { modal = { k: 'dex' }; }, { w: 100, color: '#2ba7a0' });
        hudBtn(W - 14 - 204, 14, 'Market', () => { modal = { k: 'market' }; }, { w: 100, color: '#e8734a' });
      }
      hudBtn(W - 14 - 46, 58 - 0, '', () => { music.toggle(); sv.mus = music.on; persist(); }, { w: 46, color: music.on ? '#5e7ce2' : '#8a7fa8', icon: (x, y) => note(c, x, y) });
      const inP = state === 'drop' || state === 'rise';
      const dm = Math.round(hook.y / TF_PXM);
      if (inP) {
        S.panel(W / 2 - 120, 12, 240, 40, { fill: 'rgba(20,18,42,.82)', line: '#14122a', r: 20, lw: 3, sh: 3 });
        S.text(`${dm} m`, W / 2 - 84, 33, 20, '#9ff3ff', 'center', '#14122a');
        S.text(`/ ${maxM()} m`, W / 2 - 38, 34, 13, '#9aa3c8', 'left', null, 800);
        const cp = capN(), show = Math.min(cp, 14);
        for (let i = 0; i < show; i++) { const x = W / 2 + 20 + i * 7; c.fillStyle = i < Math.min(hooked.length, show) * (show / Math.min(cp, show)) ? '#ffd23f' : 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x, 33, 3, 0, TAU); c.fill(); }
        S.text(`${hooked.length}/${cp}`, W / 2 + 20 + show * 7 + 8, 33, 13, fullFlash > 0 ? '#ffd23f' : '#fff', 'left', '#14122a');
        const pr = state === 'drop' ? hook.y / maxPx() : 1 - hook.y / maxPx();
        S.panel(W / 2 - 120, 56, 240, 10, { fill: 'rgba(0,0,0,.35)', line: '#14122a', r: 5, lw: 2, sh: 0 });
        rrp(c, W / 2 - 118, 58, Math.max(6, 236 * (state === 'drop' ? pr * .5 : .5 + (1 - hook.y / maxPx()) * .5)), 6, 3); c.fillStyle = state === 'drop' ? '#4cc9f0' : '#ffd23f'; c.fill();
        S.text(state === 'drop' ? 'Dodge the fish!' : 'Grab fish on the way up!', W / 2, 82, 15, '#fff', 'center', '#14122a');
      }
      if (state === 'idle' && !modal) {
        drawUpgradeBar();
        if (!sv.auto) {
          S.btn(W / 2 - 100, 250, 200, 56, 'CAST', { color: '#ff5d5d', size: 28, r: 28, sub: 'tap anywhere / Space' }) && cast();
        }
        if (S.released && !S.downBtn && !S.lock && S.my > 70 && S.my < H - 118 && !S.inside(14, 70, 236, 76)) cast();
      }
      if (msg) {
        const a = Math.min(1, msg.t * 3) * (msg.t > 6 ? Math.max(0, 1 - (msg.t - 6)) : 1);
        c.save(); c.globalAlpha = a; S.panel(W / 2 - 260, H - 168, 520, 40, { fill: 'rgba(20,18,42,.88)', r: 20, lw: 3, sh: 3 }); S.text(msg.s, W / 2, H - 148, S.fit(msg.s, 480, 17), '#fff', 'center', null, 800); c.restore();
        if (msg.t > 7) msg = null;
      }
    };
    const drawDexCard = (x, y, w, h, f) => {
      const d = sv.dex[f.id];
      S.panel(x, y, w, h, { fill: d ? '#ffffff' : '#d9d3e6', r: 12, lw: 2.5, sh: 3 });
      c.save(); rrp(c, x + 4, y + 4, w - 8, h * .52, 9); c.clip(); c.fillStyle = d ? mix(depthCol(f.d0 + 20), '#5ec6e8', .3) : '#4a4460'; c.fillRect(x, y, w, h);
      c.translate(x + w / 2, y + h * .3); const sc = Math.min(1, (w - 30) / (f.len * 1.25), (h * .4) / (f.h * 1.25 + 8)); c.scale(sc, sc);
      if (d) drawFishBody(c, f, 1.1, S.t, 0, false); else { c.filter = 'brightness(0)'; drawFishBody(c, f, 1.1, S.t, 0, false); c.filter = 'none'; c.globalAlpha = .6; }
      c.restore();
      S.text(d ? f.n : '???', x + w / 2, y + h * .62, S.fit(d ? f.n : '???', w - 8, 13), '#2a2438', 'center', null, 900);
      S.text(`${f.d0}-${f.d1} m`, x + w / 2, y + h * .74, 10.5, '#6a5a7a', 'center', null, 800);
      S.text(d ? `${money(f.v)}  ·  x${d.n}` : 'Not caught yet', x + w / 2, y + h * .88, 11, d ? '#b86b00' : '#8a7a9a', 'center', null, 800);
      if (d && d.gold) star(c, x + w - 12, y + 12, 8, '#ffd23f');
    };
    const drawModal = () => {
      if (!modal) return;
      S.lock = false;
      if (modal.k === 'welcome') {
        modalFrame(S, 250, 130, 460, 300, 'Welcome back!', { head: '#2ba7a0' });
        S.text(tr('Your crew fished for {t}', { t: (modal.secs >= 3600 ? Math.floor(modal.secs / 3600) + 'h ' : '') + Math.floor(modal.secs % 3600 / 60) + 'm' }), W / 2, 190, 18, '#5a4a6a', 'center', null, 800);
        if (modal.capped) S.text('Offline limit reached. Upgrade Offline Earnings to stay away longer.', W / 2, 214, 12, '#c0392b', 'center', null, 800);
        icoCoin(c, W / 2 - 100, 270, 26); const cnt = Math.floor(modal.earn * eo(modal.t / 1.2));
        S.text('+' + short(cnt), W / 2 - 62, 272, 46, '#e69b00', 'left', '#fff6dc');
        S.text(tr('{p}% of your normal haul, up to {h}h', { p: Math.round(tfOffFrac(sv.lv.off) * 100), h: tfOffHours(sv.lv.off) }), W / 2, 330, 13, '#6a5a7a', 'center', null, 700);
        if (S.btn(W / 2 - 90, 362, 180, 52, 'Collect', { color: '#3ecf6c', size: 24 }) || S.key('Enter') || S.key('Space')) { modal = null; au.tone(880, .2, 'triangle', .07, 1320); persist(); }
      } else if (modal.k === 'dex') {
        modalFrame(S, 40, 50, W - 80, H - 90, tr('Fish Book  {a}/{b}', { a: Object.keys(sv.dex).length, b: FISH.length }), { head: '#2ba7a0' });
        const cw = 122, ch = 118, cols = 7;
        FISH.forEach((f, i) => drawDexCard(58 + (i % cols) * (cw + 8), 92 + Math.floor(i / cols) * (ch + 8), cw, ch, f));
        const tot = Object.values(sv.dex).reduce((a, d) => a + d.n, 0);
        S.text(tr('Total caught {a}   ·   Casts {b}   ·   Best haul {c}   ·   Earned {d}', { a: short(tot), b: short(sv.casts), c: money(sv.bestHaul), d: money(sv.earned) }), W / 2, H - 82, 14, '#5a4a6a', 'center', null, 800);
        if (S.btn(W / 2 - 70, H - 68, 140, 40, 'Close', { color: '#e8734a', size: 18 })) modal = null;
      } else if (modal.k === 'market') {
        modalFrame(S, 150, 50, W - 300, H - 90, 'Fish Market', { head: '#e8734a' });
        S.text('Prices drift every few seconds. Sell when the board is green.', W / 2, 90, 14, '#5a4a6a', 'center', null, 800);
        const have = {}; sv.hold.forEach(h => { have[h.id] = (have[h.id] || 0) + 1; });
        const ids = Object.keys(have);
        if (!ids.length) S.text('Your catch is empty. Go fishing!', W / 2, 250, 20, '#8a7a9a', 'center', null, 800);
        ids.slice(0, 8).forEach((id, i) => {
          const f = FBY[id], y = 112 + i * 42, m = mult(id), tot = sv.hold.filter(h => h.id === id).reduce((a, h) => a + sellPrice(h), 0);
          c.save(); c.translate(190, y + 18); const sc = Math.min(1, 40 / f.len); c.scale(sc, sc); drawFishBody(c, f, 1, S.t, 0, false); c.restore();
          S.text(`${tr(f.n)}  x${have[id]}`, 230, y + 18, 15, '#2a2438', 'left', null, 900);
          const col = m >= 1.12 ? '#2e9c53' : m <= .88 ? '#c0392b' : '#8a6a1a';
          S.text(`${m >= 1.02 ? '▲' : m <= .98 ? '▼' : '•'} ${Math.round(m * 100)}%`, 420, y + 18, 15, col, 'left', null, 900);
          S.text(money(tot), 520, y + 18, 16, '#b86b00', 'left', null, 900);
          if (S.btn(640, y + 4, 90, 32, 'Sell', { color: '#ffb703', size: 15, r: 10 })) sellOne(id);
        });
        if (sv.hold.length && S.btn(W / 2 - 220, H - 76, 200, 40, tr('Sell all {m}', { m: money(holdValue()) }), { color: '#ffb703', size: 16 })) { sellAll(); modal = null; }
        if (S.btn(W / 2 + 20, H - 76, 140, 40, 'Close', { color: '#e8734a', size: 18 })) modal = null;
      }
      if (S.pressed && modal && modal.k !== 'welcome' && modal.seen && !S.inside(40, 50, W - 80, H - 90)) modal = null;
      if (modal) modal.seen = true;
    };

    api.score(sv.coins);
    const keysFrame = () => {
      if (S.key('KeyM')) { music.toggle(); sv.mus = music.on; }
      if (modal) { if (S.key('Escape')) modal = null; return; }
      if (state === 'idle' && (S.key('Space') || S.key('Enter') || S.key('ArrowDown') || S.key('KeyS'))) cast();
      else if (state === 'drop' && S.key('Space') && hook.y > 60) state = 'rise';
    };
    const sim = dt => {
      update(dt);
      for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.t += dt; b.y -= b.v * dt; if (b.t > b.life || b.y < 0) bubbles.splice(i, 1); }
      S.stepFx(dt);
      for (let i = coinFly.length - 1; i >= 0; i--) { const k = coinFly[i]; k.t += dt; if (k.t > .7) coinFly.splice(i, 1); }
      let camT;
      if (state === 'idle' || state === 'haul') camT = -170; else camT = clamp(hook.y - H * .42, -170, Math.max(-170, maxPx() + 140 - H));
      camY = lerp(camY, camT, Math.min(1, dt * (state === 'haul' ? 5 : 6.5)));
    };
    let accF = 0;
    api.loop(dt => {
      keysFrame();
      accF += dt; let n = 0;
      while (accF >= 1 / 120 && n < 8) { sim(1 / 120); accF -= 1 / 120; n++; }
      if (n >= 8) accF = 0;
      c.save();
      if (S.shake > 0) c.translate(rnd(-S.shake, S.shake) * .5, rnd(-S.shake, S.shake) * .5);
      drawWorld();
      c.restore();
      c.save(); S.lock = !!modal; drawHud(); c.restore();
      for (const k of coinFly) { if (k.t < 0) continue; const u = k.t / .7, x = lerp(k.x, 40, eio(u)) + Math.sin(u * 9) * 8, y = lerp(k.y, 35, eio(u)); icoCoin(c, x, y, 9 * (1 - u * .3)); }
      drawModal();
      S.drawFx(true);
      api.score(sv.coins);
      S.endFrame();
    });
    root.__dbg = { sv, get s() { return { state, hx: hook.x, hy: hook.y, camY, hooked: hooked.length, cap: capN(), modal: modal && modal.k, fishes: fishes.filter(f => !f.hooked).map(f => ({ x: f.x, y: f.y, w: f.sp.len * f.size, dir: f.dir, v: f.v, val: f.val })), coins: sv.coins, hold: sv.hold.length }; }, cost: k => upCost(k) };
    api.interval(persist, 15000);
    api.on(window, 'beforeunload', persist);
    return { destroy() { persist(); au.close(); } };
  };

  Ameplay.register({
    id: 'reel-deep', title: "Tiny Fishing", category: 'Arcade', tint: '#2fa3de',
    blurb: 'Cast your hook, dodge the fish on the way down and scoop up a big haul on the way back. Sell your catch, upgrade your line, strength and offline earnings, and discover 18 species from the shallows to the deepest trench.',
    help: 'Tap, click or <kbd>Space</kbd> to cast · move the mouse, drag a finger or <kbd>A</kbd>/<kbd>D</kbd> (<kbd>←</kbd>/<kbd>→</kbd>) to steer · avoid fish going down, catch them coming up · <kbd>E</kbd> sells · <kbd>M</kbd> music',
    better: 'high', width: 960, format: v => '$' + short(v),
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 24q12-8 24 0t24 0"/><path d="M32 4v34"/><path d="M32 38a8 8 0 1 0 8-8"/><ellipse cx="22" cy="50" rx="10" ry="6"/><path d="M32 50l8-6v12z"/></svg>',
    css: '.gm-reel-deep{gap:0;min-height:0;justify-content:flex-start}.gm-reel-deep .g-canvas{border-radius:14px;background:#0a1d58}',
    mount(root, api) { return mountFishing(root, api); }
  });

})();
