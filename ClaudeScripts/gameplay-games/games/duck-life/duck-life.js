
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
  const alpha = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  const rrp = (c, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tr = (s, o) => { const g = window.gpI18n; if (g && g.t) return g.t(s, o); return o ? String(s).replace(/\{(\w+)\}/g, (m, k) => k in o ? o[k] : m) : s; };
  const i18 = (s, o) => tr(s, o);
  const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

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

  const icoCoin = (c, x, y, r = 10) => {
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = '#ffc928'; c.fill(); c.lineWidth = Math.max(2, r * .18); c.strokeStyle = '#8a5a00'; c.stroke();
    c.beginPath(); c.arc(x, y, r * .62, 0, TAU); c.strokeStyle = '#ffe58a'; c.lineWidth = Math.max(1.5, r * .14); c.stroke();
    c.fillStyle = '#b57a00'; c.font = `900 ${r * 1.1}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', x, y + r * .06);
  };
  const note = (c, x, y, col = '#fff') => {
    c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.ellipse(x - 4, y + 7, 5, 4, -.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x, y - 8); c.lineTo(x + 7, y - 5); c.stroke();
  };

  const DK = {
    STATS: [
      { id: 'run', n: 'Running', col: '#ff7b54', dk: '#c2481f' },
      { id: 'swim', n: 'Swimming', col: '#3fa9f5', dk: '#1f6fb8' },
      { id: 'fly', n: 'Flying', col: '#9b7cf0', dk: '#6446c0' },
      { id: 'climb', n: 'Climbing', col: '#5fc26a', dk: '#2f8a3a' }
    ],
    COLS: [
      { id: 'yellow', n: 'Sunny', c: '#ffd23f', d: '#eba51c', b: '#ff8c1a', cost: 0 },
      { id: 'white', n: 'Snowy', c: '#fbfbf6', d: '#cfd3d6', b: '#ff9a2a', cost: 60 },
      { id: 'mallard', n: 'Mallard', c: '#9a7650', d: '#6a4d30', b: '#f2c230', cost: 120, head: '#2f9a63' },
      { id: 'blue', n: 'Bluebell', c: '#63bdf4', d: '#3490cc', b: '#ffb02e', cost: 160 },
      { id: 'pink', n: 'Bubblegum', c: '#ff94c4', d: '#e3629d', b: '#ffd23f', cost: 160 },
      { id: 'black', n: 'Shadow', c: '#5a5470', d: '#34304a', b: '#ff7a1a', cost: 220 },
      { id: 'purple', n: 'Grape', c: '#ae82f4', d: '#7d52d4', b: '#ffcf3a', cost: 220 },
      { id: 'green', n: 'Mint', c: '#74e0a0', d: '#42b574', b: '#ff9a2a', cost: 260 }
    ],
    ITEMS: [
      { id: 'cap', n: 'Red Cap', slot: 'hat', cost: 30, b: {}, d: 'Sporty and sturdy.' },
      { id: 'party', n: 'Party Hat', slot: 'hat', cost: 40, b: {}, d: 'Every race is a party.' },
      { id: 'top', n: 'Top Hat', slot: 'hat', cost: 70, b: {}, d: 'Very distinguished.' },
      { id: 'chef', n: 'Chef Hat', slot: 'hat', cost: 80, b: {}, d: 'Cooks up fast times.' },
      { id: 'band', n: 'Speed Band', slot: 'hat', cost: 110, b: { run: 2 }, d: '+2 Running' },
      { id: 'swimcap', n: 'Swim Cap', slot: 'hat', cost: 110, b: { swim: 2 }, d: '+2 Swimming' },
      { id: 'helmet', n: 'Climber Helmet', slot: 'hat', cost: 120, b: { climb: 2 }, d: '+2 Climbing' },
      { id: 'cowboy', n: 'Cowboy Hat', slot: 'hat', cost: 140, b: { run: 1, climb: 1 }, d: '+1 Running, +1 Climbing' },
      { id: 'pirate', n: 'Pirate Hat', slot: 'hat', cost: 180, b: { swim: 1, climb: 1 }, d: '+1 Swimming, +1 Climbing' },
      { id: 'wizard', n: 'Wizard Hat', slot: 'hat', cost: 260, b: { fly: 3 }, d: '+3 Flying' },
      { id: 'crown', n: 'Golden Crown', slot: 'hat', cost: 600, b: { run: 1, swim: 1, fly: 1, climb: 1 }, d: '+1 to every skill' },
      { id: 'shades', n: 'Sunglasses', slot: 'face', cost: 50, b: {}, d: 'Cool as ice.' },
      { id: 'monocle', n: 'Monocle', slot: 'face', cost: 70, b: {}, d: 'Quite so.' },
      { id: 'goggles', n: 'Swim Goggles', slot: 'face', cost: 130, b: { swim: 3 }, d: '+3 Swimming' },
      { id: 'aviator', n: 'Aviator Goggles', slot: 'face', cost: 150, b: { fly: 3 }, d: '+3 Flying' },
      { id: 'bow', n: 'Bow Tie', slot: 'neck', cost: 40, b: {}, d: 'Dapper.' },
      { id: 'bell', n: 'Gold Bell', slot: 'neck', cost: 60, b: {}, d: 'Ding ding!' },
      { id: 'scarf', n: 'Red Scarf', slot: 'neck', cost: 90, b: { run: 1, climb: 1 }, d: '+1 Running, +1 Climbing' },
      { id: 'cape', n: 'Hero Cape', slot: 'neck', cost: 300, b: { run: 1, fly: 2 }, d: '+1 Running, +2 Flying' }
    ],
    SLOTS: ['hat', 'face', 'neck'],
    NAMES: ['Quackers', 'Waddles', 'Puddles', 'Sir Quacksalot', 'Pebble', 'Ducky', 'Feathers', 'Splash', 'Biscuit', 'Nugget', 'Pip', 'Maple']
  };
  DK.CB = {}; DK.COLS.forEach(x => { DK.CB[x.id] = x; });
  DK.IB = {}; DK.ITEMS.forEach(x => { DK.IB[x.id] = x; });
  const dkNeed = n => 24 + 6 * n;
  const dkBase = (k, lv) => k === 'run' ? 150 + 7 * lv : k === 'swim' ? 110 + 6 * lv : k === 'fly' ? 130 + 6.5 * lv : 80 + 5 * lv;

  const dkHat = (c, id) => {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 2.4; c.strokeStyle = '#2a2438';
    const fs = (col) => { c.fillStyle = col; c.fill(); c.stroke(); };
    if (id === 'cap') {
      c.beginPath(); c.moveTo(-13, -5); c.quadraticCurveTo(-14, -23, 0, -22); c.quadraticCurveTo(14, -23, 13, -5); c.closePath(); fs('#e63946');
      c.beginPath(); c.moveTo(7, -6); c.quadraticCurveTo(20, -8, 25, -2); c.lineTo(8, -1); c.closePath(); fs('#b02030');
      c.beginPath(); c.arc(0, -22, 2.4, 0, TAU); fs('#fff');
    } else if (id === 'party') {
      c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, -9); c.lineTo(1, -36); c.closePath(); fs('#9b5de5');
      c.strokeStyle = '#ffd23f'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-6, -17); c.lineTo(5, -22); c.moveTo(-3, -26); c.lineTo(3, -29); c.stroke();
      c.strokeStyle = '#2a2438'; c.lineWidth = 2.4; c.beginPath(); c.arc(1, -37, 4, 0, TAU); fs('#ffd23f');
    } else if (id === 'top') {
      c.beginPath(); c.ellipse(0, -10, 17, 4.5, 0, 0, TAU); fs('#2a2438');
      c.beginPath(); rrp(c, -10, -33, 20, 24, 3); fs('#34304a');
      c.fillStyle = '#e63946'; c.fillRect(-10, -18, 20, 5); c.strokeRect(-10, -18, 20, 5);
    } else if (id === 'chef') {
      c.beginPath(); c.arc(-8, -25, 8, 0, TAU); c.arc(0, -29, 9, 0, TAU); c.arc(8, -25, 8, 0, TAU); c.rect(-11, -24, 22, 14); fs('#fff');
      c.beginPath(); rrp(c, -12, -12, 24, 6, 2); fs('#f1f1f1');
    } else if (id === 'band') {
      c.beginPath(); rrp(c, -14.5, -11, 29, 7, 2.5); fs('#e63946'); c.fillStyle = '#fff'; c.fillRect(-14, -8.5, 28, 2);
      c.beginPath(); c.moveTo(-14, -8); c.lineTo(-24, -4); c.lineTo(-22, -12); c.closePath(); fs('#e63946');
    } else if (id === 'swimcap') {
      c.beginPath(); c.moveTo(-14.5, -3); c.quadraticCurveTo(-16, -22, 0, -21); c.quadraticCurveTo(16, -22, 14.5, -3); c.quadraticCurveTo(0, -9, -14.5, -3); c.closePath(); fs('#4cc9f0');
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(-7, -17, -3, -20); c.moveTo(4, -8); c.quadraticCurveTo(5, -17, 2, -20); c.stroke();
    } else if (id === 'helmet') {
      c.beginPath(); c.moveTo(-14.5, -4); c.quadraticCurveTo(-16, -24, 0, -23); c.quadraticCurveTo(16, -24, 14.5, -4); c.closePath(); fs('#ffb703');
      c.beginPath(); rrp(c, -15.5, -7, 31, 4, 2); fs('#e08a00');
      c.beginPath(); c.arc(10, -14, 4, 0, TAU); fs('#fff7c2');
    } else if (id === 'cowboy') {
      c.beginPath(); c.moveTo(-9, -9); c.quadraticCurveTo(-10, -26, -4, -26); c.quadraticCurveTo(0, -21, 4, -26); c.quadraticCurveTo(10, -26, 9, -9); c.closePath(); fs('#b27a44');
      c.beginPath(); c.ellipse(0, -9, 23, 5, 0, 0, TAU); fs('#9a6535');
      c.fillStyle = '#5a3418'; c.fillRect(-9, -14, 18, 4);
    } else if (id === 'pirate') {
      c.beginPath(); c.moveTo(-18, -8); c.quadraticCurveTo(-14, -26, 0, -22); c.quadraticCurveTo(14, -26, 18, -8); c.quadraticCurveTo(0, -3, -18, -8); c.closePath(); fs('#2a2438');
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -13, 3.4, 0, TAU); c.fill(); c.fillRect(-1, -9.5, 2, 3);
      c.fillStyle = '#2a2438'; c.beginPath(); c.arc(-1.3, -13.3, .9, 0, TAU); c.arc(1.3, -13.3, .9, 0, TAU); c.fill();
    } else if (id === 'wizard') {
      c.beginPath(); c.moveTo(-10, -9); c.quadraticCurveTo(-4, -26, 6, -42); c.quadraticCurveTo(10, -24, 10, -9); c.closePath(); fs('#4a3ba8');
      c.beginPath(); c.ellipse(0, -9, 19, 4.5, 0, 0, TAU); fs('#3a2d8a');
      c.fillStyle = '#ffd23f'; for (const [x, y] of [[0, -20], [4, -30], [-3, -13]]) { c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
    } else if (id === 'crown') {
      c.beginPath(); c.moveTo(-12, -6); c.lineTo(-14, -22); c.lineTo(-6, -14); c.lineTo(0, -26); c.lineTo(6, -14); c.lineTo(14, -22); c.lineTo(12, -6); c.closePath(); fs('#ffc928');
      c.fillStyle = '#e63946'; c.beginPath(); c.arc(0, -12, 2.4, 0, TAU); c.fill(); c.fillStyle = '#4cc9f0'; c.beginPath(); c.arc(-7, -10, 1.8, 0, TAU); c.arc(7, -10, 1.8, 0, TAU); c.fill();
    }
    c.restore();
  };
  const dkFace = (c, id, ex, ey) => {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 2.4; c.strokeStyle = '#2a2438';
    if (id === 'shades') {
      c.beginPath(); c.ellipse(ex + 1, ey, 8.5, 6.5, 0, 0, TAU); c.fillStyle = '#1d1a2a'; c.fill(); c.stroke();
      c.strokeStyle = '#2a2438'; c.beginPath(); c.moveTo(ex - 7, ey - 1); c.lineTo(ex - 20, ey - 2); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(ex - 2, ey - 2.5, 3, 1.6, -.4, 0, TAU); c.fill();
    } else if (id === 'monocle') {
      c.strokeStyle = '#d99a00'; c.lineWidth = 2.6; c.beginPath(); c.arc(ex + 1, ey, 8, 0, TAU); c.fillStyle = 'rgba(200,235,255,.3)'; c.fill(); c.stroke();
      c.lineWidth = 1.4; c.beginPath(); c.moveTo(ex + 5, ey + 7); c.quadraticCurveTo(ex + 9, ey + 16, ex + 2, ey + 22); c.stroke();
    } else if (id === 'goggles' || id === 'aviator') {
      const sw = id === 'goggles';
      c.strokeStyle = sw ? '#2a2438' : '#7a4a1a'; c.lineWidth = 4.4; c.beginPath(); c.moveTo(ex - 6, ey); c.lineTo(ex - 22, ey - 1); c.stroke();
      c.lineWidth = 3.4; c.strokeStyle = sw ? '#ff7b1c' : '#d9a441'; c.beginPath(); c.arc(ex + 1, ey, 8.4, 0, TAU); c.fillStyle = sw ? 'rgba(120,225,255,.65)' : 'rgba(255,225,130,.55)'; c.fill(); c.stroke();
      c.lineWidth = 1.6; c.strokeStyle = '#2a2438'; c.beginPath(); c.arc(ex + 1, ey, 10, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(ex - 2, ey - 3, 2.6, 1.4, -.5, 0, TAU); c.fill();
    }
    c.restore();
  };
  const dkNeck = (c, id, t, behind) => {
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 2.4; c.strokeStyle = '#2a2438';
    const nx = 7, ny = -33;
    if (id === 'cape') {
      if (!behind) { c.restore(); return; }
      const w = Math.sin(t * 9) * 3;
      c.beginPath(); c.moveTo(nx - 2, ny - 3); c.quadraticCurveTo(-18, ny + 4 + w, -46, -26 + w * 2); c.quadraticCurveTo(-30, -14, -18, -10); c.quadraticCurveTo(-4, -14, nx + 3, ny + 8); c.closePath(); c.fillStyle = '#e63946'; c.fill(); c.stroke();
    } else if (!behind) {
      if (id === 'bow') {
        c.beginPath(); c.moveTo(nx, ny + 6); c.lineTo(nx - 11, ny - 1); c.lineTo(nx - 11, ny + 13); c.closePath(); c.fillStyle = '#e63946'; c.fill(); c.stroke();
        c.beginPath(); c.moveTo(nx, ny + 6); c.lineTo(nx + 11, ny - 1); c.lineTo(nx + 11, ny + 13); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.arc(nx, ny + 6, 3.4, 0, TAU); c.fillStyle = '#b02030'; c.fill(); c.stroke();
      } else if (id === 'bell') {
        c.strokeStyle = '#e63946'; c.lineWidth = 3; c.beginPath(); c.moveTo(nx - 10, ny + 2); c.quadraticCurveTo(nx, ny + 9, nx + 10, ny + 2); c.stroke();
        c.strokeStyle = '#2a2438'; c.lineWidth = 2.2; c.beginPath(); c.arc(nx, ny + 11, 5, 0, TAU); c.fillStyle = '#ffc928'; c.fill(); c.stroke();
        c.beginPath(); c.arc(nx, ny + 13, 1.4, 0, TAU); c.fillStyle = '#2a2438'; c.fill();
      } else if (id === 'scarf') {
        const w = Math.sin(t * 9) * 2.5;
        c.beginPath(); c.moveTo(nx - 6, ny + 3); c.quadraticCurveTo(-8, ny - 2 + w, -22, ny + 4 + w * 1.6); c.lineTo(-22, ny + 12 + w * 1.6); c.quadraticCurveTo(-8, ny + 8 + w, nx - 4, ny + 11); c.closePath(); c.fillStyle = '#e63946'; c.fill(); c.stroke();
        c.beginPath(); rrp(c, nx - 10, ny + 1, 20, 9, 4); c.fillStyle = '#ff5a68'; c.fill(); c.stroke();
      }
    }
    c.restore();
  };

  const dkLook = () => ({ col: 'yellow', hat: null, face: null, neck: null });

  const duckDraw = (c, x, y, s, o = {}) => {
    const look = o.look || dkLook(), cl = DK.CB[look.col] || DK.COLS[0], t = o.t || 0, pose = o.pose || 'idle', flip = o.flip || 1;
    const headCol = cl.head || cl.c;
    c.save(); c.translate(x, y); c.scale(flip * s, s); c.lineJoin = 'round'; c.lineCap = 'round';
    if (o.rot) { c.translate(0, -24); c.rotate(o.rot); c.translate(0, 24); }
    const ph = t * (pose === 'run' ? 20 : pose === 'swim' ? 9 : 14);
    let bob = 0, hx = 15, hy = -47, lean = 0, mood = o.mood || 0;
    if (pose === 'idle') bob = Math.sin(t * 3) * 1.2;
    if (pose === 'run') { bob = -Math.abs(Math.sin(ph)) * 4; lean = .1; }
    if (pose === 'swim') { bob = Math.sin(t * 5) * 1.5; }
    if (pose === 'fly') { bob = Math.sin(t * 14) * 2; lean = o.lean == null ? -.1 : o.lean; }
    if (pose === 'climb') { bob = Math.sin(t * 12) * 1.2; lean = .12; }
    if (pose === 'happy') { bob = -Math.abs(Math.sin(t * 8)) * 8; }
    if (pose === 'sad') { hy += 4; hx -= 2; }
    if (pose === 'sleep') { hy += 7; hx += 2; }
    c.translate(0, bob);
    if (lean) { c.translate(0, -22); c.rotate(lean); c.translate(0, 22); }
    c.lineWidth = 2.6; c.strokeStyle = '#2a2438';
    dkNeck(c, look.neck, t, true);
    const foot = (fx, fy, ang, back) => {
      c.save(); c.translate(fx, fy); c.rotate(ang);
      c.strokeStyle = '#2a2438'; c.lineWidth = 2.6; c.fillStyle = back ? shade(cl.b, -.15) : cl.b;
      c.beginPath(); c.moveTo(0, -8); c.lineTo(0, -1); c.stroke();
      c.beginPath(); c.moveTo(-2, -2); c.lineTo(10, 0); c.quadraticCurveTo(11, 3, 5, 3); c.quadraticCurveTo(0, 3.6, -3, 2); c.closePath(); c.fill(); c.stroke(); c.restore();
    };
    if (pose === 'fly') { foot(-12, -10, .7, true); foot(-6, -9, .9, false); }
    else if (pose === 'run' || pose === 'climb') {
      const a = Math.sin(ph) * 9, b = Math.sin(ph + Math.PI) * 9;
      foot(-5 + a, -Math.max(0, Math.cos(ph)) * 7, 0, true); foot(5 + b, -Math.max(0, -Math.cos(ph)) * 7, 0, false);
    } else if (pose === 'swim') { const a = Math.sin(ph) * 7; foot(-8 + a, 4, .5, true); foot(2 - a, 6, .5, false); }
    else if (pose === 'happy') { foot(-6, -Math.abs(Math.sin(t * 8)) * 0, 0, true); foot(5, 0, 0, false); }
    else { foot(-5, 0, 0, true); foot(5, 0, 0, false); }
    c.fillStyle = cl.d; c.beginPath(); c.moveTo(-20, -30); c.quadraticCurveTo(-34, -42 + (pose === 'run' ? Math.sin(ph) * 2 : 0), -38, -44); c.quadraticCurveTo(-30, -30, -22, -18); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(0, -23, 25, 19, 0, 0, TAU); c.fillStyle = cl.c; c.fill(); c.stroke();
    c.save(); c.beginPath(); c.ellipse(0, -23, 24, 18, 0, 0, TAU); c.clip(); c.fillStyle = shade(cl.c, .35); c.globalAlpha = .55; c.beginPath(); c.ellipse(6, -12, 18, 10, .1, 0, TAU); c.fill(); c.restore();
    if (pose !== 'fly') {
      const wa = pose === 'happy' ? -1.1 + Math.sin(t * 16) * .5 : pose === 'climb' ? -.5 + Math.sin(ph) * .8 : pose === 'run' ? Math.sin(ph) * .5 + .3 : pose === 'swim' ? Math.sin(ph) * .5 + .2 : .1;
      c.save(); c.translate(-3, -29); c.rotate(wa); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-16, 2, -17, 12); c.quadraticCurveTo(-5, 18, 5, 8); c.quadraticCurveTo(8, 2, 0, 0); c.closePath(); c.fillStyle = cl.d; c.fill(); c.stroke(); c.restore();
    }
    dkNeck(c, look.neck, t, false);
    c.beginPath(); c.arc(hx, hy, 14, 0, TAU); c.fillStyle = headCol; c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(hx - 4, hy - 7, 6, 3, -.5, 0, TAU); c.fill();
    c.fillStyle = cl.b; c.beginPath();
    const open = pose === 'happy' || o.talk ? 3 + Math.abs(Math.sin(t * 14)) * 3 : 0;
    c.moveTo(hx + 10, hy + 1); c.quadraticCurveTo(hx + 20, hy - 5, hx + 26, hy - 1 - open * .3); c.quadraticCurveTo(hx + 28, hy + 1, hx + 25, hy + 2); c.lineTo(hx + 10, hy + 2); c.closePath(); c.fill(); c.stroke();
    if (open > 1) { c.fillStyle = '#7a1f2b'; c.beginPath(); c.moveTo(hx + 10, hy + 2); c.lineTo(hx + 23, hy + 2.5); c.quadraticCurveTo(hx + 22, hy + 3 + open, hx + 17, hy + 3.5 + open); c.lineTo(hx + 10, hy + 3 + open); c.closePath(); c.fill(); }
    c.beginPath(); c.moveTo(hx + 10, hy + 3 + open); c.quadraticCurveTo(hx + 20, hy + 3 + open, hx + 25, hy + 4 + open); c.quadraticCurveTo(hx + 20, hy + 9 + open, hx + 10, hy + 7 + open); c.closePath(); c.fillStyle = shade(cl.b, -.1); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,100,130,.4)'; c.beginPath(); c.ellipse(hx + 3, hy + 6, 4, 2.6, 0, 0, TAU); c.fill();
    const ex = hx + 5, ey = hy - 3, blink = (t % 4.1) < .12 || pose === 'sleep' || mood === 2;
    if (look.face !== 'shades' || true) {
      if (blink) { c.lineWidth = 2.4; c.beginPath(); c.moveTo(ex - 4, ey); c.quadraticCurveTo(ex, ey + 3, ex + 4, ey); c.stroke(); }
      else { c.fillStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.ellipse(ex, ey, 5, 5.6, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1a1226'; c.beginPath(); c.arc(ex + 1.6 + (o.look2 || 0), ey + .6, 2.8, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 2.4 + (o.look2 || 0), ey - .6, 1, 0, TAU); c.fill(); }
    }
    if (mood === 1 || pose === 'sad') { c.lineWidth = 2.4; c.beginPath(); c.moveTo(ex - 6, ey - 8); c.lineTo(ex + 4, ey - 6); c.stroke(); }
    if (look.face) dkFace(c, look.face, ex, ey);
    if (look.hat) { c.save(); c.translate(hx, hy); c.rotate(pose === 'sad' ? .08 : 0); dkHat(c, look.hat); c.restore(); }
    if (pose === 'fly') {
      const a = Math.sin(t * 14) * .95 - .15;
      for (const k of [0, 1]) {
        c.save(); c.translate(-4 - k * 4, -32); c.rotate(-a * (k ? .8 : 1) - .2);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-8, -26, -2, -46); c.quadraticCurveTo(8, -30, 12, -4); c.quadraticCurveTo(8, 4, 0, 0); c.closePath();
        c.fillStyle = k ? shade(cl.d, -.12) : cl.d; c.fill(); c.stroke();
        c.strokeStyle = shade(cl.d, -.3); c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -6); c.lineTo(-1, -32); c.moveTo(5, -6); c.lineTo(5, -26); c.stroke(); c.strokeStyle = '#2a2438'; c.lineWidth = 2.6;
        c.restore();
      }
    }
    if (pose === 'climb') {
      const sw = Math.sin(ph * .6);
      c.save(); c.translate(10, -30 - sw * 4); c.rotate(-.9 - sw * .4);
      c.strokeStyle = '#6a4a2a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, 8); c.lineTo(0, -22); c.stroke();
      c.strokeStyle = '#2a2438'; c.lineWidth = 2.2; c.fillStyle = '#c9d1da'; c.beginPath(); c.moveTo(-8, -22); c.lineTo(8, -22); c.lineTo(10, -17); c.lineTo(-10, -17); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
    if (pose === 'sleep') { c.fillStyle = '#fff'; c.font = '900 14px ' + FONT; c.fillText('z', hx + 18, hy - 20 - Math.sin(t * 2) * 3); c.font = '900 10px ' + FONT; c.fillText('z', hx + 28, hy - 30 - Math.sin(t * 2 + 1) * 3); }
    c.restore();
  };

  const duckHeadPreview = (c, x, y, s, look, itemId) => {
    const cl = DK.CB[look.col] || DK.COLS[0], it = itemId ? DK.IB[itemId] : null;
    c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 2.6; c.strokeStyle = '#2a2438';
    c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fillStyle = cl.head || cl.c; c.fill(); c.stroke();
    c.fillStyle = cl.b; c.beginPath(); c.moveTo(10, 1); c.quadraticCurveTo(20, -5, 28, -1); c.quadraticCurveTo(30, 2, 26, 4); c.quadraticCurveTo(18, 8, 10, 6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.ellipse(5, -3, 5, 5.6, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#1a1226'; c.beginPath(); c.arc(6.6, -2.4, 2.8, 0, TAU); c.fill();
    const lk = it ? it : null;
    if (lk && lk.slot === 'face') dkFace(c, lk.id, 5, -3);
    else if (look.face) dkFace(c, look.face, 5, -3);
    c.save(); c.translate(0, 0); c.scale(1.12, 1.12);
    if (lk && lk.slot === 'hat') dkHat(c, lk.id); else if (look.hat) dkHat(c, look.hat);
    c.restore();
    c.restore();
  };

  const dkSkyCloud = (c, x, y, s, col = '#fff') => {
    c.fillStyle = col; c.beginPath(); c.arc(x, y, 22 * s, 0, TAU); c.arc(x + 24 * s, y - 10 * s, 28 * s, 0, TAU); c.arc(x + 52 * s, y, 22 * s, 0, TAU); c.rect(x, y, 52 * s, 22 * s); c.fill();
  };

  const mountDuck = (root, api) => {
    let FD = 1 / 60;
    const W = 960, H = 600, S = makeStage(api, W, H), c = S.ctx, au = S.au;
    const music = makeMusic(au, { bpm: 126, root: 293.66, scale: [0, 2, 4, 7, 9], pat: [0, 2, 4, 2, 5, 4, 2, -1, 3, 4, 5, 7, 5, 4, 2, 0], bass: [0, 3, 4, 2], vol: .026, wave: 'triangle' });
    const defSave = () => ({ name: 'Quackers', look: dkLook(), owned: {}, cols: { yellow: 1 }, st: { run: { lv: 1, xp: 0 }, swim: { lv: 1, xp: 0 }, fly: { lv: 1, xp: 0 }, climb: { lv: 1, xp: 0 } }, energy: 100, seeds: 6, money: 25, runs: [[], [], [], [], [], []], trophy: [0, 0, 0, 0, 0, 0], champ: false, nraces: 0, wins: 0, trains: 0, tut: 0, mus: true, bestM: { run: 0, swim: 0, fly: 0, climb: 0 } });
    const sv = svOnly(defSave(), svFix(defSave(), api.load()));
    for (const sl of DK.SLOTS) if (sv.look[sl] != null && !(DK.IB[sv.look[sl]] && DK.IB[sv.look[sl]].slot === sl)) sv.look[sl] = null;
    if (!DK.CB[sv.look.col]) sv.look.col = 'yellow';
    { const st0 = {}; for (const d of DK.STATS) { const q = sv.st[d.id] && typeof sv.st[d.id] === 'object' ? sv.st[d.id] : { lv: 1, xp: 0 }; st0[d.id] = { lv: clamp(Math.floor(q.lv) || 1, 1, 40), xp: clamp(+q.xp || 0, 0, 1e6) }; } sv.st = st0; }
    sv.name = String(sv.name).slice(0, 16) || 'Quackers';
    for (const k of ['bestM']) for (const d of DK.STATS) sv[k][d.id] = clamp(+sv[k][d.id] || 0, 0, 1e6);
    for (const k of ['owned', 'cols']) if (!sv[k] || typeof sv[k] !== 'object' || Array.isArray(sv[k])) sv[k] = k === 'cols' ? { yellow: 1 } : {};
    for (const k of ['nraces', 'wins', 'trains', 'tut']) sv[k] = clamp(Math.floor(+sv[k] || 0), 0, 1e7);
    sv.runs = sv.runs.length === 6 && sv.runs.every(r => Array.isArray(r) && r.every(x => Array.isArray(x) && Array.isArray(x[1]) && x[1].length === 5)) ? sv.runs : defSave().runs;
    sv.trophy = sv.trophy.length === 6 ? sv.trophy.map(t => clamp(Math.floor(t) || 0, 0, 5)) : defSave().trophy;
    sv.energy = clamp(sv.energy, 0, 100); sv.money = Math.max(0, sv.money); sv.seeds = Math.max(0, sv.seeds);
    { const d = defSave(); sv.look = Object.assign(d.look, sv.look); for (const k in d.st) sv.st[k] = Object.assign(d.st[k], sv.st[k]); sv.bestM = Object.assign(d.bestM, sv.bestM); sv.cols = sv.cols || { yellow: 1 }; sv.owned = sv.owned || {}; sv.runs = sv.runs && sv.runs.length === 6 ? sv.runs : d.runs; sv.trophy = sv.trophy && sv.trophy.length === 6 ? sv.trophy : d.trophy; }
    if (!sv.mus && music.on) music.toggle();
    let lastSub = 0;
    const progress = () => DK.STATS.reduce((a, s) => a + sv.st[s.id].lv, 0) * 100 + sv.trophy.reduce((a, t) => a + (t ? 5 - t : 0) * 400, 0) + (sv.champ ? 20000 : 0) + sv.wins * 25;
    const persist = () => { api.save(sv); api.score(progress()); if (Date.now() - lastSub > 30000) { lastSub = Date.now(); api.submit(progress()); } };
    const bonus = k => DK.SLOTS.reduce((a, sl) => a + (sv.look[sl] ? (DK.IB[sv.look[sl]].b[k] || 0) : 0), 0);
    const lvE = k => sv.st[k].lv + bonus(k);
    const MAXLV = 40, TCOST = 22, RCOST = 12;
    let scene = 'title', st = { t: 0 }, toastT = 0, toastS = '', confirmReset = false, modal = null;
    const toast = s => { toastS = s; toastT = 2.4; };
    const bar = (x, y, w, h, f, col, bg = 'rgba(42,36,56,.28)') => { rrp(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill(); if (f > .002) { rrp(c, x, y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); c.fillStyle = col; c.fill(); c.save(); rrp(c, x + 2, y + 2, Math.max(h - 4, w * clamp(f, 0, 1) - 4), h * .35, h * .2); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(); c.restore(); } c.lineWidth = 2; c.strokeStyle = 'rgba(42,36,56,.7)'; rrp(c, x, y, w, h, h / 2); c.stroke(); };
    const quack = (p = 1) => { au.tone(540 * p, .09, 'square', .045, 400 * p); au.tone(470 * p, .13, 'square', .045, 330 * p, .1); };
    const sfx = {
      coin: () => { au.tone(1200, .07, 'square', .04); au.tone(1700, .12, 'square', .04, 0, .06); },
      splash: () => au.noise(.28, .1, 2200, 0, 'lowpass', 400),
      flap: () => au.noise(.07, .05, 2400, 0, 'bandpass', 900),
      jump: () => au.tone(320, .12, 'sine', .07, 640),
      thud: () => { au.tone(120, .15, 'sawtooth', .06, 60); au.noise(.1, .06, 500, 0, 'lowpass'); },
      beep: hi => au.tone(hi ? 880 : 440, hi ? .4 : .14, 'square', .05),
      cheer: () => { au.noise(.9, .07, 1600, 0, 'bandpass', 900); for (let i = 0; i < 5; i++) au.tone(520 + i * 120, .14, 'triangle', .05, 0, .06 * i); },
      lvl: () => { for (let i = 0; i < 5; i++) au.tone(520 * Math.pow(1.26, i), .16, 'triangle', .06, 0, i * .08); },
      click: () => au.tone(600, .05, 'sine', .04),
      eat: () => { au.noise(.06, .06, 3000, 0, 'highpass'); au.tone(700, .06, 'triangle', .05, 900, .07); au.tone(880, .08, 'triangle', .05, 0, .13); }
    };
    const addXp = (k, xp) => {
      const s = sv.st[k], from = s.lv; s.xp += xp;
      while (s.lv < MAXLV && s.xp >= dkNeed(s.lv)) { s.xp -= dkNeed(s.lv); s.lv++; }
      if (s.lv >= MAXLV) s.xp = 0;
      return s.lv - from;
    };
    const eat = () => {
      if (sv.seeds <= 0) { toast('No seeds left. Buy more in the shop or win races.'); return false; }
      if (sv.energy >= 100) { toast('Your duck is full of energy!'); return false; }
      sv.seeds--; sv.energy = Math.min(100, sv.energy + 35); sfx.eat(); persist(); return true;
    };

    const stIcon = (k, x, y, r, on = true) => {
      const s = DK.STATS.find(q => q.id === k);
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = on ? s.col : '#b9b2c9'; c.fill(); c.lineWidth = 2.6; c.strokeStyle = '#2a2438'; c.stroke();
      c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = r * .16; c.lineCap = 'round'; c.lineJoin = 'round';
      const u = r / 16;
      c.save(); c.translate(x, y); c.scale(u, u);
      if (k === 'run') { c.beginPath(); c.moveTo(-8, 6); c.lineTo(-2, 2); c.lineTo(3, 7); c.moveTo(-2, 2); c.lineTo(2, -5); c.lineTo(9, -4); c.moveTo(2, -5); c.lineTo(-5, -4); c.stroke(); c.beginPath(); c.arc(4, -10, 3, 0, TAU); c.fill(); }
      else if (k === 'swim') { c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-5, -5, 0, 0); c.quadraticCurveTo(5, 5, 10, 0); c.moveTo(-10, 7); c.quadraticCurveTo(-5, 2, 0, 7); c.quadraticCurveTo(5, 12, 10, 7); c.stroke(); c.beginPath(); c.arc(0, -7, 3, 0, TAU); c.fill(); }
      else if (k === 'fly') { c.beginPath(); c.moveTo(-11, 3); c.quadraticCurveTo(-6, -9, 0, 2); c.quadraticCurveTo(6, -9, 11, 3); c.quadraticCurveTo(5, 0, 0, 8); c.quadraticCurveTo(-5, 0, -11, 3); c.closePath(); c.fill(); }
      else { c.beginPath(); c.moveTo(-9, 9); c.lineTo(-1, -8); c.lineTo(3, -1); c.lineTo(6, -5); c.lineTo(11, 9); c.closePath(); c.fill(); }
      c.restore();
    };
    const bolt = (x, y, r, col = '#ffd23f') => { c.beginPath(); c.moveTo(x + r * .2, y - r); c.lineTo(x - r * .7, y + r * .15); c.lineTo(x - r * .05, y + r * .15); c.lineTo(x - r * .3, y + r); c.lineTo(x + r * .7, y - r * .2); c.lineTo(x + r * .05, y - r * .2); c.closePath(); c.fillStyle = col; c.fill(); c.lineWidth = 2; c.lineJoin = 'round'; c.strokeStyle = '#2a2438'; c.stroke(); };
    const seed = (x, y, r) => { c.save(); c.translate(x, y); c.rotate(-.6); c.beginPath(); c.ellipse(0, 0, r, r * .55, 0, 0, TAU); c.fillStyle = '#c9a46a'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#2a2438'; c.stroke(); c.beginPath(); c.moveTo(-r * .7, 0); c.lineTo(r * .7, 0); c.strokeStyle = '#8a6a3a'; c.stroke(); c.restore(); };

    const drawSky = (t, top = '#7ed0ff', bot = '#d9f4ff') => {
      const g = c.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,220,.35)'; c.beginPath(); c.arc(800, 110, 62, 0, TAU); c.fill(); c.fillStyle = '#fff6a8'; c.beginPath(); c.arc(800, 110, 44, 0, TAU); c.fill();
      for (let i = 0; i < 4; i++) dkSkyCloud(c, ((t * (6 + i * 3) + i * 330) % 1200) - 140, 70 + i * 52, .8 + i * .12, 'rgba(255,255,255,.92)');
    };
    const drawFarm = t => {
      drawSky(t);
      c.fillStyle = '#9fdc8e'; c.beginPath(); c.moveTo(0, 330); c.quadraticCurveTo(160, 250, 320, 320); c.quadraticCurveTo(520, 380, 700, 300); c.quadraticCurveTo(840, 250, 960, 310); c.lineTo(960, 600); c.lineTo(0, 600); c.fill();
      c.fillStyle = '#7bc86c'; c.beginPath(); c.moveTo(0, 380); c.quadraticCurveTo(240, 330, 480, 385); c.quadraticCurveTo(720, 430, 960, 360); c.lineTo(960, 600); c.lineTo(0, 600); c.fill();
      c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438';
      c.fillStyle = '#c0392b'; c.beginPath(); c.rect(70, 258, 150, 112); c.fill(); c.stroke();
      c.fillStyle = '#8f2a1f'; c.beginPath(); c.moveTo(56, 262); c.lineTo(145, 196); c.lineTo(234, 262); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); rrp(c, 110, 296, 70, 74, 4); c.fill(); c.stroke(); c.beginPath(); c.moveTo(110, 296); c.lineTo(180, 370); c.moveTo(180, 296); c.lineTo(110, 370); c.stroke();
      c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(145, 240, 10, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#3fb4e8'; c.beginPath(); c.ellipse(790, 430, 130, 34, 0, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2.5; for (let i = 0; i < 3; i++) { const r = ((t * .5 + i / 3) % 1); c.globalAlpha = 1 - r; c.beginPath(); c.ellipse(780 + i * 30, 430 + (i - 1) * 8, 12 + r * 40, 4 + r * 10, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
      c.strokeStyle = '#2a2438'; c.lineWidth = 3; c.fillStyle = '#5a8f3a'; for (const rx of [680, 700, 906]) { c.beginPath(); c.moveTo(rx, 440); c.quadraticCurveTo(rx - 8, 400, rx - 2, 380 + Math.sin(t * 2 + rx) * 3); c.stroke(); c.fillStyle = '#7a5230'; c.beginPath(); c.ellipse(rx - 2, 380, 4, 10, 0, 0, TAU); c.fill(); c.stroke(); }
      c.strokeStyle = '#2a2438'; c.lineWidth = 3; c.fillStyle = '#e8c78a';
      for (let x = 250; x < 640; x += 52) { c.beginPath(); rrp(c, x, 372, 10, 46, 3); c.fill(); c.stroke(); }
      c.beginPath(); rrp(c, 244, 382, 410, 8, 3); c.fill(); c.stroke(); c.beginPath(); rrp(c, 244, 402, 410, 8, 3); c.fill(); c.stroke();
      const rg = mulberry(7); for (let i = 0; i < 26; i++) { const x = rg() * W, y = 440 + rg() * 150, col = ['#ff6b8b', '#ffd23f', '#fff', '#b78cf5'][i % 4]; c.fillStyle = '#4a9a3a'; c.fillRect(x - 1, y, 2, 9); c.fillStyle = col; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); c.fillStyle = '#ffb703'; c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); }
    };

    const drawHud = (showCoins = true) => {
      S.panel(8, 8, 312, 44, { fill: 'rgba(255,248,231,.96)', r: 14, lw: 3, sh: 3 });
      S.text(sv.name, 22, 24, S.fit(sv.name, 130, 17), '#2a2438', 'left');
      bolt(26, 41, 8); bar(40, 36, 150, 12, sv.energy / 100, sv.energy < TCOST ? '#e63946' : '#ffb703');
      S.text(String(Math.round(sv.energy)), 198, 42, 13, '#2a2438', 'left');
      seed(236, 40, 8); S.text('x' + sv.seeds, 248, 41, 15, '#2a2438', 'left');
      if (S.btn(274, 12, 42, 36, '', { color: sv.seeds > 0 && sv.energy < 100 ? '#3ecf6c' : '#b9b2c9', r: 10, icon: (x, y) => { seed(x - 1, y + 1, 9); S.text('+', x + 10, y - 7, 15, '#fff', 'center', '#2a2438'); } })) eat();
      if (showCoins) { S.panel(W - 150, 8, 142, 40, { fill: 'rgba(255,248,231,.96)', r: 14, lw: 3, sh: 3 }); icoCoin(c, W - 130, 28, 12); S.text(money(sv.money), W - 112, 29, 20, '#b86b00', 'left'); }
    };

    const trophyIcon = (x, y, r, tier) => {
      const col = tier === 1 ? '#ffc928' : tier === 2 ? '#d5dde6' : tier === 3 ? '#d98c4a' : '#cbc5da';
      c.save(); c.translate(x, y); c.scale(r / 20, r / 20); c.lineJoin = 'round'; c.lineWidth = 2.6; c.strokeStyle = '#2a2438';
      c.beginPath(); c.moveTo(-12, -14); c.lineTo(12, -14); c.quadraticCurveTo(12, 6, 0, 8); c.quadraticCurveTo(-12, 6, -12, -14); c.closePath(); c.fillStyle = col; c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-12, -10); c.quadraticCurveTo(-21, -10, -17, 0); c.quadraticCurveTo(-14, 4, -9, 3); c.moveTo(12, -10); c.quadraticCurveTo(21, -10, 17, 0); c.quadraticCurveTo(14, 4, 9, 3); c.stroke();
      c.beginPath(); rrp(c, -3, 8, 6, 7, 1); c.fill(); c.stroke(); c.beginPath(); rrp(c, -9, 15, 18, 5, 2); c.fillStyle = shade(col, -.2); c.fill(); c.stroke();
      if (tier) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-5, -8, 2.6, 6, .2, 0, TAU); c.fill(); }
      c.restore();
    };

    let hubDuck = { hop: 0, say: 0, msg: '' };
    const tipMsg = () => {
      if (sv.trains === 0) return 'Welcome! Press TRAIN to make me faster.';
      if (sv.nraces === 0 && sv.trains < 3) return 'Nice! Train a few more times, then try a race.';
      if (sv.nraces === 0) return 'Ready? Hit RACE and win the Meadow Cup!';
      if (sv.energy < TCOST) return 'I am tired. Feed me seeds!';
      return pick(['Quack!', 'Let us win a trophy!', 'Check the shop for hats!', 'Train the skill the next cup needs.', 'Mash those arrow keys in races!']);
    };
    const drawHub = () => {
      st.t += FD; S.lock = !!modal;
      drawFarm(S.t);
      const bx = 480, by = 482, s = 2.6;
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(bx, by + 4, 56 * (1 - hubDuck.hop * .003), 12, 0, 0, TAU); c.fill();
      hubDuck.hop = Math.max(0, hubDuck.hop - 280 * (1 / 60) * 1.1);
      duckDraw(c, bx, by - Math.sin(clamp(hubDuck.hop / 40, 0, 1) * Math.PI) * 40, s, { look: sv.look, t: S.t, pose: sv.energy < TCOST ? 'sad' : hubDuck.hop > 0 ? 'happy' : 'idle', talk: hubDuck.say > 0 });
      if (S.hover(bx - 70, by - 150, 140, 160)) S.cursor = 'pointer';
      if (S.clickIn(bx - 70, by - 150, 140, 160)) { hubDuck.hop = 40; hubDuck.say = 1.6; hubDuck.msg = tipMsg(); quack(1 + rnd(-.1, .15)); }
      hubDuck.say = Math.max(0, hubDuck.say - FD);
      if (hubDuck.say > 0) { const w = Math.min(380, S.tw(hubDuck.msg, 15) + 36); S.panel(bx - w / 2, 230, w, 40, { fill: '#fff', r: 14, lw: 3, sh: 3 }); S.text(hubDuck.msg, bx, 250, 15, '#2a2438'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx - 8, 269); c.lineTo(bx, 282); c.lineTo(bx + 8, 269); c.fill(); }
      drawHud();
      S.panel(12, 66, 232, 232, { fill: 'rgba(255,248,231,.95)', r: 16, lw: 3, sh: 4 });
      S.text('SKILLS', 128, 84, 14, '#8a7a9a', 'center', null, 900);
      DK.STATS.forEach((s2, i) => {
        const y = 100 + i * 48, lv = sv.st[s2.id].lv, b = bonus(s2.id);
        stIcon(s2.id, 40, y + 18, 15);
        S.text(s2.n, 64, y + 8, 15, '#2a2438', 'left'); S.text(i18('Lv {n}', { n: lv }) + (b ? ' +' + b : ''), 232, y + 8, 15, b ? '#2e9c53' : '#2a2438', 'right');
        bar(64, y + 22, 168, 11, lv >= MAXLV ? 1 : sv.st[s2.id].xp / dkNeed(lv), s2.col);
      });
      S.panel(W - 244, 66, 232, 172, { fill: 'rgba(255,248,231,.95)', r: 16, lw: 3, sh: 4 });
      S.text('CUPS', W - 128, 84, 14, '#8a7a9a', 'center', null, 900);
      CUPS.forEach((cp, i) => { const x = W - 226 + (i % 3) * 72, y = 112 + Math.floor(i / 3) * 52; trophyIcon(x + 22, y + 10, 17, sv.trophy[i]); S.text(cp.short, x + 22, y + 38, 11, '#6a5a7a', 'center', null, 800); });
      S.text(i18('{n} race wins', { n: sv.wins }), W - 128, 222, 14, '#2a2438', 'center', null, 800);
      const need = sv.energy < TCOST;
      const bw = 190, gap = 18, x0 = W / 2 - (bw * 3 + gap * 2) / 2;
      if (S.btn(x0, 508, bw, 70, 'TRAIN', { color: '#ff7b54', size: 28, sub: i18('-{n} energy', { n: TCOST }), badge: need ? '!' : null })) { scene = 'trainmenu'; sfx.click(); }
      if (S.btn(x0 + bw + gap, 508, bw, 70, 'RACE', { color: '#3fa9f5', size: 28, sub: i18('-{n} energy', { n: RCOST }) })) { scene = 'map'; sfx.click(); }
      if (S.btn(x0 + (bw + gap) * 2, 508, bw, 70, 'SHOP', { color: '#9b7cf0', size: 28, sub: 'hats and colours' })) { scene = 'shop'; shopSel = null; sfx.click(); }
      if (S.btn(W - 58, H - 56, 46, 44, '?', { color: '#4cc9f0', size: 24, r: 12 })) modal = { k: 'help' };
      if (S.btn(12, H - 56, 46, 44, '', { color: music.on ? '#f08a4b' : '#8a7fa8', r: 12, icon: (x, y) => note(c, x, y) })) { music.toggle(); sv.mus = music.on; persist(); }
      if (S.key('KeyE')) eat();
      if (modal && modal.k === 'help') drawHelp();
    };
    const drawHelp = () => {
      S.lock = false; c.fillStyle = 'rgba(20,14,40,.72)'; c.fillRect(0, 0, W, H);
      const x = 110, y = 40, w = 740, h = 520; S.panel(x, y, w, h, { fill: '#fff8e7', r: 24, lw: 4, sh: 8 });
      S.panel(x + 240, y - 20, w - 480, 46, { fill: '#4cc9f0', r: 14, lw: 3, sh: 3 }); S.text('How to play', x + w / 2, y + 3, 26, '#fff', 'center', '#14607a');
      const items = [['TRAIN', 'Each skill has a minigame. Run, swim, fly and climb to earn XP and level up. It costs energy.'], ['ENERGY', 'Eat seeds (E) to refill energy. Buy seeds in the shop or win them in races.'], ['RACE', 'Tournaments mix terrain: run and climb by alternating the left and right arrows (or A and D), jump with Space or Up, swim with Up and Down, fly by tapping Space.'], ['SHOP', 'Hats, goggles and capes give skill bonuses. Colours are pure style.'], ['GOAL', 'Finish top 3 in a cup to unlock the next one. Beat the Grand Championship to become the champion.']];
      items.forEach(([t, d], i) => { const yy = y + 44 + i * 82; S.text(t, x + 30, yy + 12, 20, '#c0392b', 'left'); S.wrap(d, x + 150, yy, w - 190, 20, 16, '#2a2438', 'left', 700); });
      S.text('Touch: tap the left half to run, swim and climb, the right half to jump, drag to steer in water.', x + w / 2, y + h - 66, 14, '#6a5a7a', 'center', null, 800);
      if (S.btn(x + w / 2 - 70, y + h - 48, 140, 38, 'Got it', { color: '#3ecf6c', size: 18 })) modal = null;
    };

    let shopSel = null, shopTab = 0, shopPage = 0;
    const equipped = it => sv.look[it.slot] === it.id;
    const drawShop = () => {
      S.lock = false;
      drawSky(S.t, '#b9a0f5', '#f2e8ff');
      c.fillStyle = '#8a6fd0'; c.fillRect(0, 430, W, 170); c.fillStyle = '#a58be8'; c.fillRect(0, 430, W, 8);
      drawHud();
      S.panel(30, 64, 300, 520, { fill: 'rgba(255,248,231,.96)', r: 20, lw: 4, sh: 5 });
      S.text(sv.name, 180, 92, S.fit(sv.name, 190, 24), '#2a2438');
      if (S.btn(44, 76, 34, 32, '<', { color: '#9b7cf0', size: 18, r: 10 })) { const i = DK.NAMES.indexOf(sv.name); sv.name = DK.NAMES[(i + DK.NAMES.length - 1) % DK.NAMES.length]; persist(); sfx.click(); }
      if (S.btn(282, 76, 34, 32, '>', { color: '#9b7cf0', size: 18, r: 10 })) { const i = DK.NAMES.indexOf(sv.name); sv.name = DK.NAMES[(i + 1) % DK.NAMES.length]; persist(); sfx.click(); }
      const pv = Object.assign({}, sv.look);
      if (shopSel) { if (shopSel.kind === 'item') pv[DK.IB[shopSel.id].slot] = shopSel.id; else pv.col = shopSel.id; }
      c.fillStyle = 'rgba(138,111,208,.25)'; c.beginPath(); c.ellipse(180, 380, 100, 20, 0, 0, TAU); c.fill();
      duckDraw(c, 180, 380, 3.4, { look: pv, t: S.t, pose: 'idle' });
      DK.STATS.forEach((s2, i) => { const x = 50 + (i % 2) * 140, y = 410 + Math.floor(i / 2) * 42; stIcon(s2.id, x + 12, y + 14, 11); const b = bonus(s2.id); S.text(i18('Lv {n}', { n: sv.st[s2.id].lv }), x + 30, y + 14, 14, '#2a2438', 'left'); if (b) S.text('+' + b, x + 82, y + 14, 14, '#2e9c53', 'left'); });
      S.text('Click an owned item to wear it again to remove it', 180, 560, 11, '#8a7a9a', 'center', null, 800);
      const tabs = ['Hats', 'Faces', 'Neck', 'Colours'];
      tabs.forEach((t, i) => { if (S.btn(350 + i * 144, 64, 136, 40, t, { color: shopTab === i ? '#ffd23f' : '#c9bfe6', textc: shopTab === i ? '#6a3a00' : '#fff', size: 17, on: shopTab === i, r: 12 })) { shopTab = i; shopPage = 0; sfx.click(); } });
      const list = shopTab === 3 ? DK.COLS : DK.ITEMS.filter(it => it.slot === DK.SLOTS[shopTab]);
      const per = 6, pages = Math.ceil(list.length / per); shopPage = Math.min(shopPage, pages - 1);
      let hov = null;
      list.slice(shopPage * per, shopPage * per + per).forEach((it, i) => {
        const x = 350 + (i % 2) * 288, y = 124 + Math.floor(i / 2) * 134, isCol = shopTab === 3;
        const owned = isCol ? !!sv.cols[it.id] : !!sv.owned[it.id], eq = isCol ? sv.look.col === it.id : equipped(it);
        const price = it.cost, can = sv.money >= price, h = S.hover(x, y, 276, 122);
        if (h) hov = it;
        S.panel(x, y, 276, 122, { fill: eq ? '#e5ffe9' : h ? '#fffdf2' : '#fff', line: eq ? '#2e9c53' : '#2a2438', r: 16, lw: 3, sh: 4 });
        c.save(); c.beginPath(); rrp(c, x + 10, y + 10, 70, 70, 12); c.fillStyle = '#efe8ff'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#2a2438'; c.stroke(); c.clip();
        duckHeadPreview(c, x + 42, y + 52, 1.5, isCol ? Object.assign({}, sv.look, { col: it.id, hat: null, face: null }) : Object.assign({}, sv.look, { col: sv.look.col }), isCol ? null : it.id); c.restore();
        S.text(it.n, x + 90, y + 24, S.fit(it.n, 176, 17), '#2a2438', 'left');
        if (!isCol) S.wrap(it.d, x + 90, y + 38, 176, 15, 12, it.b && Object.keys(it.b).length ? '#2e9c53' : '#6a5a7a', 'left', 800);
        else S.text(owned ? 'Owned' : 'A fresh coat of feathers', x + 90, y + 44, 12, '#6a5a7a', 'left', null, 800);
        if (eq) { S.text('WEARING', x + 90, y + 100, 15, '#2e9c53', 'left'); if (S.btn(x + 180, y + 84, 86, 30, isCol ? '' : 'Remove', { color: '#8a7fa8', size: 14, r: 10, enabled: !isCol })) { sv.look[it.slot] = null; persist(); sfx.click(); } }
        else if (owned) { if (S.btn(x + 160, y + 82, 106, 34, 'Wear', { color: '#3ecf6c', size: 16, r: 10 })) { if (isCol) sv.look.col = it.id; else sv.look[it.slot] = it.id; persist(); sfx.click(); quack(1.15); } }
        else if (S.btn(x + 160, y + 82, 106, 34, '$' + price, { color: can ? '#ffb703' : '#b9b2c9', size: 17, r: 10, enabled: can })) {
          sv.money -= price; if (isCol) { sv.cols[it.id] = 1; sv.look.col = it.id; } else { sv.owned[it.id] = 1; sv.look[it.slot] = it.id; }
          persist(); sfx.coin(); sfx.cheer(); S.mkScr = true; S.confetti(180, 330, 40); S.mkScr = false;
        }
      });
      shopSel = hov ? (shopTab === 3 ? { kind: 'col', id: hov.id } : { kind: 'item', id: hov.id }) : null;
      if (pages > 1) {
        if (S.btn(560, 544, 44, 34, '<', { color: '#9b7cf0', size: 18, r: 10, enabled: shopPage > 0 })) shopPage--;
        S.text(`${shopPage + 1} / ${pages}`, 640, 562, 16, '#fff', 'center', '#4a3a8a');
        if (S.btn(676, 544, 44, 34, '>', { color: '#9b7cf0', size: 18, r: 10, enabled: shopPage < pages - 1 })) shopPage++;
      }
      S.text('Seeds', 780, 548, 14, '#fff', 'left', '#4a3a8a');
      if (S.btn(830, 540, 100, 40, '$14 seed', { color: sv.money >= 14 ? '#3ecf6c' : '#b9b2c9', size: 14, r: 10, enabled: sv.money >= 14, icon: (x, y) => seed(x - 4, y, 8) })) { sv.money -= 14; sv.seeds++; persist(); sfx.coin(); }
      if (S.btn(350, 540, 110, 40, 'Back', { color: '#e8584a', size: 18 })) { scene = 'hub'; sfx.click(); }
    };

    const thumb = (k, x, y, w, h, t) => {
      c.save(); c.beginPath(); rrp(c, x, y, w, h, 14); c.clip();
      if (k === 'run') { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#8fd8ff'); g.addColorStop(1, '#eaf8ff'); c.fillStyle = g; c.fillRect(x, y, w, h); c.fillStyle = '#d9533f'; c.fillRect(x, y + h * .62, w, h * .38); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(x, y + h * .62 + i * h * .12); c.lineTo(x + w, y + h * .62 + i * h * .12); c.stroke(); } c.fillStyle = '#fff'; c.fillRect(x + w * .72, y + h * .5, 6, h * .22); c.fillRect(x + w * .72 + 26, y + h * .5, 6, h * .22); c.fillRect(x + w * .72, y + h * .5, 32, 6); }
      else if (k === 'swim') { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#9fe3ff'); g.addColorStop(.3, '#3fb4e8'); g.addColorStop(1, '#1c64b5'); c.fillStyle = g; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= w; i += 8) c.lineTo(x + i, y + h * .3 + Math.sin(i * .12 + t * 3) * 4); c.stroke(); c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.beginPath(); c.arc(x + w * .75, y + h * .62, 14, 0, TAU); c.stroke(); }
      else if (k === 'fly') { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#5fb0ff'); g.addColorStop(1, '#d9f4ff'); c.fillStyle = g; c.fillRect(x, y, w, h); dkSkyCloud(c, x + 30 + Math.sin(t) * 8, y + h * .6, .7); dkSkyCloud(c, x + w * .6, y + h * .3, .5); c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.beginPath(); c.ellipse(x + w * .78, y + h * .5, 10, 22, 0, 0, TAU); c.stroke(); }
      else { c.fillStyle = '#ffcf9a'; c.fillRect(x, y, w, h); c.fillStyle = '#a7805a'; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + h * .75); c.lineTo(x + w, y + h * .1); c.lineTo(x + w, y + h); c.fill(); c.strokeStyle = '#6a4a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + h * .75); c.lineTo(x + w, y + h * .1); c.stroke(); c.fillStyle = '#8a8a96'; c.beginPath(); c.arc(x + w * .62, y + h * .28, 14, 0, TAU); c.fill(); c.stroke(); }
      c.restore();
      duckDraw(c, x + w * .34, y + h * (k === 'swim' ? .66 : k === 'fly' ? .72 : k === 'climb' ? .66 : .9), .95, { look: sv.look, t, pose: k, rot: k === 'climb' ? -.45 : 0 });
    };
    const drawTrainMenu = () => {
      S.lock = false;
      drawSky(S.t, '#ffb88a', '#ffe8d0'); c.fillStyle = '#7bc86c'; c.fillRect(0, 470, W, 130);
      drawHud();
      S.panel(W / 2 - 170, 60, 340, 48, { fill: '#ff7b54', r: 16, lw: 4, sh: 4 }); S.text('Training grounds', W / 2, 85, 26, '#fff', 'center', '#8a2e10');
      DK.STATS.forEach((s2, i) => {
        const x = 30 + (i % 2) * 455, y = 124 + Math.floor(i / 2) * 190, w = 445, h = 176;
        S.panel(x, y, w, h, { fill: '#fff8e7', r: 20, lw: 4, sh: 5 });
        thumb(s2.id, x + 12, y + 12, 180, 152, S.t);
        const lv = sv.st[s2.id].lv, b = bonus(s2.id), can = sv.energy >= TCOST;
        stIcon(s2.id, x + 218, y + 32, 15); S.text(s2.n, x + 240, y + 30, 21, '#2a2438', 'left');
        S.text(i18('Lv {n}', { n: lv }) + (b ? ' +' + b : ''), x + w - 16, y + 30, 20, b ? '#2e9c53' : '#c0392b', 'right');
        bar(x + 204, y + 52, w - 224, 12, lv >= MAXLV ? 1 : sv.st[s2.id].xp / dkNeed(lv), s2.col);
        S.text(lv >= MAXLV ? 'MAX' : `${sv.st[s2.id].xp} / ${dkNeed(lv)} XP`, x + 204, y + 78, 13, '#6a5a7a', 'left', null, 800);
        S.text(i18('Best {n} m', { n: Math.round(sv.bestM[s2.id]) }), x + w - 16, y + 78, 13, '#6a5a7a', 'right', null, 800);
        if (S.btn(x + 204, y + 96, w - 224, 56, can ? 'Train!' : 'Too tired', { color: can ? s2.col : '#b9b2c9', size: 22, sub: can ? i18('-{n} energy', { n: TCOST }) : 'eat a seed first', enabled: can })) startTrain(s2.id);
      });
      if (S.btn(30, 520, 120, 48, 'Back', { color: '#e8584a', size: 20 })) { scene = 'hub'; sfx.click(); }
    };

    const CB = { l: [20, 498, 116, 78], r: [146, 498, 116, 78], a: [698, 498, 242, 78], d: [580, 498, 108, 78] };
    const inR = (r, x = S.mx, y = S.my) => S.inside(r[0], r[1], r[2], r[3], x, y);
    let tapSide = 0;
    const readCtl = mode => {
      const k = c2 => S.ks(c2), has = c2 => S.keys.has(c2);
      const ctl = { l: k('ArrowLeft') || k('KeyA'), r: k('ArrowRight') || k('KeyD'), a: k('Space') || k('ArrowUp') || k('KeyW'), up: has('ArrowUp') || has('KeyW'), dn: has('ArrowDown') || has('KeyS'), ptrY: null, hl: has('ArrowLeft') || has('KeyA'), hr: has('ArrowRight') || has('KeyD'), ha: has('Space') || has('ArrowUp') || has('KeyW') };
      if (S.pressedS) {
        if (mode === 'fly') { if (!inR(CB.d)) ctl.a = true; }
        else if (inR(CB.l)) ctl.l = true;
        else if (inR(CB.r)) ctl.r = true;
        else if ((mode === 'run' || mode === 'climb') && inR(CB.a)) ctl.a = true;
        else if (S.touch && S.my > 120 && !inR(CB.d) && !inR(CB.a)) {
          if (S.mx < 520) { ctl[tapSide ? 'l' : 'r'] = true; tapSide ^= 1; }
          else if (mode === 'run' || mode === 'climb') ctl.a = true;
        }
      }
      if (S.down) {
        const dn = inR(CB.d, S.downX, S.downY) && inR(CB.d), au2 = inR(CB.a, S.downX, S.downY) && inR(CB.a);
        if (dn) { ctl.dn = true; ctl.hd = true; }
        if (au2 && mode === 'swim') { ctl.up = true; ctl.hu = true; }
        if (mode === 'swim' && !dn && !au2 && S.downY < 490 && S.my < 490 && !inR(CB.l, S.downX, S.downY) && !inR(CB.r, S.downX, S.downY)) ctl.ptrY = S.my;
        if (inR(CB.l, S.downX, S.downY) && inR(CB.l)) ctl.hl = true;
        if (inR(CB.r, S.downX, S.downY) && inR(CB.r)) ctl.hr = true;
        if (au2 && mode !== 'swim') ctl.ha = true;
      }
      return ctl;
    };
    const feed = (m, ctl, dt, fly) => {
      if (ctl.l) { m.pace += m.last === 'l' ? .35 : 1; m.last = 'l'; }
      if (ctl.r) { m.pace += m.last === 'r' ? .35 : 1; m.last = 'r'; }
      if (fly && ctl.a) m.pace += 1;
      m.pace *= Math.exp(-2.5 * dt);
    };
    const effOf = (m, fly) => clamp(m.pace / (fly ? 1.5 : S.touch ? 2.4 : 3), 0, 1);
    const drawCtl = (mode, ctl, label) => {
      const btn = (r, lab, sub, col, on, tri) => {
        c.save(); c.globalAlpha = on ? .96 : .66; S.panel(r[0], r[1] + (on ? 3 : 0), r[2], r[3] - (on ? 3 : 0), { fill: col, r: 18, lw: 3, sh: on ? 0 : 4 }); c.globalAlpha = 1;
        if (tri) { c.fillStyle = '#fff'; c.strokeStyle = '#2a2438'; c.lineWidth = 2.5; c.beginPath(); const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2 - 8, d = tri; c.moveTo(cx - 14 * d, cy); c.lineTo(cx + 10 * d, cy - 16); c.lineTo(cx + 10 * d, cy + 16); c.closePath(); c.fill(); c.stroke(); }
        else S.text(lab, r[0] + r[2] / 2, r[1] + r[3] / 2 - 8, 24, '#fff', 'center', '#2a2438');
        S.text(sub, r[0] + r[2] / 2, r[1] + r[3] - 16, 12, '#fff', 'center', '#2a2438', 800); c.restore();
      };
      if (mode !== 'fly') { btn(CB.l, '', 'A / left', '#3fa9f5', ctl.hl || ctl.l, 1); btn(CB.r, '', 'D / right', '#ff7b54', ctl.hr || ctl.r, -1); }
      if (mode === 'run' || mode === 'climb') btn(CB.a, 'JUMP', 'Space / Up', '#5fc26a', ctl.ha || ctl.a);
      if (mode === 'swim') { btn(CB.d, 'DIVE', 'Down / S', '#3fa9f5', ctl.dn); btn(CB.a, 'RISE', 'Up / W', '#5fc26a', ctl.up); }
      if (mode === 'fly') { btn(CB.a, 'FLAP', 'Space / tap', '#9b7cf0', ctl.ha || ctl.a); btn(CB.d, 'DIVE', 'Down / S', '#3fa9f5', ctl.dn); }
    };
    const popS = (x, y, s, col, sz = 24) => { S.mkScr = true; S.pop(x, y, s, col, sz); S.mkScr = false; };
    const sparkS = (x, y, n, col) => { S.mkScr = true; S.spark(x, y, n, col, 160, 300, .6); S.mkScr = false; };

    const XPF = { run: .2, swim: .24, fly: .21, climb: .3 };
    const TXT = {
      run: 'Alternate LEFT and RIGHT (A and D) as fast as you can to sprint. Press SPACE or UP to jump the hurdles.',
      swim: 'Mash LEFT and RIGHT to paddle. Steer with UP and DOWN, or drag with the mouse or a finger. Grab golden rings, dodge jellyfish, rocks and logs.',
      fly: 'Press SPACE (or click, or tap) in a steady rhythm to flap and stay in the air. Fly through golden rings. Avoid storm clouds and birds.',
      climb: 'Alternate LEFT and RIGHT (A and D) to climb the cliff. Press SPACE or UP to jump rolling boulders.'
    };
    let tr = null, lastCtl = {};
    const startTrain = k => {
      if (sv.energy < TCOST) { toast('Too tired! Feed your duck a seed.'); return; }
      tr = { k, phase: 'intro', t: 0, time: 25, m: { pace: 0, last: '' }, dist: 0, v: 0, jy: 0, jvy: 0, air: false, stun: 0, objs: [], nextObj: 520, cleared: 0, hits: 0, rings: 0, boost: 0, y: k === 'fly' ? 300 : 330, vy: 0, cd: 0, res: null, cnt: 3.4 };
      scene = 'train'; sfx.click();
    };
    const beginPlay = () => {
      if (sv.energy < TCOST) { toast('Too tired! Feed your duck a seed.'); scene = 'trainmenu'; return; }
      sv.energy -= TCOST; sv.trains++; tr.phase = 'count'; tr.cnt = 3.4; persist();
    };
    const finishTrain = () => {
      const k = tr.k, meters = tr.dist / 10, before = { lv: sv.st[k].lv, xp: sv.st[k].xp };
      const xp = Math.max(4, Math.round(meters * XPF[k] + tr.rings * 1.5 + tr.cleared));
      const up = addXp(k, xp), coins = Math.round(xp * .1);
      sv.money += coins; sv.bestM[k] = Math.max(sv.bestM[k], meters); persist();
      tr.res = { meters, xp, up, coins, before, t: 0, k }; tr.phase = 'result';
      if (up > 0) { sfx.lvl(); S.mkScr = true; S.confetti(W / 2, 330, 50); S.mkScr = false; } else sfx.cheer();
    };

    const groundSim = (dt, ctl, mode) => {
      const eff = effOf(tr.m, false), lv = lvE(mode), base = dkBase(mode, lv);
      const vt = base * (.35 + .86 * eff) * (tr.stun > 0 ? .3 : 1);
      tr.v += (vt - tr.v) * Math.min(1, dt * 4); tr.dist += tr.v * dt; tr.stun = Math.max(0, tr.stun - dt);
      if (ctl.a && !tr.air) { tr.jvy = 560; tr.air = true; sfx.jump(); }
      if (tr.air) { tr.jy += tr.jvy * dt; tr.jvy -= 1750 * dt; if (tr.jy <= 0) { tr.jy = 0; tr.air = false; } }
      while (tr.nextObj < tr.dist + 1100) { tr.objs.push({ wx: tr.nextObj, hit: false, ok: false, rot: 0 }); tr.nextObj += rnd(440, 650); }
      for (const o of tr.objs) {
        if (mode === 'climb') { o.wx -= 120 * dt; o.rot += dt * 4; }
        const rel = o.wx - tr.dist;
        if (!o.hit && !o.ok && Math.abs(rel) < (mode === 'climb' ? 26 : 20)) {
          if (tr.jy < (mode === 'climb' ? 40 : 34)) { o.hit = true; tr.stun = .75; tr.v *= .25; tr.hits++; sfx.thud(); S.shake = 6; popS(260, 330, 'Ouch!', '#ff9b9b'); }
          else { o.ok = true; tr.cleared++; sfx.coin(); popS(260, 330 - tr.jy, '+1', '#ffe14d', 22); }
        } else if (!o.ok && !o.hit && rel < -30) { o.ok = true; tr.cleared++; }
      }
      tr.objs = tr.objs.filter(o => o.wx - tr.dist > -260);
    };
    const swimSim = (dt, ctl) => {
      const eff = effOf(tr.m, false), lv = lvE('swim'), base = dkBase('swim', lv);
      const vt = base * (.35 + .86 * eff) * (tr.boost > 0 ? 1.3 : 1) * (tr.stun > 0 ? .3 : 1);
      tr.v += (vt - tr.v) * Math.min(1, dt * 4); tr.dist += tr.v * dt; tr.stun = Math.max(0, tr.stun - dt); tr.boost = Math.max(0, tr.boost - dt);
      if (ctl.ptrY != null) tr.y += (clamp(ctl.ptrY, 170, 505) - tr.y) * Math.min(1, dt * 9);
      else tr.y += ((ctl.dn ? 1 : 0) - (ctl.up ? 1 : 0)) * 310 * dt;
      tr.y = clamp(tr.y, 168, 510);
      while (tr.nextObj < tr.dist + 1100) {
        const r = Math.random(), t = r < .42 ? 'ring' : r < .62 ? 'jelly' : r < .8 ? 'rock' : 'log';
        tr.objs.push({ t, wx: tr.nextObj, y: t === 'ring' ? rnd(200, 490) : t === 'jelly' ? rnd(220, 440) : t === 'rock' ? 548 : 160, taken: false, hit: false, ph: rnd(0, 6) });
        tr.nextObj += rnd(250, 380);
      }
      for (const o of tr.objs) {
        const dx = o.wx - tr.dist, oy = o.t === 'jelly' ? o.y + Math.sin(S.t * 2 + o.ph) * 40 : o.y;
        if (o.taken || o.hit) continue;
        if (o.t === 'ring' && Math.abs(dx) < 30 && Math.abs(oy - tr.y) < 40) { o.taken = true; tr.rings++; tr.boost = 2; sfx.coin(); popS(260, tr.y - 30, 'BOOST', '#ffe14d', 22); sparkS(260, tr.y, 10, '#ffe14d'); }
        else if (o.t === 'jelly' && Math.abs(dx) < 34 && Math.abs(oy - tr.y) < 40) { o.hit = true; tr.stun = .8; tr.v *= .3; sfx.thud(); S.shake = 6; popS(260, tr.y - 30, 'Zap!', '#ff9bd0'); }
        else if (o.t === 'rock' && Math.abs(dx) < 34 && tr.y > 470) { o.hit = true; tr.stun = .8; tr.v *= .3; sfx.thud(); S.shake = 6; popS(260, tr.y - 30, 'Ouch!', '#ff9b9b'); }
        else if (o.t === 'log' && Math.abs(dx) < 48 && tr.y < 202) { o.hit = true; tr.stun = .8; tr.v *= .3; sfx.thud(); S.shake = 6; popS(260, tr.y + 30, 'Bonk!', '#ff9b9b'); }
      }
      tr.objs = tr.objs.filter(o => o.wx - tr.dist > -200);
    };
    const flySim = (dt, ctl) => {
      const lv = lvE('fly'), base = dkBase('fly', lv), grav = Math.max(520, 760 - lv * 5);
      tr.cd -= dt;
      if (ctl.a && tr.cd <= 0) { tr.vy = Math.max(tr.vy - 230, -350); tr.cd = .08; sfx.flap(); }
      tr.vy = clamp(tr.vy + (ctl.dn ? grav * 1.8 : grav) * dt, -360, 470); tr.y += tr.vy * dt;
      if (tr.y < 62) { tr.y = 62; tr.vy = Math.max(0, tr.vy); }
      if (tr.y > 515) { tr.y = 515; tr.vy = -280; tr.stun = .6; tr.v *= .4; sfx.thud(); S.shake = 6; popS(260, 470, 'Bump!', '#ff9b9b'); }
      const eff = effOf(tr.m, true), vt = base * (.35 + .86 * eff) * (tr.boost > 0 ? 1.3 : 1) * (tr.stun > 0 ? .35 : 1);
      tr.v += (vt - tr.v) * Math.min(1, dt * 4); tr.dist += tr.v * dt; tr.stun = Math.max(0, tr.stun - dt); tr.boost = Math.max(0, tr.boost - dt);
      while (tr.nextObj < tr.dist + 1100) {
        const r = Math.random(), t = r < .5 ? 'ring' : r < .75 ? 'cloud' : 'bird';
        tr.objs.push({ t, wx: tr.nextObj, y: rnd(110, 470), taken: false, hit: false, ph: rnd(0, 6) });
        tr.nextObj += rnd(250, 360);
      }
      for (const o of tr.objs) {
        if (o.t === 'bird') o.wx -= 110 * dt;
        const dx = o.wx - tr.dist; if (o.taken || o.hit) continue;
        if (o.t === 'ring' && Math.abs(dx) < 22 && Math.abs(o.y - tr.y) < 48) { o.taken = true; tr.rings++; tr.boost = 2; sfx.coin(); popS(260, tr.y - 40, 'BOOST', '#ffe14d', 22); sparkS(260, tr.y, 10, '#ffe14d'); }
        else if (o.t !== 'ring' && Math.hypot(dx, o.y - tr.y) < (o.t === 'cloud' ? 50 : 34)) { o.hit = true; tr.stun = .8; tr.v *= .35; tr.vy = 160; sfx.thud(); S.shake = 6; popS(260, tr.y - 30, o.t === 'cloud' ? 'Zap!' : 'Squawk!', '#ff9b9b'); }
      }
      tr.objs = tr.objs.filter(o => o.wx - tr.dist > -200);
    };

    const drawRing = (x, y, rx, ry, t) => {
      c.save(); c.translate(x, y); c.lineWidth = 7; c.strokeStyle = '#2a2438'; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.stroke();
      c.lineWidth = 4; c.strokeStyle = '#ffd23f'; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.stroke();
      c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(0, 0, rx - 1, ry - 1, 0, 3.6 + Math.sin(t * 3) * .2, 4.6); c.stroke(); c.restore();
    };
    const drawBoulder = (x, y, r, rot) => {
      c.save(); c.translate(x, y); c.rotate(rot); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438';
      c.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = r * (.88 + .12 * Math.sin(i * 2.7)); c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = '#9a8f86'; c.fill(); c.stroke();
      c.fillStyle = '#b8aea4'; c.beginPath(); c.arc(-r * .25, -r * .3, r * .35, 0, TAU); c.fill(); c.strokeStyle = '#6a625c'; c.lineWidth = 2; c.beginPath(); c.moveTo(r * .1, r * .1); c.lineTo(r * .5, r * .35); c.moveTo(-r * .4, r * .3); c.lineTo(-r * .1, r * .55); c.stroke(); c.restore();
    };
    const drawHurdle = (x, y) => {
      c.save(); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.fillStyle = '#fff';
      c.beginPath(); rrp(c, x - 18, y - 36, 6, 36, 2); c.fill(); c.stroke(); c.beginPath(); rrp(c, x + 12, y - 36, 6, 36, 2); c.fill(); c.stroke();
      c.beginPath(); rrp(c, x - 20, y - 38, 40, 10, 3); c.fillStyle = '#e63946'; c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 6, y - 37, 8, 8); c.fillRect(x + 10, y - 37, 6, 8); c.restore();
    };
    const drawJelly = (x, y, t, ph) => {
      c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438';
      const sq = 1 + Math.sin(t * 5 + ph) * .1;
      c.strokeStyle = '#f08ad0'; c.lineWidth = 3.4; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 8, 8); c.quadraticCurveTo(i * 8 + Math.sin(t * 4 + i) * 7, 24, i * 8 + Math.sin(t * 4 + i + 1) * 5, 40); c.stroke(); }
      c.strokeStyle = '#2a2438'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 8); c.quadraticCurveTo(-26 * sq, -34, 0, -34); c.quadraticCurveTo(26 * sq, -34, 26, 8); c.quadraticCurveTo(0, 14, -26, 8); c.closePath(); c.fillStyle = 'rgba(255,150,220,.92)'; c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-8, -20, 8, 5, -.4, 0, TAU); c.fill(); c.restore();
    };
    const drawBird = (x, y, t) => {
      c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.scale(-1, 1);
      const w = Math.sin(t * 12) * 16;
      c.fillStyle = '#4a4a66'; c.beginPath(); c.ellipse(0, 0, 20, 12, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(-4, -4); c.quadraticCurveTo(-8, -26 + w, 8, -30 + w); c.quadraticCurveTo(6, -10, 8, -2); c.closePath(); c.fillStyle = '#34344e'; c.fill(); c.stroke();
      c.fillStyle = '#4a4a66'; c.beginPath(); c.arc(18, -6, 9, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ffb703'; c.beginPath(); c.moveTo(25, -8); c.lineTo(36, -5); c.lineTo(25, -2); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(20, -8, 3, 0, TAU); c.fill(); c.fillStyle = '#e63946'; c.beginPath(); c.arc(21, -8, 1.4, 0, TAU); c.fill(); c.restore();
    };
    const drawStorm = (x, y, t) => {
      c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438';
      const bl = [[-22, 6, 20], [0, -8, 28], [24, 6, 20]];
      for (const pass of [0, 1]) {
        const e = pass ? 0 : 3; c.fillStyle = pass ? '#6a6a8a' : '#2a2438';
        for (const [bx, by, br] of bl) { c.beginPath(); c.arc(bx, by, br + e, 0, TAU); c.fill(); }
        c.beginPath(); c.rect(-22 - e, 6 - e, 46 + e * 2, 20 + e * 2); c.fill();
      }
      c.fillStyle = '#7e7ea2'; c.beginPath(); c.arc(-8, -16, 12, 0, TAU); c.fill();
      if (Math.sin(t * 9) > 0) { c.fillStyle = '#ffe14d'; c.beginPath(); c.moveTo(-4, 24); c.lineTo(8, 24); c.lineTo(0, 38); c.lineTo(10, 38); c.lineTo(-8, 56); c.lineTo(-2, 42); c.lineTo(-10, 42); c.closePath(); c.fill(); c.stroke(); }
      c.restore();
    };

    const trainBg = k => {
      const d = tr.dist;
      if (k === 'run') {
        const g = c.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#6fc3f5'); g.addColorStop(1, '#d9f0ff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        dkSkyCloud(c, ((-d * .03 + 120) % 1200 + 1200) % 1200 - 140, 70, 1, 'rgba(255,255,255,.9)'); dkSkyCloud(c, ((-d * .05 + 640) % 1200 + 1200) % 1200 - 140, 120, .8, 'rgba(255,255,255,.9)');
        c.fillStyle = '#7a6fa8'; c.fillRect(0, 190, W, 150); c.fillStyle = '#6a5f98'; c.fillRect(0, 190, W, 10);
        const cr = mulberry(11), off = (d * .35) % 28;
        for (let row = 0; row < 5; row++) for (let i = -2; i < 38; i++) { const x = i * 28 - off + (row % 2) * 14, y = 214 + row * 22; cr(); c.fillStyle = ['#ff6b8b', '#ffd23f', '#fff', '#6bd6ff', '#9be37e', '#b78cf5'][Math.floor(((i + 100) * 7 + row * 3 + Math.floor(d * .35 / 28) * 5) % 6)]; c.beginPath(); c.arc(x, y + (Math.sin(S.t * 6 + i + row) * 1.8), 7, 0, TAU); c.fill(); c.fillStyle = '#f0c8a0'; c.beginPath(); c.arc(x, y - 9 + Math.sin(S.t * 6 + i + row) * 1.8, 5, 0, TAU); c.fill(); }
        c.fillStyle = '#2a2438'; c.fillRect(0, 330, W, 6);
        const tg = c.createLinearGradient(0, 336, 0, 600); tg.addColorStop(0, '#e2674d'); tg.addColorStop(1, '#b8402c'); c.fillStyle = tg; c.fillRect(0, 336, W, 264);
        c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; for (let i = 0; i < 4; i++) { const y = 380 + i * 60; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.8)'; const o2 = d % 200; for (let x = -o2; x < W; x += 200) c.fillRect(x, 480, 70, 5);
        c.font = '900 22px ' + FONT; c.fillStyle = 'rgba(255,255,255,.55)'; c.textAlign = 'center'; const m0 = Math.floor(d / 1000); for (let i = m0; i < m0 + 3; i++) { const x = 260 + i * 1000 - d; c.fillText(i * 100 + 'm', x, 560); }
      } else if (k === 'swim') {
        const g = c.createLinearGradient(0, 130, 0, 600); g.addColorStop(0, '#6fd3ff'); g.addColorStop(.35, '#2f9fe0'); g.addColorStop(1, '#0f4a9a'); c.fillStyle = '#9fe0ff'; c.fillRect(0, 0, W, 150);
        dkSkyCloud(c, ((-d * .03 + 300) % 1200 + 1200) % 1200 - 140, 40, .8, 'rgba(255,255,255,.95)');
        c.fillStyle = g; c.fillRect(0, 150, W, 450);
        c.save(); c.globalAlpha = .12; c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const x = i * 190 + Math.sin(S.t * .4 + i) * 40 - 40; c.beginPath(); c.moveTo(x, 150); c.lineTo(x + 70, 150); c.lineTo(x + 200, 560); c.lineTo(x + 90, 560); c.fill(); } c.restore();
        c.fillStyle = '#d8b878'; c.beginPath(); c.moveTo(0, 600); for (let x = 0; x <= W; x += 20) c.lineTo(x, 560 + Math.sin((x + d * .8) * .02) * 6); c.lineTo(W, 600); c.fill();
        c.strokeStyle = '#2a2438'; c.lineWidth = 3; c.stroke();
        const pr = mulberry(5); for (let i = 0; i < 14; i++) { const x = ((i * 90 - (d * .6) % 1260) + 1260) % 1260 - 120, h = 40 + pr() * 40; c.strokeStyle = '#2f9a5a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 565); c.quadraticCurveTo(x + Math.sin(S.t * 2 + i) * 14, 565 - h * .5, x + Math.sin(S.t * 2 + i) * 8, 565 - h); c.stroke(); }
        c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= W; x += 10) c.lineTo(x, 150 + Math.sin(x * .03 + S.t * 3 - d * .01) * 3); c.stroke();
      } else if (k === 'fly') {
        const g = c.createLinearGradient(0, 0, 0, 600); g.addColorStop(0, '#4a9cf5'); g.addColorStop(.7, '#bfe8ff'); g.addColorStop(1, '#eaf8ff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) dkSkyCloud(c, ((-d * (.08 + i * .03) + i * 260) % 1400 + 1400) % 1400 - 180, 60 + i * 80, .9 + (i % 3) * .3, 'rgba(255,255,255,.85)');
        c.fillStyle = '#8fd47a'; c.beginPath(); c.moveTo(0, 600); for (let x = 0; x <= W; x += 20) c.lineTo(x, 556 + Math.sin((x + d * .25) * .011) * 22 + Math.sin((x + d * .25) * .03) * 6); c.lineTo(W, 600); c.fill(); c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.stroke();
      } else {
        const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#ffb67a'); g.addColorStop(1, '#ffe9c8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        c.fillStyle = '#e0a070'; c.beginPath(); c.moveTo(0, 420); for (let x = 0; x <= W; x += 30) c.lineTo(x, 300 + Math.sin((x + d * .06) * .008) * 60 + Math.sin((x + d * .06) * .02) * 18); c.lineTo(W, 420); c.fill();
        c.fillStyle = '#c98c5c'; c.beginPath(); c.moveTo(0, 460); for (let x = 0; x <= W; x += 30) c.lineTo(x, 360 + Math.sin((x + d * .12) * .011 + 1) * 50); c.lineTo(W, 460); c.fill();
        dkSkyCloud(c, ((-d * .04 + 500) % 1200 + 1200) % 1200 - 140, 70, .9, 'rgba(255,255,255,.8)');
      }
    };

    const drawTrainPlay = () => {
      const k = tr.k, d = tr.dist, ctl = lastCtl;
      c.save(); if (S.shake > 0) c.translate(rnd(-S.shake, S.shake) * .6, rnd(-S.shake, S.shake) * .6);
      trainBg(k);
      if (k === 'run') {
        for (const o of tr.objs) { const x = 260 + o.wx - d; if (x > -40 && x < W + 40) { if (o.hit) { c.save(); c.translate(x, 470); c.rotate(.5); c.translate(-x, -470); drawHurdle(x, 470); c.restore(); } else drawHurdle(x, 470); } }
        c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(260, 472, 40 * (1 - tr.jy / 200), 9, 0, 0, TAU); c.fill();
        duckDraw(c, 260, 470 - tr.jy, 1.8, { look: sv.look, t: S.t * (.3 + tr.v / 200), pose: tr.air ? 'happy' : tr.stun > 0 ? 'sad' : 'run', rot: tr.stun > 0 ? -.2 : 0 });
      } else if (k === 'climb') {
        const a = .62;
        c.save(); c.translate(260, 470); c.rotate(-a);
        const gg = c.createLinearGradient(0, 0, 0, 300); gg.addColorStop(0, '#b78a5a'); gg.addColorStop(1, '#6a4a2a'); c.fillStyle = gg; c.fillRect(-900, 0, 2400, 700);
        c.strokeStyle = 'rgba(60,34,14,.4)'; c.lineWidth = 3; const off = d % 90; for (let x = -900 - off; x < 1500; x += 90) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x + 30, 60); c.lineTo(x + 8, 120); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,.18)'; for (let x = -900 - off; x < 1500; x += 90) c.fillRect(x + 40, 10, 16, 6);
        c.lineWidth = 4; c.strokeStyle = '#2a2438'; c.beginPath(); c.moveTo(-900, 0); c.lineTo(1500, 0); c.stroke();
        c.strokeStyle = '#e63946'; c.lineWidth = 3; const off2 = d % 140; for (let x = -900 - off2; x < 1500; x += 140) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -22); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, -24, 4, 0, TAU); c.fill(); }
        for (const o of tr.objs) { const x = o.wx - d; if (x > -90 && x < 1200) drawBoulder(x, -26, 26, o.rot); }
        duckDraw(c, 0, -(tr.jy), 1.8, { look: sv.look, t: S.t * (.3 + tr.v / 100), pose: tr.air ? 'happy' : tr.stun > 0 ? 'sad' : 'climb' });
        c.restore();
      } else if (k === 'swim') {
        for (const o of tr.objs) {
          const x = 260 + o.wx - d; if (x < -60 || x > W + 60 || o.taken) continue;
          if (o.t === 'ring') drawRing(x, o.y, 15, 30, S.t);
          else if (o.t === 'jelly') drawJelly(x, o.y + Math.sin(S.t * 2 + o.ph) * 40, S.t, o.ph);
          else if (o.t === 'rock') { c.save(); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.fillStyle = '#8a8a96'; c.beginPath(); c.moveTo(x - 36, 566); c.lineTo(x - 18, 506); c.lineTo(x - 4, 534); c.lineTo(x + 12, 492); c.lineTo(x + 38, 566); c.closePath(); c.fill(); c.stroke(); c.restore(); }
          else { c.save(); c.translate(x, 150 + Math.sin(S.t * 2 + x * .02) * 3); c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.fillStyle = '#9a6a3a'; c.beginPath(); rrp(c, -56, -4, 112, 34, 16); c.fill(); c.stroke(); c.fillStyle = '#b8864e'; c.beginPath(); c.ellipse(-52, 13, 8, 15, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = '#6a4220'; c.lineWidth = 2; c.beginPath(); c.moveTo(-30, 8); c.lineTo(10, 12); c.moveTo(0, 20); c.lineTo(36, 18); c.stroke(); c.restore(); }
        }
        const sub = tr.y > 160;
        duckDraw(c, 260, tr.y + 24, 1.5, { look: sv.look, t: S.t * (.4 + tr.v / 140), pose: 'swim', rot: clamp((ctl.dn ? .25 : ctl.up ? -.25 : 0), -.3, .3) });
        c.fillStyle = 'rgba(47,159,224,.28)'; c.fillRect(0, 150, W, 450);
        if (sub && tr.v > 100) { c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { const bx = 230 - ((S.t * 90 + i * 40) % 160), by = tr.y + Math.sin(S.t * 6 + i) * 10; c.beginPath(); c.arc(bx, by, 3 + (i % 2) * 2, 0, TAU); c.fill(); } }
      } else {
        for (const o of tr.objs) {
          const x = 260 + o.wx - d; if (x < -70 || x > W + 70 || o.taken) continue;
          if (o.t === 'ring') drawRing(x, o.y, 14, 40, S.t); else if (o.t === 'cloud') drawStorm(x, o.y, S.t); else drawBird(x, o.y, S.t + o.ph);
        }
        duckDraw(c, 260, tr.y + 26, 1.5, { look: sv.look, t: S.t, pose: 'fly', lean: clamp(tr.vy / 700, -.4, .45) - .1 });
      }
      c.restore();
      if (tr.boost > 0) { c.save(); c.globalAlpha = .5; c.strokeStyle = '#fff'; c.lineWidth = 3; for (let i = 0; i < 8; i++) { const y = 200 + ((i * 97 + S.t * 400) % 300), x = 120 + ((i * 131 + S.t * 900) % 700); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 70, y); c.stroke(); } c.restore(); }
      S.panel(W / 2 - 150, 10, 300, 32, { fill: 'rgba(255,248,231,.95)', r: 14, lw: 3, sh: 2 }); bar(W / 2 - 138, 20, 276, 12, tr.time / 25, '#3ecf6c');
      S.text(Math.ceil(Math.max(0, tr.time)) + 's', W / 2, 52, 18, '#fff', 'center', '#2a2438');
      S.panel(12, 8, 150, 44, { fill: 'rgba(255,248,231,.95)', r: 14, lw: 3, sh: 2 }); S.text(Math.round(tr.dist / 10) + ' m', 87, 32, 24, '#2a2438');
      if (k !== 'run' && k !== 'climb') { S.panel(W - 150, 8, 138, 44, { fill: 'rgba(255,248,231,.95)', r: 14, lw: 3, sh: 2 }); drawRing(W - 128, 30, 8, 14, S.t); S.text('x ' + tr.rings, W - 106, 31, 22, '#2a2438', 'left'); }
      else { S.panel(W - 150, 8, 138, 44, { fill: 'rgba(255,248,231,.95)', r: 14, lw: 3, sh: 2 }); S.text(i18('Jumped {n}', { n: tr.cleared }), W - 81, 31, 16, '#2a2438'); }
      const eff = effOf(tr.m, k === 'fly');
      S.panel(300, 512, 270, 54, { fill: 'rgba(255,248,231,.9)', r: 14, lw: 3, sh: 2 }); S.text(k === 'fly' ? 'FLAP RHYTHM' : 'POWER', 435, 526, 12, '#6a5a7a', 'center', null, 900); bar(314, 538, 242, 16, eff, eff > .85 ? '#3ecf6c' : eff > .45 ? '#ffb703' : '#ff7b54');
      drawCtl(k, ctl);
    };

    const trainText = (s, x, y, w, size) => S.wrap(s, x, y, w, size + 5, size, '#2a2438', 'left', 700);
    const drawTrain = () => {
      S.lock = false;
      const k = tr.k, s2 = DK.STATS.find(q => q.id === k);
      if (tr.phase === 'intro') {
        S.lock = false; trainBgPreview(k);
        c.fillStyle = 'rgba(20,14,40,.55)'; c.fillRect(0, 0, W, H);
        const x = 180, y = 80, w = 600, h = 440; S.panel(x, y, w, h, { fill: '#fff8e7', r: 24, lw: 4, sh: 8 });
        S.panel(x + 160, y - 20, w - 320, 46, { fill: s2.col, r: 14, lw: 3, sh: 3 }); S.text(i18('{s} training', { s: i18(s2.n) }), x + w / 2, y + 3, 24, '#fff', 'center', s2.dk);
        stIcon(k, x + 70, y + 110, 34);
        S.text(i18('Lv {n}', { n: sv.st[k].lv }) + (bonus(k) ? ' +' + bonus(k) : ''), x + 70, y + 160, 20, '#2a2438');
        trainText(TXT[k], x + 130, y + 76, w - 160, 18);
        S.text('Your top speed grows with every level.', x + w / 2, y + 222, 15, '#6a5a7a', 'center', null, 800);
        duckDraw(c, x + w / 2, y + (k === 'fly' ? 352 : 340), k === 'fly' ? 1.7 : 2.2, { look: sv.look, t: S.t, pose: k, rot: k === 'climb' ? -.4 : 0 });
        S.text(i18('Costs {a} energy   (you have {b})', { a: TCOST, b: Math.round(sv.energy) }), x + w / 2, y + 366, 15, sv.energy < TCOST ? '#c0392b' : '#6a5a7a', 'center', null, 800);
        if (S.btn(x + w / 2 - 110, y + 380, 220, 48, 'Start', { color: sv.energy >= TCOST ? '#3ecf6c' : '#b9b2c9', size: 24, enabled: sv.energy >= TCOST }) || (S.key('Enter') && sv.energy >= TCOST)) { beginPlay(); sfx.click(); }
        if (S.btn(x + 14, y + h - 56, 100, 40, 'Back', { color: '#e8584a', size: 16, r: 12 })) { scene = 'trainmenu'; sfx.click(); }
        return;
      }
      if (tr.phase === 'count' || tr.phase === 'play') {
        drawTrainPlay();
        if (tr.phase === 'count') {
          const n = Math.ceil(tr.cnt - .4), f = (tr.cnt - .4) % 1; c.save(); c.translate(W / 2, 250); const sc = 1 + (1 - f) * .5; c.scale(sc, sc); c.globalAlpha = .4 + f * .6; S.text(String(clamp(n, 1, 3)), 0, 0, 120, '#fff', 'center', '#2a2438'); c.restore();
        } else if (tr.t < .7) { c.save(); c.globalAlpha = 1 - tr.t / .7; S.text('GO!', W / 2, 250 - tr.t * 40, 120, '#ffe14d', 'center', '#2a2438'); c.restore(); }
        return;
      }
      drawTrainPlay();
      c.fillStyle = 'rgba(20,14,40,.6)'; c.fillRect(0, 0, W, H);
      const r = tr.res; r.t += FD;
      const x = 200, y = 60, w = 560, h = 480; S.panel(x, y, w, h, { fill: '#fff8e7', r: 24, lw: 4, sh: 8 });
      S.panel(x + 140, y - 20, w - 280, 46, { fill: r.up > 0 ? '#ffb703' : s2.col, r: 14, lw: 3, sh: 3 }); S.text(r.up > 0 ? 'LEVEL UP!' : 'Time!', x + w / 2, y + 3, 26, '#fff', 'center', '#6a3a00');
      duckDraw(c, x + 130, y + 190, 2.4, { look: sv.look, t: S.t, pose: r.xp > 30 ? 'happy' : 'idle', talk: r.t < 1.5 });
      S.text(Math.round(r.meters * eo(r.t * 1.6)) + ' m', x + 380, y + 90, 44, '#2a2438');
      S.text(k === 'run' || k === 'climb' ? i18('{n} obstacles cleared', { n: tr.cleared }) : i18('{n} rings collected', { n: tr.rings }), x + 380, y + 128, 17, '#6a5a7a', 'center', null, 800);
      const shown = Math.round(r.xp * eo((r.t - .4) * 1.4));
      S.text('+' + shown + ' XP', x + 380, y + 172, 30, s2.col === '#ffffff' ? '#000' : s2.dk, 'center');
      S.text('+$' + Math.round(r.coins * eo((r.t - .4) * 1.4)), x + 380, y + 206, 20, '#b86b00', 'center');
      stIcon(k, x + 60, y + 300, 18); S.text(i18(s2.n) + '  ' + i18('Lv {n}', { n: sv.st[k].lv }), x + 90, y + 300, 22, '#2a2438', 'left');
      const xp0 = r.up > 0 ? 0 : r.before.xp, frac = sv.st[k].lv >= MAXLV ? 1 : (r.up > 0 ? sv.st[k].xp : lerp(r.before.xp, sv.st[k].xp, eo((r.t - .4) * 1.2))) / dkNeed(sv.st[k].lv); void xp0;
      bar(x + 60, y + 326, w - 120, 18, frac, s2.col);
      S.text(i18('{a} / {b} XP to next level', { a: sv.st[k].xp, b: dkNeed(sv.st[k].lv) }), x + w / 2, y + 366, 14, '#6a5a7a', 'center', null, 800);
      if (r.up > 0) S.text(r.up > 1 ? i18('+{n} levels!', { n: r.up }) : '+1 level!', x + w - 70, y + 300, 22, '#c0392b', 'right');
      const again = sv.energy >= TCOST;
      if (S.btn(x + 40, y + h - 70, 220, 52, again ? 'Train again' : 'Too tired', { color: again ? '#3ecf6c' : '#b9b2c9', size: 20, enabled: again, sub: again ? `-${TCOST} energy` : null }) || (again && S.key('Enter'))) { const kk = tr.k; startTrain(kk); beginPlay(); }
      if (S.btn(x + w - 260, y + h - 70, 220, 52, 'Back', { color: '#ff7b54', size: 20 }) || S.key('Escape')) { scene = 'trainmenu'; sfx.click(); }
      if (!again) S.text('Eat a seed (E) to refill energy', x + w / 2, y + h - 80, 13, '#c0392b', 'center', null, 800);
    };
    const trainBgPreview = k => { const save = tr.dist; tr.dist = S.t * 120; trainBg(k); tr.dist = save; };
    const stepTrain = dt => {
      const k = tr.k;
      if (tr.phase === 'count') {
        tr.cnt -= dt; const n = Math.ceil(tr.cnt - .4);
        if (tr.lastN !== n) { tr.lastN = n; if (n >= 1 && n <= 3) sfx.beep(false); }
        if (tr.cnt <= .4) { tr.phase = 'play'; sfx.beep(true); }
        lastCtl = readCtl(k); return;
      }
      if (tr.phase !== 'play') return;
      const ctl = lastCtl = readCtl(k);
      tr.time -= dt; tr.t += dt;
      feed(tr.m, ctl, dt, k === 'fly');
      if (k === 'run' || k === 'climb') groundSim(dt, ctl, k); else if (k === 'swim') swimSim(dt, ctl); else flySim(dt, ctl);
      if (tr.time <= 0) { tr.time = 0; finishTrain(); }
    };

    const PAL = {
      meadow: { sky: ['#6fc3f5', '#d9f0ff'], g: '#7bc86c', gt: '#5aa84a', hill: ['#a9e09a', '#8fd07f'], deco: 'tree' },
      river: { sky: ['#8fd8ff', '#f4faff'], g: '#6cbf6a', gt: '#4ea24e', hill: ['#b4dca0', '#8fcf9f'], deco: 'reed' },
      rock: { sky: ['#ffae70', '#ffe9c8'], g: '#c98c5c', gt: '#a86e3e', hill: ['#e8b080', '#d29868'], deco: 'spire' },
      cloud: { sky: ['#4a9cf5', '#eaf8ff'], g: '#f4f8ff', gt: '#cfe0f2', hill: ['#ffffff', '#e4f2ff'], deco: 'puff' },
      jungle: { sky: ['#6fcf9a', '#e4fbe4'], g: '#4a9a4a', gt: '#2f7a3a', hill: ['#4a9a6a', '#2f7a50'], deco: 'palm' },
      stadium: { sky: ['#2a2a5a', '#7a66b0'], g: '#e2674d', gt: '#b8402c', hill: ['#4a3a7a', '#3a2c66'], deco: 'light' }
    };
    const RV = (n, col, hat, face, neck, lv, sk, acc, bias = {}) => ({ n, look: { col, hat, face, neck }, sk, acc, lv: { run: lv + (bias.run || 0), swim: lv + (bias.swim || 0), fly: lv + (bias.fly || 0), climb: lv + (bias.climb || 0) } });
    const CUPS = [
      {
        id: 'meadow', n: 'Meadow Cup', short: 'Meadow', pal: 'meadow', col: '#7bc86c', terr: ['run', 'swim'],
        blurb: 'A friendly warm-up on the farm. Sprint through the meadow and paddle across the pond.',
        rivals: [RV('Waddles', 'white', null, null, null, 2, .6, .7, { run: 1 }), RV('Dilly', 'mallard', 'cap', null, null, 3, .65, .74, { swim: 1 }), RV('Pippin', 'pink', 'party', null, 'bow', 4, .68, .78), RV('Gus', 'blue', null, 'shades', null, 5, .7, .8, { run: 1 })],
        races: [{ n: 'Farm Sprint', segs: [['run', 3000], ['swim', 1600], ['run', 2400]] }, { n: 'Pond Paddle', segs: [['swim', 2000], ['run', 2600], ['swim', 1800]] }, { n: 'Barnyard Dash', segs: [['run', 2000], ['swim', 1400], ['run', 2000], ['swim', 1400], ['run', 1800]] }]
      },
      {
        id: 'river', n: 'Riverbank Cup', short: 'River', pal: 'river', col: '#3fa9f5', terr: ['run', 'swim', 'climb'],
        blurb: 'Rivers, rapids and the first steep banks. Time to learn how to climb.',
        rivals: [RV('Reed', 'green', null, null, null, 6, .66, .76, { swim: 1 }), RV('Marla', 'purple', 'swimcap', null, null, 7, .7, .8, { swim: 2, climb: -1 }), RV('Otto', 'black', 'helmet', null, 'scarf', 8, .72, .82, { climb: 2 }), RV('Splashy', 'blue', null, 'goggles', null, 9, .74, .84, { run: -1 })],
        races: [{ n: 'Bank Scramble', segs: [['climb', 2000], ['run', 2600], ['swim', 1800]] }, { n: 'Rapids Run', segs: [['run', 2200], ['climb', 1800], ['swim', 2000], ['run', 1800]] }, { n: 'River Marathon', segs: [['swim', 1800], ['run', 2000], ['climb', 2200], ['swim', 1600], ['run', 1600]] }]
      },
      {
        id: 'rock', n: 'Rocky Pass Cup', short: 'Rocky', pal: 'rock', col: '#c98c5c', terr: ['run', 'swim', 'climb'],
        blurb: 'Boulders everywhere. The cliffs are long and the rivals are tough climbers.',
        rivals: [RV('Granite', 'black', 'helmet', null, null, 10, .7, .8, { climb: 3 }), RV('Pebble', 'mallard', 'cowboy', null, 'scarf', 11, .72, .82, { run: 1 }), RV('Boulder Bob', 'white', 'band', 'shades', null, 12, .74, .84, { climb: 1, swim: -2 }), RV('Dusty', 'yellow', 'pirate', null, null, 13, .76, .86)],
        races: [{ n: 'Cliff Hanger', segs: [['climb', 2400], ['run', 2000], ['climb', 2400]] }, { n: 'Canyon Crossing', segs: [['run', 2000], ['climb', 2400], ['swim', 1600], ['climb', 2000]] }, { n: 'Summit Rush', segs: [['climb', 2000], ['swim', 1800], ['run', 2000], ['climb', 2600], ['run', 1600]] }]
      },
      {
        id: 'cloud', n: 'Cloud Valley Cup', short: 'Cloud', pal: 'cloud', col: '#9b7cf0', terr: ['run', 'swim', 'climb', 'fly'],
        blurb: 'Gaps in the ground and birds in the sky. Your wings will finally pay off.',
        rivals: [RV('Skye', 'pink', 'wizard', 'aviator', null, 12, .72, .82, { fly: 3 }), RV('Nimbus', 'white', null, 'aviator', 'cape', 13, .74, .84, { fly: 2 }), RV('Gale', 'blue', 'top', null, null, 14, .76, .86, { fly: 1 }), RV('Zephyr', 'purple', 'crown', null, null, 15, .78, .88, { fly: 1 })],
        races: [{ n: 'First Flight', segs: [['run', 2000], ['fly', 2600], ['run', 1800]] }, { n: 'Sky Hop', segs: [['fly', 2400], ['swim', 1600], ['fly', 2400]] }, { n: 'Cloud Circuit', segs: [['run', 1600], ['fly', 2200], ['climb', 1800], ['fly', 2400], ['run', 1400]] }]
      },
      {
        id: 'jungle', n: 'Jungle Run Cup', short: 'Jungle', pal: 'jungle', col: '#2f8a3a', terr: ['run', 'swim', 'climb', 'fly'],
        blurb: 'Everything at once. Vines, rivers, cliffs and canyons with no time to breathe.',
        rivals: [RV('Vine', 'green', 'cowboy', null, 'scarf', 15, .74, .84), RV('Tiki', 'mallard', 'party', 'goggles', null, 16, .76, .86, { swim: 2 }), RV('Mango', 'yellow', 'chef', null, 'bell', 17, .78, .88, { fly: 2 }), RV('Rumble', 'black', 'pirate', 'shades', 'cape', 18, .8, .9, { run: 1, climb: 1 })],
        races: [{ n: 'Vine Swing', segs: [['run', 2000], ['swim', 1600], ['climb', 2000], ['fly', 2400], ['run', 1600]] }, { n: 'Canopy Climb', segs: [['climb', 2000], ['fly', 2200], ['run', 1800], ['swim', 1800], ['run', 1600]] }, { n: 'Temple Dash', segs: [['run', 1800], ['climb', 1800], ['swim', 1600], ['run', 1400], ['fly', 2400], ['climb', 1600], ['run', 1400]] }]
      },
      {
        id: 'grand', n: 'Grand Championship', short: 'Grand', pal: 'stadium', col: '#ffb703', terr: ['run', 'swim', 'climb', 'fly'],
        blurb: 'The final. One huge race against the best ducks in the world. Only gold makes you champion.',
        rivals: [RV('Lady Plume', 'white', 'crown', 'monocle', 'cape', 20, .82, .9, { fly: 2 }), RV('Turbo', 'blue', 'band', 'goggles', 'scarf', 21, .84, .91, { run: 2, swim: 1 }), RV('Dark Drake', 'black', 'wizard', 'shades', 'cape', 22, .85, .92, { climb: 2 }), RV('Sir Quackington', 'yellow', 'top', 'monocle', 'bow', 23, .88, .94, { run: 1, fly: 1 })],
        races: [{ n: 'The Grand Final', segs: [['run', 2200], ['swim', 1800], ['climb', 2200], ['fly', 2600], ['run', 1800], ['swim', 1600], ['climb', 2400], ['fly', 2400], ['run', 2000]] }]
      }
    ];
    const ordn = n => i18(n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'));
    const PTS = [10, 6, 3, 1, 0], MONEY = [3, 2, 1.3, .7, .3];
    const TERRN = { run: 'RUN', swim: 'SWIM', fly: 'FLY', climb: 'CLIMB' };
    const cupOpen = i => i === 0 || sv.trophy[i - 1] > 0;

    let rc = null;
    const sm = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
    const segAt = x => { const ss = rc.segs; for (let i = 0; i < ss.length; i++) if (x < ss[i].xe) return ss[i]; return ss[ss.length - 1]; };
    const Lat = (s, x) => s.L0 + (s.L1 - s.L0) * clamp((x - s.xs) / (s.xe - s.xs), 0, 1);
    const dipAt = (s, x) => s.k === 'swim' ? 380 * sm((x - s.xs) / 170) * sm((s.xe - x) / 170) : s.k === 'fly' ? 440 * sm((x - s.xs) / 130) * sm((s.xe - x) / 130) : 0;
    const Tat = x => { const s = segAt(x); return Lat(s, x) + dipAt(s, x) + (s.k === 'run' ? Math.sin(x * .006) * 9 * sm((x - s.xs) / 120) * sm((s.xe - x) / 120) : 0); };
    const fdAt = x => { const s = segAt(x); return s.k === 'swim' ? dipAt(s, x) : 0; };
    const slopeAt = x => Math.atan2(Tat(x + 8) - Tat(x - 8), 16);
    const hh = i => { let t = (i * 374761393 + 668265263) >>> 0; t = ((t ^ (t >>> 13)) * 1274126177) >>> 0; return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };

    const buildCourse = def => {
      const segs = [{ k: 'run', xs: 0, xe: 260, L0: 0, L1: 0, lead: true }];
      let x = 260, L = 0;
      for (const [k, len] of def.segs) { const L1 = k === 'climb' ? L - len * .5 : L; segs.push({ k, xs: x, xe: x + len, L0: L, L1, len }); x += len; L = L1; }
      const fin = x + 120; segs.push({ k: 'run', xs: x, xe: fin + 1600, L0: L, L1: L, tail: true });
      return { segs, fin };
    };
    const genObjs = segs => {
      const o = [];
      for (const s of segs) {
        if (s.lead || s.tail) continue;
        let x = s.xs + (s.k === 'climb' ? 560 : 300); const end = s.xe - 220;
        while (x < end) {
          const r = Math.random();
          if (s.k === 'run') { o.push({ t: r < .2 ? 'mud' : 'hurdle', x0: x, wx: x }); x += rnd(430, 620); }
          else if (s.k === 'climb') { o.push({ t: 'boulder', x0: x, wx: x, rot: 0, act: false, min: s.xs }); x += rnd(420, 640); }
          else if (s.k === 'swim') { const t = r < .42 ? 'ring' : r < .62 ? 'jelly' : r < .8 ? 'rock' : 'log'; o.push({ t, x0: x, wx: x, d: t === 'ring' ? rnd(50, 320) : rnd(80, 280), ph: rnd(0, 6) }); x += rnd(250, 380); }
          else { const t = r < .5 ? 'fring' : r < .75 ? 'cloud' : 'bird'; o.push({ t, x0: x, wx: x, fy: rnd(120, 420), ph: rnd(0, 6), act: false }); x += rnd(250, 360); }
        }
      }
      return o;
    };

    const startRace = (ci, ri) => {
      const cup = CUPS[ci], def = cup.races[ri], course = buildCourse(def), segs = course.segs;
      const racers = [{ id: 0, n: sv.name, look: sv.look, lane: 2, x: 150 - 2 * 22, v: 0, stun: 0, boost: 0, fin: null, ph: 0, mode: 'run', jy: 0 }];
      const lanes = [0, 1, 3, 4];
      cup.rivals.forEach((r, i) => racers.push({ id: i + 1, n: r.n, look: Object.assign({ col: 'yellow', hat: null, face: null, neck: null }, r.look), lane: lanes[i], x: 150 - lanes[i] * 22, v: 0, stun: 0, boost: 0, fin: null, ph: rnd(0, 6), sk: r.sk, acc: r.acc, lv: r.lv, ri: 0, dec: null, mode: 'run', jy: 0, dep: 14, fy: 470 }));
      const P = racers[0]; Object.assign(P, { m: { pace: 0, last: '' }, air: false, jvy: 0, dep: 14, fy: 470, vy: 0, cd: 0, mud: false, cleared: 0, hits: 0, rings: 0, meters: { run: 0, swim: 0, fly: 0, climb: 0 } });
      rc = { ci, ri, cup, def, pal: PAL[cup.pal], segs, fin: course.fin, objs: genObjs(segs), racers, P, riv: racers.slice(1), phase: 'intro', t: 0, cnt: 3.4, cam: { x: P.x - 300, y: -450 }, order: [], finT: 0, res: null, lastN: 0 };
      rc.objs.sort((a, b) => a.x0 - b.x0);
      rc.cam.y = Tat(P.x) - 450;
      scene = 'race'; lastCtl = {}; sfx.click();
    };
    const beginRace = () => {
      if (sv.energy < RCOST) { toast('Too tired! Feed your duck a seed.'); return; }
      sv.energy -= RCOST; persist(); rc.phase = 'count'; rc.cnt = 3.4; sfx.click();
    };

    const pDuckY = (P, cam) => {
      const s = segAt(P.x), mode = s.k;
      if (mode === 'swim') return Lat(s, P.x) + P.dep - cam.y + 24;
      if (mode === 'fly') return Lat(s, P.x) + P.fy - 470 - cam.y + 26;
      return Tat(P.x) - P.jy - cam.y;
    };
    const hitFx = (P, txt, col) => { P.stun = .75; P.v *= .25; P.hits++; sfx.thud(); S.shake = 6; popS(300, pDuckY(P, rc.cam) - 70, txt, col); };
    const switchMode = (P, to, from) => {
      if (to === 'swim') { P.dep = 14; P.jy = 0; P.air = false; sfx.splash(); sparkS(300, rc.cam ? pDuckY(P, rc.cam) : 200, 14, '#bfe8ff'); }
      else if (to === 'fly') { P.fy = from === 'swim' ? 420 : 470 - P.jy; P.vy = -120; P.jy = 0; P.air = false; }
      else { if (from === 'fly') { P.jy = Math.max(0, 470 - P.fy - 26); P.jvy = Math.max(-200, P.vy * .3); P.air = P.jy > 0; } else if (from === 'swim') { P.jy = 0; P.air = false; } }
      P.mode = to;
    };
    const crossObj = (r, o) => {
      if (o.t === 'ring' || o.t === 'fring') { if (Math.random() < r.acc * .7) { r.boost = 2; } }
      else if (Math.random() > r.acc) { r.stun = o.t === 'mud' ? .5 : .75; r.v *= .3; }
    };

    const stepPlayer = (R, dt) => {
      const P = R.P, s = segAt(P.x), mode = s.k;
      if (mode !== P.mode) switchMode(P, mode, P.mode);
      const ctl = P.fin ? {} : (lastCtl = readCtl(mode));
      feed(P.m, ctl, dt, mode === 'fly');
      const eff = P.fin ? 0 : effOf(P.m, mode === 'fly'), base = dkBase(mode, lvE(mode));
      const vt = base * (.35 + .86 * eff) * (P.stun > 0 ? .3 : 1) * (P.boost > 0 ? 1.3 : 1) * (P.mud ? .55 : 1);
      if (P.fin) P.v *= Math.exp(-1.6 * dt); else P.v += (vt - P.v) * Math.min(1, dt * 4);
      const dx0 = P.v * dt; P.x += dx0; P.stun = Math.max(0, P.stun - dt); P.boost = Math.max(0, P.boost - dt);
      if (!P.fin) P.meters[mode] += dx0 / 10;
      P.mud = false;
      const L = Lat(s, P.x);
      if (mode === 'run' || mode === 'climb') {
        if (ctl.a && !P.air) { P.jvy = 560; P.air = true; sfx.jump(); }
        if (P.air) { P.jy += P.jvy * dt; P.jvy -= 1750 * dt; if (P.jy <= 0) { P.jy = 0; P.air = false; } }
      } else if (mode === 'swim') {
        if (ctl.ptrY != null) P.dep += ((ctl.ptrY - (L - R.cam.y)) - P.dep) * Math.min(1, dt * 9);
        else P.dep += ((ctl.dn ? 1 : 0) - (ctl.up ? 1 : 0)) * 310 * dt;
        P.dep = clamp(P.dep, 12, Math.max(12, fdAt(P.x) - 26));
      } else {
        P.cd -= dt;
        const lv = lvE('fly'), grav = Math.max(520, 760 - lv * 5);
        if (ctl.a && P.cd <= 0) { P.vy = Math.max(P.vy - 230, -350); P.cd = .08; sfx.flap(); }
        P.vy = clamp(P.vy + (ctl.dn ? grav * 1.8 : grav) * dt, -360, 470); P.fy += P.vy * dt;
        if (P.fy < 62) { P.fy = 62; P.vy = Math.max(0, P.vy); }
        const dip = dipAt(s, P.x), fl = 434 + dip;
        if (dip < 100) { if (P.fy > fl) { P.fy = fl; P.vy = -280; P.stun = .6; P.v *= .4; sfx.thud(); S.shake = 6; popS(300, 400, 'Bump!', '#ff9b9b'); } }
        else if (P.fy > 610) { P.fy = 300; P.vy = 0; P.stun = 1.2; P.v *= .3; P.hits++; sfx.splash(); S.shake = 8; popS(300, 300, 'Whoa!', '#ff9b9b'); }
      }
      const dive = P.dep;
      for (const o of R.objs) {
        if (o.t === 'boulder') { if (!o.act && P.x > o.x0 - 1100) o.act = true; if (o.act && !o.gone) { o.wx -= 120 * dt; o.rot += dt * 4; if (o.wx < o.min - 80) o.gone = true; } }
        else if (o.t === 'bird') { if (!o.act && P.x > o.x0 - 1100) o.act = true; if (o.act) o.wx -= 110 * dt; }
        const dx = o.wx - P.x;
        if (o.done || o.gone || Math.abs(dx) > 100) continue;
        const sx = 300;
        if (o.t === 'hurdle') { if (Math.abs(dx) < 20) { o.done = true; if (P.jy < 34) { o.hit = true; hitFx(P, 'Ouch!', '#ff9b9b'); } else { P.cleared++; sfx.coin(); popS(sx, pDuckY(P, R.cam) - 80, '+1', '#ffe14d', 22); } } }
        else if (o.t === 'boulder') { if (Math.abs(dx) < 26) { o.done = true; if (P.jy < 40) hitFx(P, 'Ouch!', '#ff9b9b'); else { P.cleared++; sfx.coin(); popS(sx, pDuckY(P, R.cam) - 80, '+1', '#ffe14d', 22); } } }
        else if (o.t === 'mud') { if (Math.abs(dx) < 80 && P.jy < 14 && mode === 'run') P.mud = true; }
        else if (o.t === 'ring') { if (Math.abs(dx) < 30 && Math.abs(dive - o.d) < 42 && mode === 'swim') { o.done = true; P.rings++; P.boost = 2; sfx.coin(); popS(sx, pDuckY(P, R.cam) - 60, 'BOOST', '#ffe14d', 22); sparkS(sx, pDuckY(P, R.cam) - 20, 10, '#ffe14d'); } }
        else if (o.t === 'jelly') { if (Math.abs(dx) < 34 && mode === 'swim' && Math.abs(dive - (o.d + Math.sin(S.t * 2 + o.ph) * 40)) < 42) { o.done = true; hitFx(P, 'Zap!', '#ff9bd0'); } }
        else if (o.t === 'rock') { if (Math.abs(dx) < 34 && mode === 'swim' && dive > fdAt(o.wx) - 100) { o.done = true; hitFx(P, 'Ouch!', '#ff9b9b'); } }
        else if (o.t === 'log') { if (Math.abs(dx) < 48 && mode === 'swim' && dive < 42) { o.done = true; hitFx(P, 'Bonk!', '#ff9b9b'); } }
        else if (o.t === 'fring') { if (Math.abs(dx) < 22 && mode === 'fly' && Math.abs(o.fy - P.fy) < 48) { o.done = true; P.rings++; P.boost = 2; sfx.coin(); popS(sx, pDuckY(P, R.cam) - 60, 'BOOST', '#ffe14d', 22); sparkS(sx, pDuckY(P, R.cam) - 20, 10, '#ffe14d'); } }
        else if (o.t === 'cloud' || o.t === 'bird') { if (mode === 'fly' && Math.hypot(dx, o.fy - P.fy) < (o.t === 'cloud' ? 50 : 34)) { o.done = true; hitFx(P, o.t === 'cloud' ? 'Zap!' : 'Squawk!', '#ff9b9b'); P.vy = 160; } }
      }
    };
    const stepRival = (R, r, dt) => {
      const s = segAt(r.x), mode = s.k; r.mode = mode;
      if (r.fin != null) { r.v *= Math.exp(-1.6 * dt); r.x += r.v * dt; }
      else {
        const eff = clamp(r.sk + Math.sin(R.t * .9 + r.ph) * .1 + Math.sin(R.t * 2.3 + r.ph * 2) * .05, .3, 1);
        const rub = 1 - clamp((r.x - R.P.x) / 7000, -.07, .07);
        const vt = dkBase(mode, r.lv[mode]) * (.35 + .86 * eff) * (r.stun > 0 ? .3 : 1) * (r.boost > 0 ? 1.25 : 1) * rub;
        r.v += (vt - r.v) * Math.min(1, dt * 3); r.x += r.v * dt; r.stun = Math.max(0, r.stun - dt); r.boost = Math.max(0, r.boost - dt);
        while (r.ri < R.objs.length && R.objs[r.ri].x0 <= r.x) { crossObj(r, R.objs[r.ri]); r.ri++; r.dec = null; }
        if (r.x >= R.fin) { r.fin = R.t; R.order.push(r.id); }
      }
      if (mode === 'swim') { const fd = fdAt(r.x), tg = 60 + r.lane * 55 + Math.sin(R.t * 1.3 + r.ph) * 35; r.dep += (clamp(tg, 12, Math.max(12, fd - 26)) - r.dep) * Math.min(1, dt * 3); r.jy = 0; }
      else if (mode === 'fly') { const dip = dipAt(s, r.x), tg = 190 + r.lane * 45 + Math.sin(R.t * 1.7 + r.ph) * 60; r.fy += (Math.min(tg, dip < 100 ? 434 + dip : 1e9) - r.fy) * Math.min(1, dt * 3); r.jy = 0; }
      else {
        const o = R.objs[r.ri]; let hop = 0;
        if (o && (o.t === 'hurdle' || o.t === 'boulder' || o.t === 'mud') && o.x0 - r.x < 110 && o.x0 - r.x > -10) { if (r.dec == null) r.dec = Math.random() < r.acc; if (r.dec && r.stun <= 0) hop = 55 * Math.sin(Math.PI * clamp(1 - (o.x0 - r.x) / 110, 0, 1)); }
        r.jy += (hop - r.jy) * Math.min(1, dt * 18); r.dep = 14; r.fy = 470 - (r.jy > 0 ? 0 : 0);
      }
    };
    const standings = R => {
      const arr = R.racers.slice();
      arr.sort((a, b) => (a.dnf ? 1 : 0) - (b.dnf ? 1 : 0) || ((a.fin != null && b.fin != null) ? a.fin - b.fin : a.fin != null ? -1 : b.fin != null ? 1 : b.x - a.x));
      return arr;
    };
    const finishRace = R => {
      const arr = standings(R), place = arr.indexOf(R.P) + 1, pts = new Array(R.racers.length).fill(0);
      arr.forEach((r, i) => { pts[r.id] = PTS[i]; });
      const cupI = R.ci, money = Math.round((18 + cupI * 14) * MONEY[place - 1]), seeds = place === 1 ? 2 : place === 2 ? 1 : 0;
      const xp = {}, ups = {};
      for (const k in R.P.meters) { const x = Math.round(R.P.meters[k] * .1); xp[k] = x; if (R.P.meters[k] > 20) ups[k] = addXp(k, Math.max(1, x)); }
      sv.money += money; sv.seeds += seeds; sv.nraces++; if (place === 1) sv.wins++;
      sv.runs[cupI].push([place, pts]);
      persist();
      R.res = { arr, place, pts, money, seeds, xp, ups, t: 0, time: R.P.fin };
      R.phase = 'result';
      if (place <= 3) { sfx.cheer(); S.mkScr = true; S.confetti(W / 2, 200, place === 1 ? 70 : 30); S.mkScr = false; } else sfx.thud();
    };

    const stepRace = dt => {
      const R = rc, P = R.P;
      if (R.phase === 'intro' || R.phase === 'result') { R.res && (R.res.t += dt); return; }
      if (R.phase === 'count') {
        R.cnt -= dt; const n = Math.ceil(R.cnt - .4);
        if (R.lastN !== n) { R.lastN = n; if (n >= 1 && n <= 3) sfx.beep(false); }
        lastCtl = readCtl('run');
        if (R.cnt <= .4) { R.phase = 'race'; R.t = 0; sfx.beep(true); }
        return;
      }
      R.t += dt;
      stepPlayer(R, dt);
      for (const r of R.riv) stepRival(R, r, dt);
      if (P.x >= R.fin && P.fin == null) {
        P.fin = R.t; R.order.push(0); R.phase = 'fin'; R.finT = 0;
        S.mkScr = true; S.confetti(300, 260, 24); S.mkScr = false; sfx.cheer();
      }
      if (R.phase === 'fin') { R.finT += dt; if (R.finT > 6.5 || R.riv.every(r => r.fin != null) || R.t > 260) finishRace(R); }
      else if (R.t > 260) { P.fin = R.t; finishRace(R); }
      const s = segAt(P.x), mode = s.k, tx = mode === 'swim' ? Lat(s, P.x) - 150 : mode === 'fly' ? Lat(s, P.x) - 470 : Tat(P.x + 110) - 450;
      R.cam.y += (tx - R.cam.y) * Math.min(1, dt * 3.5); R.cam.x = P.x - 300;
    };

    const drawProp = (k, x, y, r) => {
      c.save(); c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438';
      if (k === 'tree') {
        c.fillStyle = '#8a5a2a'; c.beginPath(); rrp(c, -6, -48, 12, 50, 3); c.fill(); c.stroke();
        c.fillStyle = '#4fae4a'; for (const [ox, oy, rr] of [[-18, -62, 22], [18, -62, 22], [0, -80, 28]]) { c.beginPath(); c.arc(ox, oy, rr * (.85 + r * .3), 0, TAU); c.fill(); c.stroke(); }
        c.fillStyle = '#62c25a'; c.beginPath(); c.arc(-6, -86, 12, 0, TAU); c.fill();
      } else if (k === 'reed') {
        for (let i = 0; i < 4; i++) { const ox = (i - 1.5) * 9, h = 60 + ((i * 37 + r * 90) % 40); c.strokeStyle = '#4a8a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(ox, 0); c.quadraticCurveTo(ox + 6, -h * .5, ox + 2 + (i - 1.5) * 3, -h); c.stroke(); c.fillStyle = '#8a5a2a'; c.strokeStyle = '#2a2438'; c.lineWidth = 2.4; c.beginPath(); rrp(c, ox + (i - 1.5) * 3 - 1, -h - 16, 6, 18, 3); c.fill(); c.stroke(); }
      } else if (k === 'spire') {
        const h = 70 + r * 70; c.fillStyle = '#a5784c'; c.beginPath(); c.moveTo(-26, 2); c.lineTo(-8, -h); c.lineTo(6, -h * .8); c.lineTo(14, -h * .95); c.lineTo(30, 2); c.closePath(); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(-8, -h); c.lineTo(-26, 2); c.lineTo(-10, 2); c.lineTo(-2, -h * .6); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(60,34,14,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(4, -h * .7); c.lineTo(8, -h * .3); c.moveTo(-14, -h * .3); c.lineTo(-8, -6); c.stroke();
      } else if (k === 'puff') {
        c.fillStyle = '#fff'; for (const [ox, oy, rr] of [[-20, -10, 16], [0, -18, 22], [22, -10, 16]]) { c.beginPath(); c.arc(ox, oy, rr, 0, TAU); c.fill(); c.stroke(); }
        c.fillStyle = '#fff'; c.beginPath(); c.arc(-20, -10, 14, 0, TAU); c.arc(0, -18, 20, 0, TAU); c.arc(22, -10, 14, 0, TAU); c.fill();
      } else if (k === 'palm') {
        c.strokeStyle = '#2a2438'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(14, -50, 6, -96); c.stroke(); c.strokeStyle = '#9a6a3a'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(14, -50, 6, -96); c.stroke();
        c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.fillStyle = '#3aa04a';
        for (let i = 0; i < 6; i++) { const a = -Math.PI * .95 + i * Math.PI * .38; c.save(); c.translate(6, -96); c.rotate(a + Math.PI / 2 - .2); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, -34, 0, -62); c.quadraticCurveTo(-14, -34, 0, 0); c.fill(); c.stroke(); c.restore(); }
        c.fillStyle = '#7a4a22'; c.beginPath(); c.arc(2, -92, 5, 0, TAU); c.arc(11, -90, 5, 0, TAU); c.fill();
      } else {
        c.fillStyle = '#4a4a6a'; c.beginPath(); rrp(c, -4, -120, 8, 122, 2); c.fill(); c.stroke();
        c.fillStyle = '#fff6c8'; c.beginPath(); rrp(c, -22, -140, 44, 24, 6); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,246,200,.18)'; c.beginPath(); c.moveTo(-22, -116); c.lineTo(22, -116); c.lineTo(70, 0); c.lineTo(-70, 0); c.closePath(); c.fill();
      }
      c.restore();
    };

    const drawObj = (R, o, cam) => {
      if (o.gone) return;
      const sx = o.wx - cam.x; if (sx < -120 || sx > W + 120) return;
      const s = segAt(o.x0), L = Lat(s, o.wx) - cam.y;
      switch (o.t) {
        case 'hurdle': { const y = Tat(o.wx) - cam.y; if (o.hit) { c.save(); c.translate(sx, y); c.rotate(.5); c.translate(-sx, -y); drawHurdle(sx, y); c.restore(); } else drawHurdle(sx, y); break; }
        case 'mud': { const y = Tat(o.wx) - cam.y; c.fillStyle = '#7a4f2a'; c.beginPath(); c.ellipse(sx, y + 4, 82, 12, 0, 0, TAU); c.fill(); c.strokeStyle = '#2a2438'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#9a6a3a'; c.beginPath(); c.ellipse(sx - 14, y + 1, 40, 5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(sx - 34 + i * 34, y + 2 + Math.sin(S.t * 3 + i) * 2, 3, 0, TAU); c.fill(); } break; }
        case 'boulder': drawBoulder(sx, Tat(o.wx) - cam.y - 26, 26, o.rot); break;
        case 'ring': if (!o.done) drawRing(sx, L + o.d, 15, 30, S.t); break;
        case 'jelly': drawJelly(sx, L + o.d + Math.sin(S.t * 2 + o.ph) * 40, S.t, o.ph); break;
        case 'rock': { const y = Tat(o.wx) - cam.y; c.save(); c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.fillStyle = '#8a8a96'; c.beginPath(); c.moveTo(sx - 36, y + 2); c.lineTo(sx - 18, y - 58); c.lineTo(sx - 4, y - 30); c.lineTo(sx + 12, y - 72); c.lineTo(sx + 38, y + 2); c.closePath(); c.fill(); c.stroke(); c.restore(); break; }
        case 'log': { c.save(); c.translate(sx, L + Math.sin(S.t * 2 + sx * .02) * 3); c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.fillStyle = '#9a6a3a'; c.beginPath(); rrp(c, -56, -6, 112, 34, 16); c.fill(); c.stroke(); c.fillStyle = '#b8864e'; c.beginPath(); c.ellipse(-52, 11, 8, 15, 0, 0, TAU); c.fill(); c.stroke(); c.strokeStyle = '#6a4220'; c.lineWidth = 2; c.beginPath(); c.moveTo(-30, 6); c.lineTo(10, 10); c.moveTo(0, 18); c.lineTo(36, 16); c.stroke(); c.restore(); break; }
        case 'fring': if (!o.done) drawRing(sx, L + o.fy - 470, 14, 40, S.t); break;
        case 'cloud': drawStorm(sx, L + o.fy - 470, S.t); break;
        case 'bird': drawBird(sx, L + o.fy - 470, S.t + o.ph); break;
      }
    };

    const drawRacerAt = (R, r, cam) => {
      const s = segAt(r.x), mode = s.k, sx = r.x - cam.x;
      if (sx < -140 || sx > W + 140) return;
      const stun = r.stun > 0, isP = r === R.P, fin = r.fin != null;
      let y, pose = fin ? 'happy' : mode, rot = 0, sc = 1.5;
      if (mode === 'swim') { y = Lat(s, r.x) + r.dep - cam.y + 24; if (isP) rot = clamp((lastCtl.dn ? .25 : lastCtl.up ? -.25 : 0), -.3, .3); }
      else if (mode === 'fly') { y = Lat(s, r.x) + r.fy - 470 - cam.y + 26; rot = 0; }
      else { y = Tat(r.x) - r.jy - cam.y + (r.lane - 2) * 11; sc = 1.7; if (mode === 'climb') rot = slopeAt(r.x) * .9; if (stun) rot -= .2; if (r.jy > 12 && !fin) pose = 'happy'; }
      if (stun && !fin) pose = 'sad';
      const o = { look: r.look, t: S.t * (.3 + r.v / 190) + r.ph, pose, rot };
      if (mode === 'fly') o.lean = isP ? clamp(r.vy / 700, -.4, .45) - .1 : Math.sin(S.t * 3 + r.ph) * .15;
      if (mode === 'swim' || mode === 'fly') o.t = S.t * (.4 + r.v / 140) + r.ph;
      if (mode === 'run' || mode === 'climb') c.fillStyle = 'rgba(0,0,0,.18)', c.beginPath(), c.ellipse(sx, y + 3, 36 * (1 - r.jy / 200), 8, 0, 0, TAU), c.fill();
      c.save(); if (!isP && !fin) c.globalAlpha = 1;
      duckDraw(c, sx, y, sc * (isP ? 1.06 : 1), o);
      c.restore();
      if (isP) { S.text('YOU', sx, y - 118 * (sc / 1.7) - 16 + (mode === 'swim' || mode === 'fly' ? 16 : 0), 15, '#fff', 'center', '#2a2438'); c.fillStyle = '#ffd23f'; c.strokeStyle = '#2a2438'; c.lineWidth = 2.5; const ty = y - 118 * (sc / 1.7) + 4 + (mode === 'swim' || mode === 'fly' ? 16 : 0); c.beginPath(); c.moveTo(sx - 8, ty - 6); c.lineTo(sx + 8, ty - 6); c.lineTo(sx, ty + 4); c.closePath(); c.fill(); c.stroke(); }
    };

    const drawRaceWorld = (R, showDucks = true) => {
      const cam = R.cam, pal = R.pal, P = R.P;
      c.save(); if (S.shake > 0) c.translate(rnd(-S.shake, S.shake) * .6, rnd(-S.shake, S.shake) * .6);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal.sky[0]); g.addColorStop(.75, pal.sky[1]); g.addColorStop(1, pal.sky[1]); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
      if (R.cup.pal === 'stadium') { const sr = mulberry(3); c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { c.globalAlpha = .4 + sr() * .5; c.fillRect(sr() * W, sr() * 260, 2, 2); } c.globalAlpha = 1; }
      else { c.fillStyle = 'rgba(255,255,220,.35)'; c.beginPath(); c.arc(810, 100, 60, 0, TAU); c.fill(); c.fillStyle = '#fff6a8'; c.beginPath(); c.arc(810, 100, 42, 0, TAU); c.fill(); }
      const vy = clamp(-cam.y * .12, -60, 100);
      for (let i = 0; i < 5; i++) dkSkyCloud(c, ((-cam.x * (.04 + i * .015) + i * 290) % 1300 + 1300) % 1300 - 180, 60 + i * 55 + vy * .3, .8 + (i % 3) * .25, 'rgba(255,255,255,.85)');
      for (let layer = 0; layer < 2; layer++) {
        const par = layer ? .32 : .14, base = (layer ? 400 : 360) + vy, amp = layer ? 46 : 70;
        c.fillStyle = pal.hill[layer]; c.beginPath(); c.moveTo(-10, H + 10);
        for (let x = -10; x <= W + 10; x += 20) { const wx = x + cam.x * par; c.lineTo(x, base - amp * (.55 + .45 * Math.sin(wx * .0035 + layer * 2) * Math.cos(wx * .0011 + layer)) - 20 * Math.sin(wx * .011)); }
        c.lineTo(W + 10, H + 10); c.closePath(); c.fill();
        if (R.cup.pal === 'stadium' && layer === 1) { for (let i = 0; i < 90; i++) { const wx = i * 17 - (cam.x * par) % 1530; const x = ((wx % 1530) + 1530) % 1530 - 100; c.fillStyle = ['#ff6b8b', '#ffd23f', '#6bd6ff', '#9be37e', '#fff'][i % 5]; c.beginPath(); c.arc(x, base - 4 - (i % 3) * 14 + Math.sin(S.t * 5 + i) * 1.5, 5, 0, TAU); c.fill(); } }
      }
      for (const s of R.segs) if (s.k === 'fly') { const a = s.xs - cam.x, b = s.xe - cam.x; if (b < -50 || a > W + 50) continue; for (let i = 0; i < 6; i++) dkSkyCloud(c, a + 160 + ((i * 260 + S.t * 14) % Math.max(300, b - a - 200)), Lat(s, s.xs) - cam.y + 520 + (i % 2) * 24, 1.2, 'rgba(255,255,255,.95)'); }
      const step = 16, n = Math.ceil((W + 48) / step) + 1, x0 = cam.x - 24, pts = [];
      for (let i = 0; i <= n; i++) { const x = x0 + i * step; pts.push([x - cam.x, Tat(x) - cam.y, segAt(x).k]); }
      const waterSegs = R.segs.filter(s => s.k === 'swim' && s.xe > cam.x - 40 && s.xs < cam.x + W + 40);
      for (const s of waterSegs) {
        const a = Math.max(s.xs, cam.x - 30), b = Math.min(s.xe, cam.x + W + 30), top = Lat(s, s.xs) - cam.y;
        const wg = c.createLinearGradient(0, top, 0, top + 400); wg.addColorStop(0, '#6fd3ff'); wg.addColorStop(.5, '#2f9fe0'); wg.addColorStop(1, '#14529f');
        c.fillStyle = wg; c.beginPath(); c.moveTo(a - cam.x, top); for (let x = a; x <= b; x += 16) c.lineTo(x - cam.x, top); c.lineTo(b - cam.x, top + 420); c.lineTo(a - cam.x, top + 420); c.closePath(); c.fill();
      }
      let i = 0;
      while (i < n) {
        const k = pts[i][2]; let j = i; while (j + 1 <= n && pts[j + 1][2] === k) j++;
        const e = Math.min(j + 1, n);
        c.fillStyle = k === 'climb' ? '#b4885a' : k === 'swim' ? '#d8b878' : pal.g;
        c.beginPath(); c.moveTo(pts[i][0], H + 30); for (let t = i; t <= e; t++) c.lineTo(pts[t][0], pts[t][1]); c.lineTo(pts[e][0], H + 30); c.closePath(); c.fill();
        if (k !== 'swim' && k !== 'climb') { c.strokeStyle = pal.gt; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath(); for (let t = i; t <= e; t++) c.lineTo(pts[t][0], pts[t][1] + 6); c.stroke(); }
        if (k === 'climb') { c.strokeStyle = 'rgba(60,34,14,.22)'; c.lineWidth = 3; for (let t = i; t <= e; t += 3) { c.beginPath(); c.moveTo(pts[t][0], pts[t][1] + 22); c.lineTo(pts[t][0] + 22, pts[t][1] + 52); c.lineTo(pts[t][0] + 6, pts[t][1] + 86); c.stroke(); } c.strokeStyle = '#e63946'; c.lineWidth = 3; for (let t = i; t <= e; t += 8) { c.beginPath(); c.moveTo(pts[t][0], pts[t][1]); c.lineTo(pts[t][0], pts[t][1] - 18); c.stroke(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(pts[t][0], pts[t][1] - 20, 3.5, 0, TAU); c.fill(); } }
        i = j + 1;
      }
      c.save(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; c.setLineDash([26, 22]); c.lineDashOffset = 0;
      for (const off of [48, 96, 144]) { c.beginPath(); for (let t = 0; t <= n; t++) { if (pts[t][2] === 'run' || pts[t][2] === 'fly') c.lineTo(pts[t][0], pts[t][1] + off); else c.moveTo(pts[t][0], pts[t][1] + off); } c.stroke(); }
      c.restore();
      c.strokeStyle = '#2a2438'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath(); for (let t = 0; t <= n; t++) c.lineTo(pts[t][0], pts[t][1]); c.stroke();
      const cell = 170, dk = pal.deco;
      for (let ci = Math.floor((cam.x - 100) / cell); ci <= Math.floor((cam.x + W + 100) / cell); ci++) {
        if (hh(ci + 999) < .3) continue;
        const wx = ci * cell + hh(ci) * cell * .8, s = segAt(wx);
        if (s.k === 'swim' || s.k === 'fly' || s.lead && wx < 100) continue;
        const kind = s.k === 'climb' && dk !== 'spire' ? 'spire' : dk;
        if (dk === 'light' && hh(ci + 5) < .6) continue;
        drawProp(kind, wx - cam.x, Tat(wx) - cam.y + 2, hh(ci + 17));
      }
      R.segs.forEach((s, si) => {
        if (s.lead || s.tail) return;
        const pk = R.segs[si - 1].k, sxw = pk === 'swim' || pk === 'fly' ? s.xs + 50 : s.xs - 70, x = sxw - cam.x; if (x < -60 || x > W + 60) return;
        const y = Tat(sxw) - cam.y, st2 = DK.STATS.find(q => q.id === s.k);
        c.strokeStyle = '#2a2438'; c.lineWidth = 3; c.fillStyle = '#e8c78a'; c.beginPath(); rrp(c, x - 3, y - 96, 6, 98, 2); c.fill(); c.stroke();
        S.panel(x - 46, y - 128, 92, 38, { fill: st2.col, r: 10, lw: 3, sh: 2 }); S.text(TERRN[s.k], x + 8, y - 109, 17, '#fff', 'center', st2.dk); stIcon(s.k, x - 28, y - 109, 11);
      });
      const gate = (wx, label, fin) => {
        const x = wx - cam.x; if (x < -140 || x > W + 140) return;
        const y = Tat(wx) - cam.y;
        c.lineWidth = 3; c.strokeStyle = '#2a2438';
        for (const dx of [-80, 80]) { c.fillStyle = '#e8e8f0'; c.beginPath(); rrp(c, x + dx - 6, y - 190, 12, 192, 3); c.fill(); c.stroke(); }
        c.save(); c.beginPath(); rrp(c, x - 86, y - 200, 172, 44, 8); c.clip(); c.fillStyle = '#fff'; c.fillRect(x - 90, y - 204, 180, 52);
        if (fin) { c.fillStyle = '#2a2438'; for (let a = 0; a < 18; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) c.fillRect(x - 90 + a * 10, y - 204 + b * 13, 10, 13); }
        else { c.fillStyle = '#3fa9f5'; c.fillRect(x - 90, y - 204, 180, 52); }
        c.restore(); c.strokeStyle = '#2a2438'; c.lineWidth = 3; c.beginPath(); rrp(c, x - 86, y - 200, 172, 44, 8); c.stroke();
        S.panel(x - 54, y - 194, 108, 32, { fill: fin ? '#ffb703' : '#fff', r: 8, lw: 3, sh: 0 }); S.text(label, x, y - 177, 20, fin ? '#fff' : '#3fa9f5', 'center', fin ? '#6a3a00' : null);
        c.fillStyle = fin ? 'rgba(42,36,56,.7)' : 'rgba(255,255,255,.9)'; for (let t = 0; t < 6; t++) c.fillRect(x - 2, y - 2 + t * 5, 4, 3);
      };
      gate(70, 'START', false); gate(R.fin, 'FINISH', true);
      for (const o of R.objs) if (o.t === 'ring' || o.t === 'jelly' || o.t === 'rock' || o.t === 'log' || o.t === 'hurdle' || o.t === 'mud' || o.t === 'boulder') drawObj(R, o, cam);
      if (showDucks) {
        const order = R.racers.slice().sort((a, b) => a.lane - b.lane);
        for (const r of order) drawRacerAt(R, r, cam);
      }
      for (const o of R.objs) if (o.t === 'fring' || o.t === 'cloud' || o.t === 'bird') drawObj(R, o, cam);
      for (const s of waterSegs) {
        const a = Math.max(s.xs, cam.x - 30), b = Math.min(s.xe, cam.x + W + 30), top = Lat(s, s.xs) - cam.y;
        c.save(); c.globalAlpha = .26; c.fillStyle = '#2f9fe0'; c.beginPath(); c.moveTo(a - cam.x, top);
        for (let x = a; x <= b; x += 16) c.lineTo(x - cam.x, top); for (let x = b; x >= a; x -= 16) c.lineTo(x - cam.x, Tat(x) - cam.y); c.closePath(); c.fill(); c.restore();
        c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); for (let x = a; x <= b; x += 8) c.lineTo(x - cam.x, top + Math.sin(x * .04 + S.t * 3) * 3); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 3; c.beginPath(); for (let x = a; x <= b; x += 8) c.lineTo(x - cam.x, top + 12 + Math.sin(x * .05 + S.t * 2.4 + 1) * 3); c.stroke();
        if (P.mode === 'swim' && P.x > s.xs && P.x < s.xe && P.v > 80) { c.fillStyle = 'rgba(255,255,255,.5)'; const py = top + P.dep + 24; for (let q = 0; q < 4; q++) { const bx = 270 - ((S.t * 90 + q * 40) % 160), by = py + Math.sin(S.t * 6 + q) * 10; c.beginPath(); c.arc(bx, by, 3 + (q % 2) * 2, 0, TAU); c.fill(); } }
      }
      if (P.boost > 0) { c.save(); c.globalAlpha = .5; c.strokeStyle = '#fff'; c.lineWidth = 3; for (let q = 0; q < 8; q++) { const y = 180 + ((q * 97 + S.t * 400) % 320), x = 120 + ((q * 131 + S.t * 900) % 700); c.beginPath(); c.moveTo(x, y); c.lineTo(x - 70, y); c.stroke(); } c.restore(); }
      c.restore();
    };

    const drawRaceHud = R => {
      const P = R.P, s = segAt(P.x), mode = s.k, st2 = standings(R), place = st2.indexOf(P) + 1;
      S.panel(12, 8, 150, 60, { fill: 'rgba(255,248,231,.95)', r: 14, lw: 3, sh: 2 });
      S.text(ordn(place), 87, 34, 40, place === 1 ? '#e0a000' : '#2a2438', 'center', place === 1 ? '#6a3a00' : null); S.text(i18('of {n}', { n: R.racers.length }), 87, 58, 12, '#6a5a7a', 'center', null, 800);
      const bx = 190, bw = 580, by = 16; S.panel(bx - 12, 6, bw + 24, 40, { fill: 'rgba(255,248,231,.95)', r: 14, lw: 3, sh: 2 });
      const total = R.fin; let cx = 0;
      for (const sg of R.segs) { const a = bx + Math.min(sg.xs, total) / total * bw, b = bx + Math.min(sg.xe, total) / total * bw; if (b <= a) continue; const col = sg.lead || sg.tail ? '#c9bfe0' : DK.STATS.find(q => q.id === sg.k).col; c.fillStyle = col; c.fillRect(a, by + 8, b - a, 8); cx = b; }
      c.strokeStyle = '#2a2438'; c.lineWidth = 2; rrp(c, bx, by + 7, bw, 10, 5); c.stroke();
      for (const r of R.riv) { const x = bx + clamp(r.x / total, 0, 1) * bw; c.fillStyle = DK.CB[r.look.col].c; c.beginPath(); c.arc(x, by + 12, 7, 0, TAU); c.fill(); c.strokeStyle = '#2a2438'; c.lineWidth = 2; c.stroke(); }
      { const x = bx + clamp(P.x / total, 0, 1) * bw; c.fillStyle = DK.CB[sv.look.col].c; c.beginPath(); c.arc(x, by + 12, 10, 0, TAU); c.fill(); c.strokeStyle = '#e63946'; c.lineWidth = 3.5; c.stroke(); }
      S.text(i18('{n} m to go', { n: Math.max(0, Math.round((total - P.x) / 10)) }), bx + bw / 2, 40, 11, '#6a5a7a', 'center', null, 900);
      S.panel(W - 160, 8, 148, 44, { fill: 'rgba(255,248,231,.95)', r: 14, lw: 3, sh: 2 }); S.text(fmtTime(P.fin != null ? P.fin : R.t), W - 86, 31, 24, '#2a2438');
      const eff = effOf(P.m, mode === 'fly');
      S.panel(300, 512, 270, 54, { fill: 'rgba(255,248,231,.9)', r: 14, lw: 3, sh: 2 }); S.text(mode === 'fly' ? 'FLAP RHYTHM' : 'POWER', 435, 526, 12, '#6a5a7a', 'center', null, 900); bar(314, 538, 242, 16, eff, eff > .85 ? '#3ecf6c' : eff > .45 ? '#ffb703' : '#ff7b54');
      S.panel(12, 72, 124, 30, { fill: DK.STATS.find(q => q.id === mode).col, r: 10, lw: 3, sh: 2 }); S.text(TERRN[mode], 80, 88, 16, '#fff', 'center', '#2a2438');
      drawCtl(mode, lastCtl);
    };

    const tf = t => t == null ? 'DNF' : Math.floor(t / 60) + ':' + (t % 60).toFixed(1).padStart(4, '0');
    const stripDraw = (x, y, w, h, segs, lead = true) => {
      const tot = segs.reduce((a, s) => a + s[1], 0); let cx = x;
      c.save(); c.beginPath(); rrp(c, x, y, w, h, h / 2); c.clip();
      for (const [k, len] of segs) { const sw = len / tot * w; c.fillStyle = DK.STATS.find(q => q.id === k).col; c.fillRect(cx, y, sw + 1, h); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(cx, y, sw + 1, h * .35); c.fillStyle = 'rgba(42,36,56,.5)'; c.fillRect(cx + sw - 1, y, 2, h); cx += sw; }
      c.restore(); c.lineWidth = 2.5; c.strokeStyle = '#2a2438'; rrp(c, x, y, w, h, h / 2); c.stroke();
    };
    const lock = (x, y, r) => { c.save(); c.translate(x, y); c.scale(r / 14, r / 14); c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(0, -4, 8, Math.PI, 0); c.stroke(); c.beginPath(); rrp(c, -11, -4, 22, 17, 4); c.fill(); c.stroke(); c.fillStyle = '#2a2438'; c.beginPath(); c.arc(0, 4, 2.6, 0, TAU); c.fill(); c.restore(); };
    const cupTotals = i => { const t = [0, 0, 0, 0, 0]; for (const r of sv.runs[i]) for (let k = 0; k < 5; k++) t[k] += r[1][k]; return t; };
    const cupOrder = i => { const t = cupTotals(i), rs = sv.runs[i], last = rs.length ? rs[rs.length - 1][1] : [0, 0, 0, 0, 0]; return [0, 1, 2, 3, 4].sort((a, b) => t[b] - t[a] || last[b] - last[a] || a - b); };
    const racerInfo = (cup, idx) => idx === 0 ? { n: sv.name, look: sv.look } : { n: cup.rivals[idx - 1].n, look: Object.assign({ col: 'yellow', hat: null, face: null, neck: null }, cup.rivals[idx - 1].look) };
    const rivLv = (cup, k) => Math.round(cup.rivals.reduce((a, r) => a + r.lv[k], 0) / cup.rivals.length);
    const medal = (x, y, r, tier) => { const col = tier === 1 ? '#ffc928' : tier === 2 ? '#d5dde6' : tier === 3 ? '#d98c4a' : '#cbc5da'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.stroke(); c.beginPath(); c.arc(x, y, r * .72, 0, TAU); c.strokeStyle = 'rgba(42,36,56,.35)'; c.lineWidth = 2; c.stroke(); };

    const drawRaceIntro = () => {
      const R = rc, cup = R.cup, x = 100, y = 36, w = 760, h = 528;
      c.fillStyle = 'rgba(20,14,40,.5)'; c.fillRect(0, 0, W, H);
      S.panel(x, y, w, h, { fill: '#fff8e7', r: 24, lw: 4, sh: 8 });
      S.panel(x + 140, y - 20, w - 280, 48, { fill: cup.col, r: 14, lw: 3, sh: 3 }); S.text(cup.n, x + w / 2, y + 4, 24, '#fff', 'center', '#2a2438');
      S.text(i18('Race {a} of {b}:  {c}', { a: R.ri + 1, b: cup.races.length, c: i18(R.def.n) }), x + w / 2, y + 52, 22, '#2a2438');
      const total = R.def.segs.reduce((a, s) => a + s[1], 0);
      stripDraw(x + 50, y + 76, w - 100, 24, R.def.segs);
      S.text(`${Math.round(total / 10)} m`, x + w - 50, y + 118, 15, '#6a5a7a', 'right', null, 800);
      const used = []; for (const [k] of R.def.segs) if (!used.includes(k)) used.push(k);
      used.forEach((k, i) => { stIcon(k, x + 62 + i * 96, y + 118, 10); S.text(TERRN[k], x + 78 + i * 96, y + 118, 13, '#6a5a7a', 'left', null, 900); });
      S.text('YOU vs THE RIVALS', x + w / 2, y + 156, 14, '#8a7a9a', 'center', null, 900);
      used.forEach((k, i) => {
        const bx = x + 50 + i * ((w - 100) / used.length), bw = (w - 100) / used.length - 14, mine = lvE(k), rv = rivLv(cup, k), st2 = DK.STATS.find(q => q.id === k);
        S.panel(bx, y + 172, bw, 78, { fill: '#fff', r: 14, lw: 3, sh: 2 }); stIcon(k, bx + 24, y + 196, 13);
        S.text(st2.n, bx + 44, y + 196, 15, '#2a2438', 'left');
        S.text(i18('You  Lv {n}', { n: mine }), bx + 14, y + 222, 15, mine >= rv ? '#2e9c53' : '#c0392b', 'left'); S.text(i18('Rivals ~{n}', { n: rv }), bx + 14, y + 240, 13, '#6a5a7a', 'left', null, 800);
      });
      S.text('Starting grid', x + w / 2, y + 276, 14, '#8a7a9a', 'center', null, 900);
      R.racers.slice().sort((a, b) => a.id - b.id).forEach((r, i) => {
        const bx = x + 40 + i * 140;
        S.panel(bx, y + 292, 128, 108, { fill: r.id === 0 ? '#e5ffe9' : '#fff', line: r.id === 0 ? '#2e9c53' : '#2a2438', r: 14, lw: 3, sh: 2 });
        c.save(); c.beginPath(); rrp(c, bx + 4, y + 296, 120, 72, 10); c.clip(); duckDraw(c, bx + 64, y + 372, .95, { look: r.look, t: S.t + r.id, pose: 'idle' }); c.restore();
        S.text(r.n, bx + 64, y + 386, S.fit(r.n, 116, 14), '#2a2438');
      });
      const can = sv.energy >= RCOST;
      S.text(i18('Costs {a} energy   (you have {b})', { a: RCOST, b: Math.round(sv.energy) }), x + w / 2, y + 424, 14, can ? '#6a5a7a' : '#c0392b', 'center', null, 800);
      S.text('Mash LEFT and RIGHT to run, swim, climb. SPACE jumps and flaps. UP and DOWN steer in water.', x + w / 2, y + 446, 13, '#6a5a7a', 'center', null, 800);
      if (S.btn(x + w / 2 - 120, y + 460, 240, 54, can ? 'Start race!' : 'Too tired', { color: can ? '#3ecf6c' : '#b9b2c9', size: 24, enabled: can }) || (can && S.key('Enter'))) beginRace();
      if (S.btn(x + 16, y + h - 58, 100, 42, 'Back', { color: '#e8584a', size: 17, r: 12 })) { scene = 'cup'; sfx.click(); }
    };

    const drawRaceResult = () => {
      const R = rc, res = R.res, cup = R.cup, x = 90, y = 30, w = 780, h = 540;
      c.fillStyle = 'rgba(20,14,40,.62)'; c.fillRect(0, 0, W, H);
      S.panel(x, y, w, h, { fill: '#fff8e7', r: 24, lw: 4, sh: 8 });
      S.panel(x + 190, y - 20, w - 380, 48, { fill: res.place === 1 ? '#ffb703' : res.place <= 3 ? '#3fa9f5' : '#8a7fa8', r: 14, lw: 3, sh: 3 });
      S.text(res.place === 1 ? 'You won!' : res.place <= 3 ? 'On the podium!' : 'Race over', x + w / 2, y + 4, 26, '#fff', 'center', '#2a2438');
      const k = eo(clamp(res.t * 2, 0, 1));
      c.save(); c.translate(x + 120, y + 130); c.scale(k, k); medal(0, 0, 62, res.place <= 3 ? res.place : 0); S.text(ordn(res.place), 0, 2, 46, '#fff', 'center', '#2a2438'); c.restore();
      S.text(res.time != null ? tf(res.time) : 'DNF', x + 120, y + 218, 28, '#2a2438');
      S.text(i18('+{n} cup points', { n: PTS[res.place - 1] }), x + 120, y + 250, 17, '#2e9c53');
      res.arr.forEach((r, i) => {
        const ry = y + 66 + i * 52, me = r.id === 0, info = racerInfo(cup, r.id);
        S.panel(x + 250, ry, w - 280, 46, { fill: me ? '#e5ffe9' : '#fff', line: me ? '#2e9c53' : '#2a2438', r: 12, lw: 3, sh: 2 });
        S.text(String(i + 1), x + 272, ry + 24, 22, '#2a2438');
        c.save(); c.beginPath(); rrp(c, x + 296, ry + 3, 56, 40, 8); c.clip(); duckDraw(c, x + 324, ry + 52, .62, { look: info.look, t: S.t, pose: 'idle' }); c.restore();
        S.text(info.n, x + 366, ry + 24, S.fit(info.n, 150, 18), '#2a2438', 'left');
        S.text(r.dnf ? 'Gave up' : r.fin != null ? tf(r.fin) : i18('{n} m behind', { n: Math.max(1, Math.round((R.fin - r.x) / 10)) }), x + w - 150, ry + 24, 17, '#6a5a7a', 'right', null, 800);
        S.text('+' + res.pts[r.id], x + w - 60, ry + 24, 20, me ? '#2e9c53' : '#6a5a7a', 'right');
      });
      const ry = y + 340;
      S.panel(x + 30, ry, w - 60, 140, { fill: '#fff', r: 16, lw: 3, sh: 3 });
      S.text('REWARDS', x + w / 2, ry + 16, 13, '#8a7a9a', 'center', null, 900);
      icoCoin(c, x + 70, ry + 52, 14); S.text('+$' + Math.round(res.money * eo(clamp(res.t * 1.5, 0, 1))), x + 94, ry + 53, 22, '#b86b00', 'left');
      seed(x + 70, ry + 96, 12); S.text(res.seeds === 1 ? '+1 seed' : i18('+{n} seeds', { n: res.seeds }), x + 94, ry + 97, 20, '#6a4a1a', 'left');
      const ks = DK.STATS.filter(q => res.xp[q.id] > 0);
      ks.forEach((q, i) => {
        const cx = x + 280 + (i % 2) * 240, cy = ry + 44 + Math.floor(i / 2) * 50;
        stIcon(q.id, cx, cy, 13); S.text('+' + Math.round(res.xp[q.id] * eo(clamp(res.t * 1.4, 0, 1))) + ' XP', cx + 22, cy + 1, 18, q.dk, 'left');
        if (res.ups[q.id] > 0) S.text(i18('LEVEL UP! Lv {n}', { n: sv.st[q.id].lv }), cx + 22, cy + 22, 13, '#c0392b', 'left');
      });
      if (S.btn(x + w / 2 - 110, y + h - 52, 220, 44, 'Continue', { color: '#3ecf6c', size: 22 }) || S.key('Enter')) { scene = 'cup'; sfx.click(); }
    };

    const drawRaceScene = () => {
      S.lock = false; const R = rc;
      drawRaceWorld(R);
      if (R.phase === 'intro') { drawRaceIntro(); return; }
      if (R.phase === 'result') { drawRaceResult(); return; }
      drawRaceHud(R);
      if (R.phase === 'count') {
        const n = Math.ceil(R.cnt - .4), f = (R.cnt - .4) % 1; c.save(); c.translate(W / 2, 250); const sc = 1 + (1 - f) * .5; c.scale(sc, sc); c.globalAlpha = .4 + f * .6; S.text(String(clamp(n, 1, 3)), 0, 0, 130, '#fff', 'center', '#2a2438'); c.restore();
        S.text('Get ready to mash!', W / 2, 340, 22, '#fff', 'center', '#2a2438');
      } else if (R.phase === 'race') {
        if (R.t < .8) { c.save(); c.globalAlpha = 1 - R.t / .8; S.text('GO!', W / 2, 250 - R.t * 40, 130, '#ffe14d', 'center', '#2a2438'); c.restore(); }
        if (R.fq > 0) R.fq -= FD;
        if (S.btn(W - 160, 58, 148, 30, R.fq > 0 ? 'Really quit?' : 'Give up', { color: R.fq > 0 ? '#e63946' : '#8a7fa8', size: 13, r: 10 })) { if (R.fq > 0) { R.P.dnf = true; R.P.fin = null; finishRace(R); } else R.fq = 3; }
      } else {
        const st2 = standings(R), pl = st2.indexOf(R.P) + 1;
        S.text('FINISH!', W / 2, 190, 90, '#ffe14d', 'center', '#2a2438'); S.text(i18('{p} place', { p: ordn(pl) }), W / 2, 262, 36, '#fff', 'center', '#2a2438');
      }
    };

    let cupSel = 0, cupFinal = null;
    const NODES = [[130, 450], [300, 350], [470, 460], [640, 340], [800, 450], [790, 190]];
    const drawMap = () => {
      S.lock = false;
      drawSky(S.t, '#8fd8ff', '#e8f8ff');
      c.fillStyle = '#9fdc8e'; c.beginPath(); c.moveTo(0, 300); c.quadraticCurveTo(200, 240, 400, 290); c.quadraticCurveTo(620, 340, 960, 250); c.lineTo(960, 600); c.lineTo(0, 600); c.fill();
      c.fillStyle = '#7bc86c'; c.beginPath(); c.moveTo(0, 380); c.quadraticCurveTo(300, 330, 560, 390); c.quadraticCurveTo(780, 440, 960, 360); c.lineTo(960, 600); c.lineTo(0, 600); c.fill();
      c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#2a2438';
      c.fillStyle = '#b79bd8'; c.beginPath(); c.moveTo(640, 230); c.lineTo(740, 80); c.lineTo(790, 150); c.lineTo(840, 100); c.lineTo(960, 250); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(722, 108); c.lineTo(740, 80); c.lineTo(758, 112); c.lineTo(742, 104); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#3fb4e8'; c.beginPath(); c.ellipse(120, 340, 90, 24, 0, 0, TAU); c.fill(); c.stroke();
      drawHud();
      S.panel(W / 2 - 170, 58, 340, 46, { fill: '#3fa9f5', r: 16, lw: 4, sh: 4 }); S.text('Tournament map', W / 2, 82, 24, '#fff', 'center', '#14507a');
      c.lineCap = 'round'; c.strokeStyle = '#2a2438'; c.lineWidth = 22; c.beginPath(); NODES.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else { const [px, py] = NODES[i - 1]; c.quadraticCurveTo((px + x) / 2, Math.min(py, y) - 50 + (i % 2) * 90, x, y); } }); c.stroke();
      c.strokeStyle = '#f2d9a0'; c.lineWidth = 16; c.beginPath(); NODES.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else { const [px, py] = NODES[i - 1]; c.quadraticCurveTo((px + x) / 2, Math.min(py, y) - 50 + (i % 2) * 90, x, y); } }); c.stroke();
      c.setLineDash([10, 12]); c.strokeStyle = 'rgba(160,110,50,.6)'; c.lineWidth = 3; c.beginPath(); NODES.forEach(([x, y], i) => { if (i === 0) c.moveTo(x, y); else { const [px, py] = NODES[i - 1]; c.quadraticCurveTo((px + x) / 2, Math.min(py, y) - 50 + (i % 2) * 90, x, y); } }); c.stroke(); c.setLineDash([]);
      let hov = -1;
      CUPS.forEach((cp, i) => {
        const [x, y] = NODES[i], open = cupOpen(i), r = i === 5 ? 52 : 44, h2 = S.hover(x - r, y - r, r * 2, r * 2);
        if (h2) { hov = i; S.cursor = 'pointer'; }
        const sc = h2 ? 1.1 : 1 + Math.sin(S.t * 3 + i) * .015;
        c.save(); c.translate(x, y); c.scale(sc, sc);
        c.beginPath(); c.arc(0, 4, r, 0, TAU); c.fillStyle = 'rgba(0,0,0,.2)'; c.fill();
        c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = open ? cp.col : '#b9b2c9'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#2a2438'; c.stroke();
        c.beginPath(); c.arc(0, 0, r - 8, 0, TAU); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
        if (open) trophyIcon(0, -2, r * .62, sv.trophy[i]); else lock(0, 2, r * .5);
        c.restore();
        const lw = 128; S.panel(x - lw / 2, y + r + 6, lw, 26, { fill: '#fff8e7', r: 10, lw: 3, sh: 2 }); S.text(cp.n, x, y + r + 20, S.fit(cp.n, lw - 10, 14), '#2a2438');
        if (open) cp.terr.forEach((k, j) => stIcon(k, x - (cp.terr.length - 1) * 11 + j * 22, y - r - 12, 9));
        if (sv.runs[i].length && open) S.text(`${sv.runs[i].length}/${cp.races.length}`, x + r - 6, y - r + 10, 13, '#fff', 'center', '#2a2438');
        if (h2 && S.released && S.inside(x - r, y - r, r * 2, r * 2, S.downX, S.downY) && !S.lock) { if (open) { cupSel = i; scene = 'cup'; sfx.click(); } else { toast(i18('Finish top 3 in {c} to unlock this.', { c: i18(CUPS[i - 1].n) })); sfx.thud(); } }
      });
      if (hov >= 0) { const cp = CUPS[hov]; S.panel(W / 2 - 250, 114, 500, 64, { fill: 'rgba(255,248,231,.97)', r: 14, lw: 3, sh: 3 }); S.wrap(cp.blurb, W / 2, 128, 464, 19, 15, '#2a2438', 'center', 700); }
      if (S.btn(12, H - 56, 120, 44, 'Back', { color: '#e8584a', size: 18 })) { scene = 'hub'; sfx.click(); }
    };

    const cupDone = i => sv.runs[i].length >= CUPS[i].races.length;
    const drawCup = () => {
      S.lock = !!cupFinal;
      const i = cupSel, cp = CUPS[i], pal = PAL[cp.pal], rs = sv.runs[i], done = cupDone(i);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, pal.sky[0]); g.addColorStop(1, pal.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = pal.g; c.fillRect(0, 500, W, 100); c.fillStyle = pal.gt; c.fillRect(0, 500, W, 10);
      drawHud();
      S.panel(30, 60, 900, 66, { fill: cp.col, r: 18, lw: 4, sh: 5 }); S.text(cp.n, 52, 92, 34, '#fff', 'left', '#2a2438');
      cp.terr.forEach((k, j) => stIcon(k, 480 + j * 38, 92, 14));
      trophyIcon(880, 92, 26, sv.trophy[i]);
      S.text(sv.trophy[i] ? ['', 'Gold trophy', 'Silver trophy', 'Bronze trophy'][sv.trophy[i]] : 'No trophy yet', 800, 94, 15, '#fff', 'right', '#2a2438');
      S.panel(30, 140, 520, 356, { fill: 'rgba(255,248,231,.96)', r: 18, lw: 4, sh: 5 });
      S.text('RACES', 290, 160, 14, '#8a7a9a', 'center', null, 900);
      cp.races.forEach((rc2, r) => {
        const y = 176 + r * 104, isDone = r < rs.length, isNext = r === rs.length && !done;
        S.panel(46, y, 488, 96, { fill: isNext ? '#fffdf0' : isDone ? '#eefaf0' : '#f1eef7', line: isNext ? '#ffb703' : '#2a2438', r: 14, lw: isNext ? 4 : 3, sh: 3 });
        c.beginPath(); c.arc(80, y + 30, 20, 0, TAU); c.fillStyle = isDone ? '#3ecf6c' : isNext ? '#ffb703' : '#b9b2c9'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#2a2438'; c.stroke(); S.text(isDone ? ordn(rs[r][0]) : String(r + 1), 80, y + 31, isDone ? 14 : 20, '#fff', 'center', '#2a2438');
        S.text(rc2.n, 116, y + 28, 22, '#2a2438', 'left');
        S.text(Math.round(rc2.segs.reduce((a, s) => a + s[1], 0) / 10) + ' m', 518, y + 28, 15, '#6a5a7a', 'right', null, 800);
        stripDraw(66, y + 58, 448, 20, rc2.segs);
        if (isDone) S.text(i18('+{n} pts', { n: rs[r][1][0] }), 518, y + 8, 14, '#2e9c53', 'right');
      });
      S.panel(570, 140, 360, 356, { fill: 'rgba(255,248,231,.96)', r: 18, lw: 4, sh: 5 });
      S.text(rs.length ? 'STANDINGS' : 'THE RIVALS', 750, 160, 14, '#8a7a9a', 'center', null, 900);
      const tot = cupTotals(i), ord = cupOrder(i);
      ord.forEach((idx, row) => {
        const y = 176 + row * 58, info = racerInfo(cp, idx), me = idx === 0;
        S.panel(584, y, 332, 52, { fill: me ? '#e5ffe9' : '#fff', line: me ? '#2e9c53' : '#2a2438', r: 12, lw: 3, sh: 2 });
        if (rs.length) S.text(String(row + 1), 604, y + 27, 20, '#2a2438');
        c.save(); c.beginPath(); rrp(c, 624, y + 4, 56, 44, 8); c.clip(); duckDraw(c, 652, y + 58, .66, { look: info.look, t: S.t + idx, pose: 'idle' }); c.restore();
        S.text(info.n, 692, y + 18, S.fit(info.n, 150, 17), '#2a2438', 'left');
        if (me) S.text('You', 692, y + 37, 12, '#2e9c53', 'left', null, 900);
        else S.text(i18('Lv ~{n}', { n: Math.round((cp.rivals[idx - 1].lv[cp.terr[0]] + cp.rivals[idx - 1].lv[cp.terr[cp.terr.length - 1]]) / 2) }), 692, y + 37, 12, '#6a5a7a', 'left', null, 800);
        if (rs.length) S.text(tot[idx] + ' pts', 900, y + 27, 20, me ? '#2e9c53' : '#2a2438', 'right');
      });
      if (!rs.length) S.text('Top 3 in the standings wins a trophy.', 750, 478, 12, '#6a5a7a', 'center', null, 800);
      const can = sv.energy >= RCOST && !done;
      if (!done && S.btn(560, 510, 300, 66, can ? i18('Race: {r}', { r: i18(cp.races[rs.length].n) }) : 'Too tired', { color: can ? '#3ecf6c' : '#b9b2c9', size: 22, enabled: can, sub: can ? i18('-{n} energy', { n: RCOST }) : 'eat a seed (E)' })) startRace(i, rs.length);
      if (S.btn(30, 520, 120, 52, 'Back', { color: '#e8584a', size: 20 })) { scene = 'map'; sfx.click(); }
      if (S.key('KeyE')) eat();
      if (done && !cupFinal) {
        const o = cupOrder(i), rank = o.indexOf(0) + 1; cupFinal = { rank, k: 0 };
        if (rank <= 3) { sfx.cheer(); S.mkScr = true; S.confetti(W / 2, 260, rank === 1 ? 80 : 40); S.mkScr = false; } else sfx.thud();
      }
      if (cupFinal) drawCupFinal(i);
    };
    const drawCupFinal = i => {
      const cp = CUPS[i], f = cupFinal, rank = f.rank; f.k += FD; S.lock = false;
      c.fillStyle = 'rgba(20,14,40,.68)'; c.fillRect(0, 0, W, H);
      const x = 200, y = 80, w = 560, h = 440; S.panel(x, y, w, h, { fill: '#fff8e7', r: 24, lw: 4, sh: 8 });
      S.panel(x + 100, y - 20, w - 200, 48, { fill: rank <= 3 ? '#ffb703' : '#8a7fa8', r: 14, lw: 3, sh: 3 }); S.text(i18('{c} complete', { c: i18(cp.n) }), x + w / 2, y + 4, 22, '#fff', 'center', '#2a2438');
      const k = eo(clamp(f.k * 2, 0, 1)); c.save(); c.translate(x + w / 2, y + 130); c.scale(k * 2.4, k * 2.4); trophyIcon(0, 0, 30, rank <= 3 ? rank : 0); c.restore();
      S.text(rank <= 3 ? ['', 'CHAMPION OF THE CUP!', 'Silver. So close!', 'Bronze. Well raced!'][rank] : i18('You finished {p}', { p: ordn(rank) }), x + w / 2, y + 230, 26, '#2a2438');
      const better = rank <= 3 && (!sv.trophy[i] || rank < sv.trophy[i]), bonusM = better ? [0, 100, 60, 30][rank] * (i + 1) : 0, bonusS = better && rank === 1 ? 3 : 0;
      if (rank <= 3) {
        S.text(better ? 'New trophy!' : 'You already own a better trophy.', x + w / 2, y + 266, 16, better ? '#2e9c53' : '#6a5a7a', 'center', null, 800);
        if (better) { icoCoin(c, x + w / 2 - 50, y + 304, 13); S.text('+$' + bonusM, x + w / 2 - 30, y + 305, 22, '#b86b00', 'left'); if (bonusS) { seed(x + w / 2 + 70, y + 304, 11); S.text('+' + bonusS, x + w / 2 + 86, y + 305, 20, '#6a4a1a', 'left'); } }
        if (i < CUPS.length - 1 && !sv.trophy[i + 1] && !cupOpen(i + 1)) S.text('The next cup is unlocked!', x + w / 2, y + 342, 17, '#3fa9f5');
      } else S.wrap('You need a top 3 finish in the standings for a trophy. Train your skills and try again.', x + w / 2, y + 272, 440, 22, 17, '#6a5a7a', 'center', 700);
      if (S.btn(x + w / 2 - 120, y + h - 70, 240, 52, rank <= 3 ? 'Collect' : 'OK', { color: '#3ecf6c', size: 24 }) || S.key('Enter')) {
        if (better) { sv.trophy[i] = rank; sv.money += bonusM; sv.seeds += bonusS; }
        sv.runs[i] = []; cupFinal = null; persist(); sfx.coin();
        if (i === CUPS.length - 1 && rank === 1) { sv.champ = true; persist(); scene = 'ending'; st = { t: 0 }; sfx.lvl(); }
        else scene = 'map';
      }
    };
    const drawEnding = () => {
      st.t += FD; S.lock = false;
      drawSky(S.t, '#2a2a5a', '#7a66b0'); c.fillStyle = '#e2674d'; c.fillRect(0, 470, W, 130); c.fillStyle = '#b8402c'; c.fillRect(0, 470, W, 10);
      const sr = mulberry(9); for (let i = 0; i < 60; i++) { c.fillStyle = ['#ff6b8b', '#ffd23f', '#6bd6ff', '#9be37e', '#fff'][i % 5]; c.beginPath(); c.arc(sr() * W, 380 + sr() * 80, 6, 0, TAU); c.fill(); }
      c.lineWidth = 4; c.strokeStyle = '#2a2438'; c.fillStyle = '#ffd23f'; c.beginPath(); rrp(c, 380, 420, 200, 70, 8); c.fill(); c.stroke(); S.text('1', 480, 456, 46, '#fff', 'center', '#6a3a00');
      duckDraw(c, 480, 420 - Math.abs(Math.sin(st.t * 3)) * 18, 3, { look: sv.look, t: S.t, pose: 'happy', talk: true });
      if (Math.random() < .12) { S.mkScr = true; S.confetti(rnd(100, 860), 80, 8); S.mkScr = false; }
      S.panel(W / 2 - 300, 40, 600, 100, { fill: '#ffb703', r: 22, lw: 5, sh: 6 }); S.text('GRAND CHAMPION!', W / 2, 78, 52, '#fff', 'center', '#6a3a00');
      S.text(i18('{n} beat the best ducks in the world.', { n: sv.name }), W / 2, 118, 18, '#6a3a00');
      trophyIcon(250, 330, 60, 1); trophyIcon(710, 330, 60, 1);
      if (S.btn(W / 2 - 130, 520, 260, 54, 'Keep playing', { color: '#3ecf6c', size: 22 })) { scene = 'hub'; sfx.click(); }
    };

    const drawTitle = () => {
      st.t += FD; S.lock = false;
      drawFarm(S.t);
      const bob = Math.sin(S.t * 2.4) * 8;
      S.panel(W / 2 - 290, 40, 580, 130, { fill: '#ffb703', r: 28, lw: 6, sh: 8 });
      S.text('QUACK CUP', W / 2, 98, 84, '#fff', 'center', '#7a3a00');
      S.text('train  .  race  .  become champion', W / 2, 148, 19, '#7a3a00', 'center', null, 900);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(W / 2, 520, 64, 13, 0, 0, TAU); c.fill();
      duckDraw(c, W / 2, 516 - Math.abs(Math.sin(S.t * 2.4)) * 14, 2.7, { look: sv.look, t: S.t, pose: 'idle', talk: Math.sin(S.t * .8) > .9 });
      const fresh = sv.trains === 0 && sv.nraces === 0;
      if (S.btn(W / 2 - 150, 196, 300, 74, fresh ? 'PLAY' : 'CONTINUE', { color: '#3ecf6c', size: 36, sub: fresh ? null : sv.name + '  .  ' + i18('{n} wins', { n: sv.wins }) }) || S.key('Enter') || S.key('Space')) { scene = 'hub'; sfx.click(); quack(); if (fresh) { hubDuck.say = 4.5; hubDuck.msg = tipMsg(); } }
      if (S.btn(W / 2 - 150, 284, 144, 44, '?  How to play', { color: '#4cc9f0', size: 15, r: 12 })) { scene = 'hub'; modal = { k: 'help' }; sfx.click(); }
      if (!fresh) {
        if (S.btn(W / 2 + 6, 284, 144, 44, confirmReset ? 'Really erase?' : 'New game', { color: confirmReset ? '#e63946' : '#8a7fa8', size: 15, r: 12 })) {
          if (confirmReset) { const d = defSave(); for (const k in sv) delete sv[k]; Object.assign(sv, d); confirmReset = false; persist(); sfx.thud(); } else { confirmReset = true; }
        }
      }
      if (confirmReset && S.pressed && !S.inside(W / 2 + 6, 284, 144, 44)) confirmReset = false;
      if (S.btn(12, H - 56, 46, 44, '', { color: music.on ? '#f08a4b' : '#8a7fa8', r: 12, icon: (x, y) => note(c, x, y) })) { music.toggle(); sv.mus = music.on; persist(); }
      S.text('Arrow keys / A D to mash  .  Space to jump and flap', W / 2, H - 28, 14, '#fff', 'center', '#3a6a2a', 800);
    };

    let accD = 0;
    api.loop(dt => {
      FD = dt; accD += dt; let n = 0;
      while (accD >= 1 / 120 && n < 8) {
        const h = 1 / 120; accD -= h; n++;
        S.t += h; S.stepFx(h); music.update(h);
        if (toastT > 0) toastT -= h;
        if (scene === 'train' && tr) stepTrain(h); else if (scene === 'race' && rc) stepRace(h);
        S.clearSim();
      }
      if (n >= 8) accD = 0;
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (scene === 'title') drawTitle();
      else if (scene === 'hub') drawHub();
      else if (scene === 'shop') drawShop();
      else if (scene === 'trainmenu') drawTrainMenu();
      else if (scene === 'train' && tr) drawTrain();
      else if (scene === 'map') drawMap();
      else if (scene === 'cup') drawCup();
      else if (scene === 'race' && rc) drawRaceScene();
      else if (scene === 'ending') drawEnding();
      else scene = 'hub';
      S.drawFx(true); S.drawFx(false);
      if (toastT > 0) { c.save(); c.globalAlpha = Math.min(1, toastT * 3); S.panel(W / 2 - 250, H - 72, 500, 38, { fill: 'rgba(42,36,56,.92)', r: 19, lw: 0, sh: 0 }); S.text(toastS, W / 2, H - 53, S.fit(toastS, 470, 16), '#fff'); c.restore(); }
      S.endFrame();
    });
    api.on(window, 'beforeunload', persist);
    root.__dbg = { S, sv, CUPS, segAt: x => segAt(x).k, Lat: x => Lat(segAt(x), x), fdAt, startTrain, beginPlay, startRace, beginRace, cupOpen, eat, get scene() { return scene; }, set scene(v) { scene = v; }, get tr() { return tr; }, get rc() { return rc; }, get cupFinal() { return cupFinal; }, set cupSel(v) { cupSel = v; }, get modal() { return modal; }, finishRace: () => finishRace(rc), fastForward: () => { rc.P.x = rc.fin - 20; } };
    return { destroy() { persist(); au.close(); } };
  };

  Ameplay.register({
    id: 'quack-cup', title: "Duck Life", category: 'Racing', tint: '#ffb703',
    blurb: 'Raise a racing duck. Train running, swimming, flying and climbing, feed it seeds, dress it up, then race rival ducks across six tournaments on real mixed terrain until you win the Grand Championship.',
    help: '<kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd> alternate to run, swim and climb · <kbd>Space</kbd> / <kbd>↑</kbd> jump and flap · <kbd>↑</kbd> <kbd>↓</kbd> steer in water · <kbd>E</kbd> eat a seed · on touch tap the on-screen buttons and drag to swim',
    better: 'high', width: 960, format: v => short(v),
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 44 Q8 34 18 30 Q20 14 34 16 Q44 18 44 28 L54 30 L44 36 Q46 46 32 50 Q20 52 14 44Z"/><circle cx="36" cy="24" r="2" fill="currentColor"/></svg>',
    css: '.gm-quack-cup{gap:0;min-height:0;justify-content:flex-start}.gm-quack-cup .g-canvas{border-radius:14px;background:#7ed0ff}',
    mount(root, api) { return mountDuck(root, api); }
  });

})();
