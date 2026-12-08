(() => {
  'use strict';
  const TAU = Math.PI * 2, PI = Math.PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const adiff = (a, b) => { const d = b - a; return d - TAU * Math.round(d / TAU); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mkRng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const pick = (a, r = Math.random) => a[(r() * a.length) | 0];
  const BOTNAMES = ['Slayer', 'NoScope', 'Lucky7', 'Bandit', 'Ghost', 'Rex', 'Maverick', 'Pixel', 'Viper', 'Nova', 'Echo', 'Tango', 'Zed', 'Kilo', 'Falcon', 'Wolfie', 'Hawk', 'Blaze', 'Cobra', 'Frost', 'Gizmo', 'Havoc', 'Ivy', 'Jinx', 'Kira', 'Lynx', 'Mochi', 'Nitro', 'Onyx', 'Panda', 'Quill', 'Raven', 'Sable', 'Taco', 'Umbra', 'Vex', 'Wraith', 'Xeno', 'Yuki', 'Zephyr', 'Bacon', 'Pickle', 'Waffle', 'Turbo', 'Comet', 'Domino', 'Ember', 'Fuzzy', 'Goose', 'Hazel', 'Iron', 'Juno', 'Koala', 'Luna', 'Mango', 'Ninja', 'Otter', 'Pogo', 'Rusty', 'Scout', 'Toast', 'Yeti', 'Zorro', 'Albert', 'Bruno', 'Cleo', 'Dante', 'Eli', 'Finn', 'Gus', 'Hugo', 'Iris', 'Jade', 'Kai', 'Leo', 'Mia', 'Noah', 'Owen', 'Pia', 'Quinn', 'Ruby', 'Sam', 'Theo', 'Uma', 'Vic', 'Will', 'Xan', 'Yara', 'Zoe'];
  const botName = (used, r = Math.random) => { for (let i = 0; i < 40; i++) { const n = pick(BOTNAMES, r) + (r() < .3 ? ((r() * 90) | 0) + 1 : ''); if (!used.has(n)) { used.add(n); return n; } } return 'Bot' + ((r() * 999) | 0); };

  function bgHost(api, root, want, fn) {
    let w = null, iv = 0, last = 0, raf = 0, dead = false;
    const stop = () => { if (w) { try { w.terminate(); } catch (e) {} w = null; } if (iv) { clearInterval(iv); iv = 0; } };
    const tick = () => {
      if (dead) return;
      if (!root.isConnected) { dead = true; stop(); return; }
      const now = performance.now();
      if (!document.hidden || now - raf < 250 || !want()) { last = now; return; }
      let dt = Math.min(1, (now - last) / 1000);
      last = now;
      while (dt > 1e-6) { const d = Math.min(.05, dt); dt -= d; fn(d, now); }
    };
    const start = () => {
      stop(); last = performance.now();
      try { const u = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},33)'], { type: 'text/javascript' })); w = new Worker(u); URL.revokeObjectURL(u); w.onmessage = tick; w.onerror = () => { w = null; if (!iv && !dead) iv = setInterval(tick, 250); }; }
      catch (e) { w = null; iv = setInterval(tick, 250); }
    };
    api.loop(() => { raf = performance.now(); });
    api.on(document, 'visibilitychange', () => { if (dead) return; if (document.hidden && want()) start(); else stop(); });
    return () => { dead = true; stop(); };
  }
  function makeAudio(api) {
    let ac = null, out = null, nb = null;
    const get = () => {
      if (api.muted) return null;
      if (!ac) {
        try {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination);
          nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
          const d = nb.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) { ac = null; return null; }
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const noise = (vol, dur, f0, f1, q = 1, type = 'bandpass', delay = 0) => {
      const a = get(); if (!a || vol < .004) return;
      const t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nb; s.loop = true; s.playbackRate.value = .8 + Math.random() * .4;
      f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
    };
    const tone = (f0, f1, dur, vol, type = 'sine', delay = 0) => {
      const a = get(); if (!a || vol < .004) return;
      const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
    };
    return { noise, tone, close() { try { if (ac) ac.close(); } catch (e) {} ac = null; } };
  }

  const baseCss = (id, accent, ink) => `.gm-${id}{gap:0}
.gm-${id} .io-wrap{position:relative;max-width:100%;border-radius:var(--r);overflow:hidden;background:#101418;touch-action:none;-webkit-user-select:none;user-select:none;box-shadow:0 10px 30px -14px rgba(10,14,30,.6)}
.gm-${id} .io-wrap .g-canvas{width:100%;border-radius:0;display:block;background:#101418;cursor:crosshair}
.gm-${id} .io-ui{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;text-align:center;color:#fff;font-family:Arial,Helvetica,sans-serif;transition:opacity .3s;overflow:auto}
.gm-${id} .io-ui[hidden]{display:none}
.gm-${id} .io-ui.io-menu{background:radial-gradient(ellipse at 50% 40%,rgba(8,14,20,.62),rgba(5,8,12,.9))}
.gm-${id} .io-ui.io-panel{background:rgba(6,9,14,.72)}
.gm-${id} .io-logo{font:900 clamp(40px,9vw,76px)/1 Arial,Helvetica,sans-serif;letter-spacing:-.02em;color:${accent};text-shadow:0 4px 0 ${ink},0 0 24px rgba(255,255,255,.12)}
.gm-${id} .io-sub{font-size:14px;line-height:1.45;color:#c7d0da;max-width:34em}
.gm-${id} .io-sub b{color:#fff}
.gm-${id} .io-nick{width:min(260px,80%);height:42px;padding:0 16px;border:0;border-radius:8px;background:#fff;color:#16202a;text-align:center;font:700 16px Arial,Helvetica,sans-serif;outline:0;box-shadow:inset 0 -3px 0 rgba(0,0,0,.14)}
.gm-${id} .io-nick:focus{box-shadow:inset 0 -3px 0 ${accent}}
.gm-${id} .io-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center}
.gm-${id} .io-btn{min-width:150px;height:44px;padding:0 20px;border:0;border-radius:8px;background:${accent};color:#fff;font:800 16px Arial,Helvetica,sans-serif;letter-spacing:.02em;cursor:pointer;box-shadow:inset 0 -4px 0 rgba(0,0,0,.25),0 8px 18px -10px rgba(0,0,0,.8);text-shadow:0 1px 0 rgba(0,0,0,.3)}
.gm-${id} .io-btn:hover{filter:brightness(1.1)}
.gm-${id} .io-btn:active{transform:translateY(1px)}
.gm-${id} .io-btn.alt{background:#3a4d63}
.gm-${id} .io-btn.big{height:52px;min-width:210px;font-size:20px}
.gm-${id} .io-btn.sm{height:34px;min-width:0;padding:0 14px;font-size:13px}
.gm-${id} .io-seg{display:inline-flex;border-radius:8px;overflow:hidden;box-shadow:inset 0 0 0 2px rgba(255,255,255,.14)}
.gm-${id} .io-seg button{border:0;background:rgba(255,255,255,.07);color:#cfd8e2;font:700 13px Arial,Helvetica,sans-serif;padding:8px 12px;cursor:pointer}
.gm-${id} .io-seg button.on{background:${accent};color:#fff}
.gm-${id} .io-lab{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#93a1b0;margin-right:4px}
.gm-${id} .io-hint{max-width:36em;font-size:12px;line-height:1.5;color:#8d9aa8}
.gm-${id} .io-hint kbd{font:700 11px Arial,Helvetica,sans-serif;background:rgba(255,255,255,.14);border-radius:4px;padding:1px 5px}
.gm-${id} .io-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:8px;width:min(440px,100%)}
.gm-${id} .io-stats div{background:rgba(255,255,255,.09);border-radius:8px;padding:8px 6px}
.gm-${id} .io-stats span{display:block;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#9fb0c0}
.gm-${id} .io-stats b{font-size:22px}
.gm-${id} .io-title{font:900 clamp(26px,5vw,44px)/1.05 Arial,Helvetica,sans-serif}
.gm-${id} .io-kick{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${accent};font-weight:800}
.gm-${id} .io-top{position:absolute;top:8px;right:8px;display:flex;gap:6px;z-index:2}
.gm-${id} .io-top button{width:34px;height:34px;border:0;border-radius:8px;background:rgba(0,0,0,.4);color:#fff;font:800 15px Arial,Helvetica,sans-serif;cursor:pointer}
.gm-${id} .io-top button:hover{background:rgba(0,0,0,.6)}
.gm-${id} .io-top[hidden]{display:none}`;

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const fmtTime = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const segHtml = (name, opts, cur) => `<span class="io-seg" data-seg="${name}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''}">${l}</button>`).join('')}</span>`;
  const bindSeg = (root, onPick) => root.querySelectorAll('.io-seg').forEach(s => s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); onPick(s.dataset.seg, b.dataset.v); }));

  function ioShell(root, api, o) {
    const coarse = matchMedia('(pointer: coarse)').matches;
    const tall = coarse && innerHeight > innerWidth;
    const W0 = tall ? o.tw : o.dw, H0 = tall ? o.th : o.dh;
    const sh = { coarse, tall, W0, H0, W: W0, H: H0, DPR: 1, handler: null, fs: false };
    const wrap = el('div', 'io-wrap');
    const css = (w, h) => `min(100%, ${w}px, calc((100dvh - var(--goff, 250px)) * ${(w / h).toFixed(4)}))`;
    wrap.style.width = css(W0, H0);
    root.append(wrap);
    const cv = api.canvas(W0, H0, wrap);
    const canvas = cv.canvas;
    canvas.style.width = '100%';
    const DPR0 = canvas.width / W0;
    sh.DPR = DPR0; sh.canvas = canvas; sh.ctx = cv.ctx; sh.wrap = wrap;
    sh.fit = () => {
      const fs = !!wrap.closest('.fs');
      let w = W0, h = H0;
      if (fs) { const A = innerWidth / innerHeight; if (A > W0 / H0) w = Math.round(H0 * A); else h = Math.round(W0 / A); }
      const d = fs ? Math.min(3, Math.max(1, canvas.getBoundingClientRect().width * (devicePixelRatio || 1) / w)) : DPR0;
      if (w === sh.W && h === sh.H && Math.abs(d - sh.DPR) < 0.1 && fs === sh.fs) return false;
      sh.fs = fs; sh.W = w; sh.H = h; sh.DPR = d;
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
      canvas.style.aspectRatio = `${w} / ${h}`;
      wrap.style.width = css(W0, H0);
      return true;
    };
    const ui = el('div', 'io-ui io-menu');
    ui.hidden = true;
    wrap.append(ui);
    sh.ui = ui;
    const top = el('div', 'io-top');
    top.hidden = true;
    top.innerHTML = '<button type="button" title="Menu">&#9776;</button>';
    wrap.append(top);
    sh.top = top;
    api.on(ui, 'click', e => { const b = e.target.closest('[data-a]'); if (b && sh.handler) { api.sfx('tap'); sh.handler(b.dataset.a, b); } });
    api.on(top, 'click', e => { if (e.target.closest('button') && sh.onTop) sh.onTop(); });
    sh.show = (html, handler, cls) => {
      ui.className = 'io-ui ' + (cls || 'io-menu');
      ui.innerHTML = html;
      ui.hidden = false;
      sh.handler = handler || null;
      ui.scrollTop = 0;
    };
    sh.hide = () => { ui.hidden = true; ui.innerHTML = ''; sh.handler = null; };
    sh.shown = () => !ui.hidden;
    return sh;
  }
  const ioBtn = (a, label, cls = '') => `<button type="button" class="io-btn ${cls}" data-a="${a}">${label}</button>`;
  const ioStats = rows => `<div class="io-stats">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
  const ioSaveKey = id => 'gameplay:iosave:' + id;
  const ioSaveGet = (id, code) => { try { const x = JSON.parse(sessionStorage.getItem(ioSaveKey(id)) || 'null'); if (x && x.code === code && Date.now() - x.at < 432e5) return x; } catch (e) {} return null; };
  const ioSaveSet = (id, v) => { try { if (v) sessionStorage.setItem(ioSaveKey(id), JSON.stringify(v)); else sessionStorage.removeItem(ioSaveKey(id)); } catch (e) {} };
  const q10 = v => Math.round(v * 10), q20 = v => Math.round(v * 20), q100 = v => Math.round(v * 100);

  const DPW = 12000, DPDT = 1 / 30, DPMAXLV = 45, DPMAXPT = 7;
  const DPLV = [0, 0, 4, 13, 28, 50, 78, 113, 157, 211, 275, 350, 437, 538, 655, 787, 938, 1109, 1301, 1516, 1757, 2026, 2325, 2658, 3026, 3433, 3883, 4379, 4925, 5525, 6184, 6907, 7698, 8537, 9400, 10300, 11200, 12100, 13000, 14000, 15000, 16000, 17000, 18000, 19000, 23536];
  const DPSTAT = ['Repair', 'Armor', 'Ram Power', 'Shot Speed', 'Shot Toughness', 'Shot Power', 'Fire Rate', 'Engine'];
  const DPSCOL = ['#e8b18d', '#f677d9', '#9a6ee8', '#6e8bff', '#f4d94b', '#f2605f', '#78e55e', '#5ee0ea'];
  const DPCOL = { me: ['#00b2e1', '#0083a8'], foe: ['#f14e54', '#b2373b'], t0: ['#00b2e1', '#0083a8'], t1: ['#f14e54', '#b2373b'], gun: ['#999999', '#727272'], bg: '#cdcdcd', out: '#b9b9b9', grid: 'rgba(0,0,0,.11)' };
  const DPSHAPE = [
    { n: 'Square', sides: 4, r: 38, hp: 10, dm: 8, xp: 10, fill: '#ffe869', line: '#bfae4e' },
    { n: 'Triangle', sides: 3, r: 44, hp: 30, dm: 8, xp: 25, fill: '#fc7677', line: '#bd5a5a' },
    { n: 'Pentagon', sides: 5, r: 62, hp: 100, dm: 12, xp: 130, fill: '#768dfc', line: '#5a6abd' },
    { n: 'Alpha Pentagon', sides: 5, r: 150, hp: 3000, dm: 20, xp: 3000, fill: '#768dfc', line: '#5a6abd' }
  ];
  const dpRad = lv => 50 * Math.pow(1.01, lv - 1);
  const dpFovLv = lv => Math.pow(1.01, (lv - 1) / 2);
  const DPCLS = [];
  const DPCI = {};
  const dpBar = o => Object.assign({ a: 0, l: 2, w: .84, w2: 0, x: 0, y: 0, d: 0, rl: 1, dm: 1, sp: 1, pn: 1, bs: 1, sd: 0, kick: 1, k: 'b', lf: 1 }, o);
  const dpAuto = o => Object.assign({ x: 0, y: 0, l: 1.15, w: .62, rl: 1.5, dm: .65, sp: 1, pn: 1, bs: 1 }, o);
  const dpCls = (id, name, tier, o = {}) => {
    const c = Object.assign({ id, name, tier, b: [], au: [], fov: 1, spd: 1, bd: 1, hp: 1, dmax: 0, body: 0, from: [], i: DPCLS.length }, o);
    c.b = c.b.map(dpBar); c.au = c.au.map(dpAuto);
    DPCI[id] = DPCLS.length; DPCLS.push(c);
    return c;
  };
  const dpRing = (n, f, off = 0) => Array.from({ length: n }, (_, i) => f(off + i * TAU / n, i));
  dpCls('tank', 'Basic', 0, { b: [{}] });
  dpCls('twin', 'Double', 1, { b: [{ w: .58, x: -.46, dm: .8 }, { w: .58, x: .46, d: .5, dm: .8 }] });
  dpCls('sniper', 'Longshot', 1, { b: [{ l: 2.45, w: .78, sp: 1.5, rl: 1.5, dm: 1.15, pn: 1.4 }], fov: 1.25 });
  dpCls('machine', 'Sprayer', 1, { b: [{ l: 1.55, w: .98, w2: 1.5, rl: .45, dm: .7, sd: .2, sp: .95, bs: .8, kick: .5 }] });
  dpCls('flank', 'Backguard', 1, { b: [{ w: .8 }, { a: PI, w: .8 }] });
  dpCls('smasher', 'Rammer', 1, { b: [], body: 1, bd: 1.45, hp: 1.12, spd: 1.04 });
  dpCls('triple', 'Three Prong', 2, { b: [{ a: -.58, l: 1.65, w: .6, rl: 1.2, dm: .8 }, { a: .58, l: 1.65, w: .6, rl: 1.2, dm: .8 }, { l: 2, w: .62, rl: 1.2, dm: .8 }] });
  dpCls('quad', 'Crossfire', 2, { b: dpRing(4, a => ({ a, w: .78, rl: 1.3, dm: .85 })) });
  dpCls('twinflank', 'Double Back', 2, { b: [{ w: .5, x: -.42, rl: 1.1, dm: .8 }, { w: .5, x: .42, d: .5, rl: 1.1, dm: .8 }, { a: PI, w: .5, x: -.42, rl: 1.1, dm: .8 }, { a: PI, w: .5, x: .42, d: .5, rl: 1.1, dm: .8 }] });
  dpCls('assassin', 'Stalker', 2, { b: [{ l: 3, w: .8, sp: 1.75, rl: 1.85, dm: 1.4, pn: 1.7 }], fov: 1.45 });
  dpCls('overseer', 'Shepherd', 2, { b: [{ a: PI / 2, l: 1.5, w: .9, w2: 1.3, k: 'd', rl: 1.8, dm: .9, pn: 1.3 }, { a: -PI / 2, l: 1.5, w: .9, w2: 1.3, k: 'd', rl: 1.8, dm: .9, pn: 1.3 }], dmax: 8 });
  dpCls('hunter', 'Tracker', 2, { b: [{ l: 2.45, w: .7, sp: 1.5, rl: 1.45, dm: .85, pn: 1.2 }, { l: 2.05, w: 1, sp: 1.4, rl: 1.45, dm: 1.15, pn: 1.5, d: .2 }], fov: 1.3 });
  dpCls('trapper', 'Minelayer', 2, { b: [{ l: 1.4, w: .8, w2: 1.05, k: 't', rl: 2.2, dm: 1.1, pn: 1.3, kick: .6 }], fov: 1.08 });
  dpCls('destroyer', 'Cannon', 2, { b: [{ l: 1.65, w: 1.4, sp: .75, rl: 3.2, dm: 3.2, pn: 3, kick: 5 }] });
  dpCls('gunner', 'Needler', 2, { b: [{ l: 1.75, w: .38, x: -.78, rl: 1.1, dm: .5, sd: .05, d: 0 }, { l: 1.45, w: .38, x: -.26, rl: 1.1, dm: .5, sd: .05, d: .5 }, { l: 1.45, w: .38, x: .26, rl: 1.1, dm: .5, sd: .05, d: .25 }, { l: 1.75, w: .38, x: .78, rl: 1.1, dm: .5, sd: .05, d: .75 }] });
  dpCls('triangle', 'Delta', 2, { b: [{ w: .84, dm: .9 }, { a: 2.62, l: 1.55, w: .66, dm: .6, kick: 2.6 }, { a: -2.62, l: 1.55, w: .66, dm: .6, kick: 2.6 }], spd: 1.08 });
  dpCls('auto3', 'Turret 3', 2, { au: dpRing(3, (a) => ({ x: Math.cos(a) * .55, y: Math.sin(a) * .55 })), fov: 1.15 });
  dpCls('spike', 'Burr', 2, { b: [], body: 2, bd: 1.9, hp: 1.05, spd: 1.04 });
  dpCls('autosmasher', 'Turret Rammer', 2, { b: [], body: 1, bd: 1.45, hp: 1.12, au: [{ x: 0, y: 0, l: 1.2, w: .7, rl: 1.2, dm: .8 }] });
  dpCls('triplet', 'Trio', 3, { b: [{ l: 2.1, w: .62, rl: 1.1, dm: .75 }, { l: 1.8, w: .62, x: -.55, d: .33, rl: 1.1, dm: .75 }, { l: 1.8, w: .62, x: .55, d: .66, rl: 1.1, dm: .75 }] });
  dpCls('penta', 'Fan Five', 3, { b: [{ a: -.9, l: 1.5, w: .58, rl: 1.4, dm: .75 }, { a: .9, l: 1.5, w: .58, rl: 1.4, dm: .75 }, { a: -.45, l: 1.75, w: .58, rl: 1.4, dm: .75 }, { a: .45, l: 1.75, w: .58, rl: 1.4, dm: .75 }, { l: 2.05, w: .6, rl: 1.4, dm: .75 }] });
  dpCls('spread', 'Wide Fan', 3, { b: [{ a: -.72, l: 1.35, w: .42, rl: 1.5, dm: .5, d: .2, sd: .03 }, { a: .72, l: 1.35, w: .42, rl: 1.5, dm: .5, d: .2, sd: .03 }, { a: -.36, l: 1.55, w: .46, rl: 1.5, dm: .55, d: .1, sd: .03 }, { a: .36, l: 1.55, w: .46, rl: 1.5, dm: .55, d: .1, sd: .03 }, { l: 2, w: .85, rl: 1.5, dm: 1 }] });
  dpCls('octo', 'Compass', 3, { b: dpRing(8, (a, i) => ({ a, w: .66, l: 1.65, rl: 1.5, dm: .8, d: i % 2 ? .5 : 0 })) });
  dpCls('tritwin', 'Six Pack', 3, { b: [].concat(...dpRing(3, a => [{ a, w: .5, x: -.42, rl: 1.15, dm: .75 }, { a, w: .5, x: .42, d: .5, rl: 1.15, dm: .75 }])) });
  dpCls('ranger', 'Farsight', 3, { b: [{ l: 3.2, w: .8, sp: 1.95, rl: 2, dm: 1.6, pn: 2 }], fov: 1.7 });
  dpCls('overlord', 'Flockmaster', 3, { b: dpRing(4, a => ({ a, l: 1.45, w: .85, w2: 1.25, k: 'd', rl: 1.9, dm: .9, pn: 1.3 })), dmax: 8 });
  dpCls('predator', 'Apex', 3, { b: [{ l: 2.3, w: .65, sp: 1.55, rl: 1.6, dm: .8, pn: 1.2 }, { l: 2.05, w: .9, sp: 1.5, rl: 1.6, dm: .95, pn: 1.4, d: .25 }, { l: 1.8, w: 1.15, sp: 1.45, rl: 1.6, dm: 1.15, pn: 1.6, d: .5 }], fov: 1.4 });
  dpCls('stream', 'Jetstream', 3, { b: [{ l: 2.3, w: .42, rl: .55, dm: .4, sp: 1.4, d: 0 }, { l: 2.1, w: .42, x: -.3, rl: .55, dm: .4, sp: 1.4, d: .2 }, { l: 2.1, w: .42, x: .3, rl: .55, dm: .4, sp: 1.4, d: .4 }, { l: 1.9, w: .42, x: -.6, rl: .55, dm: .4, sp: 1.4, d: .6 }, { l: 1.9, w: .42, x: .6, rl: .55, dm: .4, sp: 1.4, d: .8 }], fov: 1.25 });
  dpCls('megatrap', 'Big Minelayer', 3, { b: [{ l: 1.4, w: 1.2, w2: 1.55, k: 't', rl: 2.5, dm: 1.6, pn: 1.8, bs: 1.45, kick: 1 }], fov: 1.1 });
  dpCls('tritrap', 'Tri-Minelayer', 3, { b: dpRing(3, a => ({ a, l: 1.3, w: .8, w2: 1.05, k: 't', rl: 2.2, dm: 1.1, pn: 1.3, kick: .6 })), fov: 1.08 });
  dpCls('overtrap', 'Mine Shepherd', 3, { b: [{ l: 1.4, w: .8, w2: 1.05, k: 't', rl: 2.2, dm: 1.1, pn: 1.3, kick: .6 }, { a: 2.35, l: 1.4, w: .8, w2: 1.15, k: 'd', rl: 2, dm: .85, pn: 1.2 }, { a: -2.35, l: 1.4, w: .8, w2: 1.15, k: 'd', rl: 2, dm: .85, pn: 1.2 }], dmax: 6 });
  dpCls('annihilator', 'Wrecker', 3, { b: [{ l: 1.7, w: 1.9, sp: .72, rl: 4.4, dm: 4.6, pn: 4.5, kick: 8 }] });
  dpCls('hybrid', 'Mixed Cannon', 3, { b: [{ l: 1.65, w: 1.4, sp: .75, rl: 3.4, dm: 3.1, pn: 3, kick: 5 }, { a: PI, l: 1.3, w: .95, w2: 1.3, k: 'd', rl: 2.4, dm: .9, pn: 1.3 }], dmax: 3 });
  dpCls('autogun', 'Turret Needler', 3, { b: [{ l: 1.75, w: .38, x: -.78, rl: 1.2, dm: .5, d: 0 }, { l: 1.45, w: .38, x: -.26, rl: 1.2, dm: .5, d: .5 }, { l: 1.45, w: .38, x: .26, rl: 1.2, dm: .5, d: .25 }, { l: 1.75, w: .38, x: .78, rl: 1.2, dm: .5, d: .75 }], au: [{ x: 0, y: 0, l: 1.1, w: .6, rl: 1.4, dm: .6 }] });
  dpCls('booster', 'Afterburner', 3, { b: [{ w: .84, dm: .9 }, { a: 2.62, l: 1.55, w: .62, dm: .55, kick: 3.4 }, { a: -2.62, l: 1.55, w: .62, dm: .55, kick: 3.4 }, { a: 2.95, l: 1.75, w: .62, dm: .55, kick: 3.4 }, { a: -2.95, l: 1.75, w: .62, dm: .55, kick: 3.4 }], spd: 1.18 });
  dpCls('fighter', 'Dogfighter', 3, { b: [{ w: .84, dm: .9 }, { a: PI / 2, l: 1.5, w: .66, dm: .65, kick: 1 }, { a: -PI / 2, l: 1.5, w: .66, dm: .65, kick: 1 }, { a: 2.62, l: 1.55, w: .62, dm: .55, kick: 2.2 }, { a: -2.62, l: 1.55, w: .62, dm: .55, kick: 2.2 }], spd: 1.1 });
  dpCls('auto5', 'Turret 5', 3, { au: dpRing(5, a => ({ x: Math.cos(a) * .6, y: Math.sin(a) * .6, rl: 1.35 })), fov: 1.2 });
  const DPTREE = { tank: ['twin', 'sniper', 'machine', 'flank', 'smasher'], twin: ['triple', 'quad', 'twinflank'], sniper: ['assassin', 'overseer', 'hunter', 'trapper'], machine: ['destroyer', 'gunner'], flank: ['triangle', 'quad', 'twinflank', 'auto3'], smasher: ['spike', 'autosmasher'], triple: ['triplet', 'penta', 'spread'], quad: ['octo'], twinflank: ['tritwin'], assassin: ['ranger'], overseer: ['overlord', 'overtrap'], hunter: ['predator', 'stream'], trapper: ['megatrap', 'tritrap', 'overtrap'], destroyer: ['hybrid', 'annihilator'], gunner: ['autogun', 'stream'], triangle: ['booster', 'fighter'], auto3: ['auto5', 'autogun'] };
  const dpUpOpts = (cid, lv) => {
    const c = DPCLS[DPCI[cid]];
    const need = [15, 30, 45][c.tier];
    if (need == null || lv < need) return [];
    const t = DPTREE[cid];
    return t ? t.slice() : [];
  };
  const dpMaxHp = p => Math.round((50 + 2 * (p.lv - 1) + 20 * p.st[1]) * DPCLS[p.ci].hp);
  const dpBodyDmg = p => (20 + 6 * p.st[2]) * DPCLS[p.ci].bd;
  const dpMaxSpd = p => 540 * Math.pow(1.055, p.st[7]) * DPCLS[p.ci].spd * Math.pow(.9925, p.lv - 1);
  const dpBulSpd = p => 1100 * (1 + .1 * p.st[3]);
  const dpBulDmg = p => 7 + 3 * p.st[5];
  const dpBulHp = p => 5 + 8 * p.st[4];
  const dpReload = p => .6 * Math.pow(.9, p.st[6]);
  const dpFov = p => dpFovLv(p.lv) * DPCLS[p.ci].fov;
  const DPBUILDS = [[5, 6, 4, 3, 1, 7, 2, 0], [6, 5, 4, 7, 3, 1, 2, 0], [7, 1, 2, 0, 3, 4, 5, 6], [5, 6, 1, 7, 4, 3, 0, 2]];

  const DPSHTARGET = [300, 90, 22, 2];
  const DPRAM = 3;
  function DpSim(cfg) {
    const rnd = Math.random;
    const S = { W: DPW, t: 0, tk: 0, mode: cfg.mode || 'ffa', P: [], sh: [], bul: [], ev: [], nid: 1000, over: false, tl: cfg.tl || 0, skill: cfg.skill == null ? 1 : cfg.skill, lb: [], lbT: 0, res: null, cnt: [0, 0, 0, 0], spT: [0, 0, 0, 0], tsc: [0, 0], n: 0 };
    const grid = new Map();
    const GC = 400;
    const gk = (cx, cy) => cx * 64 + cy;
    const blank = (id, name, bot, team) => ({ id, name, bot, pid: null, team, x: 0, y: 0, vx: 0, vy: 0, a: 0, ad: 400, r: 50, ci: 0, cid: 'tank', lv: 1, score: 0, pts: 0, st: [0, 0, 0, 0, 0, 0, 0, 0], hp: 50, mhp: 50, regenT: 0, alive: false, cd: [0], acd: [], aa: [], atT: [], atg: [], wasF: false, shield: 0, kills: 0, born: 0, deadAt: 0, by: -1, byN: '', rsT: 0, in: { mx: 0, my: 0, a: 0, ad: 400, f: 0, f2: 0 }, kk: 0, nd: 0, br: null, best: 0, tAlive: 0, fl: 0 });
    S.mk = (name, bot, team) => { const p = blank(S.P.length, name, bot, S.mode === 'team' ? team : S.P.length); S.P.push(p); return p; };
    const ev = e => { S.ev.push(e); };
    const refreshMax = p => { const nm = dpMaxHp(p); if (nm > p.mhp) p.hp += nm - p.mhp; p.mhp = nm; if (p.hp > nm) p.hp = nm; };
    function applyCls(p, cid) {
      p.cid = cid; p.ci = DPCI[cid];
      const C = DPCLS[p.ci];
      p.cd = C.b.map(() => 0); p.acd = C.au.map(() => 0); p.aa = C.au.map(() => p.a); p.atT = C.au.map(() => 0); p.atg = C.au.map(() => null);
      if (!C.dmax) { for (const b of S.bul) if (b.k === 1 && b.o === p.id) b.hp = 0; p.nd = 0; }
      refreshMax(p);
    }
    function spawn(p) {
      let bx = DPW / 2, by = DPW / 2, bd = -1;
      for (let i = 0; i < 14; i++) {
        let x, y;
        if (S.mode === 'team') { x = p.team === 0 ? 300 + rnd() * 1100 : DPW - 1400 + rnd() * 1100; y = 700 + rnd() * (DPW - 1400); }
        else { x = 700 + rnd() * (DPW - 1400); y = 700 + rnd() * (DPW - 1400); }
        let md = 1e9;
        for (const q of S.P) if (q.alive && q !== p) md = Math.min(md, Math.hypot(q.x - x, q.y - y));
        if (md > bd) { bd = md; bx = x; by = y; }
      }
      p.x = bx; p.y = by; p.vx = p.vy = 0; p.lv = 1; p.score = 0; p.pts = 0; p.st = [0, 0, 0, 0, 0, 0, 0, 0];
      p.r = dpRad(1); p.alive = true; p.regenT = 0; p.shield = 3; p.kills = 0; p.born = S.t; p.by = -1; p.byN = ''; p.kk = 0; p.nd = 0; p.wasF = false; p.tAlive = 0; p.best = 0; p.fl = 0;
      p.a = rnd() * TAU; p.mhp = 50; p.hp = 50;
      applyCls(p, 'tank');
      p.mhp = dpMaxHp(p); p.hp = p.mhp;
      if (p.bot) dpBotInit(S, p, rnd);
    }
    S.spawn = spawn;
    S.setStat = (p, i) => {
      if (!p.alive || p.pts <= 0 || i < 0 || i > 7 || p.st[i] >= DPMAXPT) return false;
      p.st[i]++; p.pts--; refreshMax(p);
      return true;
    };
    S.chooseCls = (p, cid) => {
      if (!p.alive || !dpUpOpts(p.cid, p.lv).includes(cid)) return false;
      applyCls(p, cid);
      return true;
    };
    function gain(p, n) {
      if (!p.alive || n <= 0) return;
      p.score += n;
      if (p.score > p.best) p.best = p.score;
      let up = 0;
      while (p.lv < DPMAXLV && p.score >= DPLV[p.lv + 1]) {
        p.lv++; up++;
        if (p.lv <= 28 || p.lv % 3 === 0) p.pts++;
      }
      if (up) { p.r = dpRad(p.lv); refreshMax(p); ev({ k: 'lv', id: p.id, lv: p.lv }); }
    }
    function die(p, killer, name) {
      if (!p.alive) return;
      p.alive = false; p.hp = 0; p.deadAt = S.t; p.by = killer ? killer.id : -1; p.byN = killer ? killer.name : name || '';
      p.rsT = 3.5 + rnd() * 3;
      for (const b of S.bul) if (b.k === 1 && b.o === p.id) b.hp = 0;
      p.nd = 0;
      if (killer && killer !== p) { killer.kills++; gain(killer, Math.max(Math.round(p.score * 1), 0)); }
      ev({ k: 'kill', v: p.id, b: killer ? killer.id : -1, bn: killer ? '' : name || '', x: Math.round(p.x), y: Math.round(p.y), sc: Math.round(p.score), lv: p.lv, cs: p.ci });
    }
    function hurtTank(p, dmg, killer, name) {
      if (!p.alive || p.shield > 0 || dmg <= 0) return;
      p.hp -= dmg; p.regenT = 0; p.fl = .12; if (killer && killer !== p) { p.hitBy = killer.id; p.hitT = S.t; }
      if (p.hp <= 0) die(p, killer, name);
    }
    function killShape(s, killer) {
      s.hp = 0;
      if (killer && killer.alive) gain(killer, DPSHAPE[s.k].xp * (killer.bot ? .45 + .15 * (killer.bsk == null ? S.skill : killer.bsk) : 1));
      ev({ k: 'sd', x: Math.round(s.x), y: Math.round(s.y), sk: s.k, a: Math.round(s.a * 100) });
    }
    function mkShape(k, x, y) {
      const D = DPSHAPE[k], ang = rnd() * TAU, sp = 8 + rnd() * 20;
      const s = { id: S.nid++, k, x, y, a: rnd() * TAU, va: (rnd() < .5 ? -1 : 1) * (.15 + rnd() * .35), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, dx: 0, dy: 0, hp: D.hp, mhp: D.hp, r: D.r, fl: 0 };
      s.dx = s.vx; s.dy = s.vy;
      S.sh.push(s); S.cnt[k]++;
      return s;
    }
    function shapePos(k) {
      const c = DPW / 2;
      if (k === 3) return [c + (rnd() - .5) * 500, c + (rnd() - .5) * 500];
      if (k === 2) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 1500; return [c + Math.cos(a) * d, c + Math.sin(a) * d]; }
      if (k === 1 && rnd() < .6) { const a = rnd() * TAU, d = 1400 + rnd() * 3200; return [c + Math.cos(a) * d, c + Math.sin(a) * d]; }
      if (k === 0 && rnd() < .12) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 1500; return [c + Math.cos(a) * d, c + Math.sin(a) * d]; }
      return [300 + rnd() * (DPW - 600), 300 + rnd() * (DPW - 600)];
    }
    function seedShapes() {
      for (let k = 3; k >= 0; k--) for (let i = 0; i < DPSHTARGET[k]; i++) { const [x, y] = shapePos(k); mkShape(k, x, y); }
    }
    const DPSHCD = [.06, .25, 1.6, 60];
    function topUpShapes(dt) {
      for (let k = 0; k < 4; k++) {
        S.spT[k] -= dt;
        if (S.cnt[k] >= DPSHTARGET[k] || S.spT[k] > 0) continue;
        S.spT[k] = DPSHCD[k];
        for (let tr = 0; tr < 6; tr++) {
          const [x, y] = shapePos(k);
          let ok = true;
          for (const q of S.P) if (q.alive && Math.abs(q.x - x) < 1500 && Math.abs(q.y - y) < 1500) { ok = false; break; }
          if (ok || tr === 5) { mkShape(k, Math.max(100, Math.min(DPW - 100, x)), Math.max(100, Math.min(DPW - 100, y))); break; }
        }
      }
    }
    function gridBuild() {
      grid.clear();
      for (const s of S.sh) {
        const cx = Math.floor(s.x / GC), cy = Math.floor(s.y / GC), key = gk(cx, cy);
        let a = grid.get(key); if (!a) { a = []; grid.set(key, a); }
        a.push(s);
      }
    }
    const nearShapes = (x, y, rad, cb) => {
      const x0 = Math.floor((x - rad) / GC), x1 = Math.floor((x + rad) / GC), y0 = Math.floor((y - rad) / GC), y1 = Math.floor((y + rad) / GC);
      for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const a = grid.get(gk(cx, cy)); if (a) for (const s of a) cb(s); }
    };
    S.nearShapes = nearShapes;
    const allied = (a, b) => a.team === b.team;
    function findTarget(p, x, y, rad) {
      let best = null, bd = rad * rad;
      for (const q of S.P) {
        if (!q.alive || allied(q, p) || q.shield > 0) continue;
        const d = (q.x - x) ** 2 + (q.y - y) ** 2;
        if (d < bd) { bd = d; best = q; }
      }
      if (best) return best;
      nearShapes(x, y, rad, s => { if (s.hp <= 0) return; const d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < bd) { bd = d; best = s; } });
      return best;
    }
    function shoot(p, B, px, py, ang, recoil) {
      const R = p.r;
      const ang2 = ang + (B.sd ? (rnd() * 2 - 1) * B.sd : 0);
      const dx = Math.cos(ang2), dy = Math.sin(ang2);
      let bsp = dpBulSpd(p) * B.sp * (B.sd > .1 ? .92 + rnd() * .16 : 1);
      const kind = B.k === 'd' ? 1 : B.k === 't' ? 2 : 0;
      const wd = kind === 2 ? (B.w2 || B.w) : B.w;
      const rad = Math.max(7, wd * R * .5 * B.bs);
      if (kind === 1) bsp *= .55;
      const b = { id: S.nid++, o: p.id, tm: p.team, k: kind, x: px + dx * B.l * R, y: py + dy * B.l * R, vx: dx * bsp, vy: dy * bsp, r: rad, hp: dpBulHp(p) * B.pn * (kind === 1 ? 2.5 : kind === 2 ? 3 : 1), dmg: dpBulDmg(p) * B.dm, life: kind === 1 ? 1e9 : kind === 2 ? 14 : 1.6 * (B.lf || 1), h: [], rh: kind ? .35 : 1e9, sp: bsp, ph: rnd() * TAU };
      if (kind === 2) { b.vx *= .8; b.vy *= .8; }
      S.bul.push(b);
      if (kind === 1) p.nd++;
      if (recoil) { const kick = dpBulSpd(p) * .06 * recoil * (kind === 1 ? .2 : 1); p.vx -= dx * kick; p.vy -= dy * kick; p.kk = 1; }
    }
    function tankStep(p, dt) {
      const C = DPCLS[p.ci], I = p.in;
      if (p.bot) dpBotTick(S, p, dt, rnd);
      p.tAlive += dt;
      if (p.shield > 0) p.shield -= dt;
      if (p.fl > 0) p.fl -= dt;
      if (p.kk > 0) p.kk = Math.max(0, p.kk - dt * 7);
      p.a = I.a; p.ad = I.ad;
      const max = dpMaxSpd(p);
      const mm = Math.hypot(I.mx, I.my);
      const tvx = mm > 0 ? I.mx / Math.max(1, mm) * max : 0, tvy = mm > 0 ? I.my / Math.max(1, mm) * max : 0;
      const k = Math.min(1, dt * 3);
      p.vx += (tvx - p.vx) * k; p.vy += (tvy - p.vy) * k;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < p.r) { p.x = p.r; if (p.vx < 0) p.vx = 0; } else if (p.x > DPW - p.r) { p.x = DPW - p.r; if (p.vx > 0) p.vx = 0; }
      if (p.y < p.r) { p.y = p.r; if (p.vy < 0) p.vy = 0; } else if (p.y > DPW - p.r) { p.y = DPW - p.r; if (p.vy > 0) p.vy = 0; }
      p.regenT += dt;
      if (p.hp < p.mhp) {
        const s = p.st[0], rate = p.regenT > 20 ? .03 + .012 * s : .003 + .0016 * s;
        p.hp = Math.min(p.mhp, p.hp + p.mhp * rate * dt);
      }
      const fire = I.f;
      if (fire && p.shield > 0) p.shield = 0;
      const rl = dpReload(p);
      if (fire && !p.wasF) for (let i = 0; i < C.b.length; i++) if (C.b[i].d > 0 && p.cd[i] <= 0) p.cd[i] = C.b[i].d * rl * C.b[i].rl;
      p.wasF = !!fire;
      const cs = Math.cos(p.a), sn = Math.sin(p.a);
      for (let i = 0; i < C.b.length; i++) {
        const B = C.b[i];
        p.cd[i] -= dt;
        if (p.cd[i] < -dt) p.cd[i] = -dt;
        if (fire && p.cd[i] <= 0) {
          if (B.k === 'd' && p.nd >= C.dmax) continue;
          const bx = p.x + (-sn) * B.x * p.r + cs * B.y * p.r, by = p.y + cs * B.x * p.r + sn * B.y * p.r;
          shoot(p, B, bx, by, p.a + B.a, B.kick);
          p.cd[i] += rl * B.rl;
        }
      }
      for (let i = 0; i < C.au.length; i++) {
        const A = C.au[i];
        const ax = p.x + (A.x * cs - A.y * sn) * p.r, ay = p.y + (A.x * sn + A.y * cs) * p.r;
        p.acd[i] -= dt; if (p.acd[i] < -dt) p.acd[i] = -dt;
        p.atT[i] -= dt;
        if (p.atT[i] <= 0) { p.atT[i] = .18 + rnd() * .12; p.atg[i] = findTarget(p, ax, ay, 1250); }
        const tg = p.atg[i];
        const ok = tg && (tg.alive === undefined ? tg.hp > 0 : tg.alive);
        let want = p.a;
        if (ok) {
          const d = Math.hypot(tg.x - ax, tg.y - ay), tl = d / (dpBulSpd(p) * A.sp);
          want = Math.atan2(tg.y + (tg.vy || 0) * tl - ay, tg.x + (tg.vx || 0) * tl - ax);
        }
        p.aa[i] += clamp(adiff(p.aa[i], want), -10 * dt, 10 * dt);
        if (ok && p.acd[i] <= 0 && Math.abs(adiff(p.aa[i], want)) < .12) {
          shoot(p, A, ax, ay, p.aa[i], 0);
          p.acd[i] += rl * A.rl;
        }
      }
    }
    function shapeStep(s, dt) {
      s.a += s.va * dt;
      s.vx += (s.dx - s.vx) * dt * .8; s.vy += (s.dy - s.vy) * dt * .8;
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.x < s.r) { s.x = s.r; s.dx = Math.abs(s.dx); s.vx = Math.abs(s.vx); } else if (s.x > DPW - s.r) { s.x = DPW - s.r; s.dx = -Math.abs(s.dx); s.vx = -Math.abs(s.vx); }
      if (s.y < s.r) { s.y = s.r; s.dy = Math.abs(s.dy); s.vy = Math.abs(s.vy); } else if (s.y > DPW - s.r) { s.y = DPW - s.r; s.dy = -Math.abs(s.dy); s.vy = -Math.abs(s.vy); }
      if (s.fl > 0) s.fl -= dt;
      if (s.hp < s.mhp && s.hp > 0) s.hp = Math.min(s.mhp, s.hp + s.mhp * .004 * dt);
    }
    const shMass = s => s.r * s.r * (s.k === 3 ? 4 : .5);
    function tankVsTank() {
      const P = S.P;
      for (let i = 0; i < P.length; i++) {
        const a = P[i]; if (!a.alive) continue;
        for (let j = i + 1; j < P.length; j++) {
          const b = P[j]; if (!b.alive) continue;
          const dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r;
          if (Math.abs(dx) > m || Math.abs(dy) > m) continue;
          const d = Math.hypot(dx, dy);
          if (d >= m) continue;
          const nx = d > 0 ? dx / d : 1, ny = d > 0 ? dy / d : 0, ov = m - d;
          const ma = a.r * a.r, mb = b.r * b.r, tm = ma + mb;
          a.x -= nx * ov * mb / tm; a.y -= ny * ov * mb / tm; b.x += nx * ov * ma / tm; b.y += ny * ov * ma / tm;
          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) { const j2 = -(1 + .7) * vn / (1 / ma + 1 / mb); a.vx -= j2 * nx / ma; a.vy -= j2 * ny / ma; b.vx += j2 * nx / mb; b.vy += j2 * ny / mb; }
          if (!allied(a, b) && a.shield <= 0 && b.shield <= 0) {
            const da = dpBodyDmg(b) * DPRAM * DPDT, db = dpBodyDmg(a) * DPRAM * DPDT;
            hurtTank(a, da, b); hurtTank(b, db, a);
          }
        }
      }
    }
    function tankVsShape(p) {
      nearShapes(p.x, p.y, p.r + 200, s => {
        if (s.hp <= 0) return;
        const dx = s.x - p.x, dy = s.y - p.y, m = p.r + s.r * .9;
        if (Math.abs(dx) > m || Math.abs(dy) > m) return;
        const d = Math.hypot(dx, dy);
        if (d >= m) return;
        const nx = d > 0 ? dx / d : 1, ny = d > 0 ? dy / d : 0, ov = m - d;
        const ma = p.r * p.r, mb = shMass(s), tm = ma + mb;
        p.x -= nx * ov * mb / tm; p.y -= ny * ov * mb / tm; s.x += nx * ov * ma / tm; s.y += ny * ov * ma / tm;
        const vn = (s.vx - p.vx) * nx + (s.vy - p.vy) * ny;
        if (vn < 0) { const j2 = -(1 + .6) * vn / (1 / ma + 1 / mb); p.vx -= j2 * nx / ma; p.vy -= j2 * ny / ma; s.vx += j2 * nx / mb; s.vy += j2 * ny / mb; }
        if (p.shield <= 0) {
          s.hp -= dpBodyDmg(p) * DPRAM * DPDT; s.fl = .1;
          hurtTank(p, DPSHAPE[s.k].dm * (s.k === 3 ? 4 : 1.2) * DPDT, null, DPSHAPE[s.k].n);
          if (s.hp <= 0) killShape(s, p);
        }
      });
    }
    function canHit(b, key) {
      for (const e of b.h) if (e[0] === key) { if (S.t - e[1] < b.rh) return false; e[1] = S.t; return true; }
      b.h.push([key, S.t]);
      if (b.h.length > 8) b.h.shift();
      return true;
    }
    function bulletStep(b, dt) {
      b.life -= dt;
      if (b.k === 1) {
        const o = S.P[b.o];
        if (!o || !o.alive) { b.hp = 0; return; }
        const I = o.in;
        let tx, ty, sp = b.sp;
        if (I.f || I.f2) {
          const ax = o.x + Math.cos(I.a) * I.ad, ay = o.y + Math.sin(I.a) * I.ad;
          if (I.f2 && !I.f) { tx = o.x - (ax - o.x) * .5; ty = o.y - (ay - o.y) * .5; } else { tx = ax; ty = ay; }
        } else {
          const an = b.ph + S.t * .9;
          tx = o.x + Math.cos(an) * o.r * 3.2; ty = o.y + Math.sin(an) * o.r * 3.2;
        }
        const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
        const want = d < 90 ? d * 5 : sp;
        const k = Math.min(1, dt * 3.2);
        b.vx += (dx / d * Math.min(want, sp * 1.2) - b.vx) * k; b.vy += (dy / d * Math.min(want, sp * 1.2) - b.vy) * k;
        for (const q of S.bul) {
          if (q === b || q.k !== 1 || q.o !== b.o) continue;
          const qx = b.x - q.x, qy = b.y - q.y;
          if (Math.abs(qx) < b.r * 2 && Math.abs(qy) < b.r * 2) { const qd = Math.hypot(qx, qy) || 1; if (qd < b.r * 2) { b.x += qx / qd * (b.r * 2 - qd) * .25; b.y += qy / qd * (b.r * 2 - qd) * .25; } }
        }
      } else if (b.k === 2) {
        const dk = Math.exp(-dt * 2.6);
        b.vx *= dk; b.vy *= dk;
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.life <= 0 || b.x < -200 || b.y < -200 || b.x > DPW + 200 || b.y > DPW + 200) b.hp = 0;
    }
    function bulletHits(b) {
      if (b.hp <= 0) return;
      const owner = S.P[b.o];
      nearShapes(b.x, b.y, b.r + 170, s => {
        if (b.hp <= 0 || s.hp <= 0) return;
        const dx = s.x - b.x, dy = s.y - b.y, m = b.r + s.r * .86;
        if (dx * dx + dy * dy >= m * m) return;
        if (!canHit(b, s.id)) return;
        s.hp -= b.dmg; s.fl = .1;
        const mass = shMass(s);
        s.vx += b.vx * b.r * b.r * .02 / mass * (b.k === 1 ? .3 : 1); s.vy += b.vy * b.r * b.r * .02 / mass * (b.k === 1 ? .3 : 1);
        b.hp -= DPSHAPE[s.k].dm;
        if (s.hp <= 0) killShape(s, owner);
      });
      if (b.hp <= 0) return;
      for (const p of S.P) {
        if (!p.alive || p.team === b.tm) continue;
        const dx = p.x - b.x, dy = p.y - b.y, m = b.r + p.r;
        if (Math.abs(dx) > m || Math.abs(dy) > m || dx * dx + dy * dy >= m * m) continue;
        if (p.shield > 0) { if (b.k !== 2) b.hp = 0; continue; }
        if (b.k === 2) {
          const d = Math.hypot(dx, dy) || 1;
          p.x += dx / d * Math.min(m - d, 14) * .6; p.y += dy / d * Math.min(m - d, 14) * .6;
          p.vx *= .92; p.vy *= .92;
        }
        if (!canHit(b, p.id)) continue;
        hurtTank(p, b.dmg, owner);
        p.vx += b.vx * b.r * b.r * .0009 / (p.r * p.r / 2500); p.vy += b.vy * b.r * b.r * .0009 / (p.r * p.r / 2500);
        b.hp -= dpBodyDmg(p) * .7;
        if (b.hp <= 0) return;
      }
    }
    function bulletVsBullet() {
      const B = S.bul;
      for (let i = 0; i < B.length; i++) {
        const a = B[i]; if (a.hp <= 0) continue;
        for (let j = i + 1; j < B.length; j++) {
          const b = B[j];
          if (b.hp <= 0 || a.tm === b.tm) continue;
          const dx = a.x - b.x;
          const m = a.r + b.r;
          if (dx > m || dx < -m) continue;
          const dy = a.y - b.y;
          if (dy > m || dy < -m || dx * dx + dy * dy >= m * m) continue;
          const da = a.dmg, db = b.dmg;
          a.hp -= db; b.hp -= da;
          if (a.hp <= 0) break;
        }
      }
    }
    function respawnBots(dt) {
      for (const p of S.P) {
        if (p.alive || !p.bot) continue;
        p.rsT -= dt;
        if (p.rsT <= 0) spawn(p);
      }
    }
    function leaderboard() {
      const a = S.P.filter(p => p.alive).sort((x, y) => y.score - x.score).slice(0, 10);
      S.lb = a.map(p => [p.id, Math.round(p.score)]);
      S.tsc = [0, 0];
      if (S.mode === 'team') for (const p of S.P) if (p.alive) S.tsc[p.team] += p.score;
    }
    function finish() {
      S.over = true;
      const rows = S.P.map(p => [p.id, p.name, Math.round(Math.max(p.best, p.score)), p.kills, p.team]);
      rows.sort((a, b) => b[2] - a[2]);
      S.res = { rows: rows.slice(0, 8), all: rows, tsc: S.mode === 'team' ? [0, 1].map(t => rows.filter(r => r[4] === t).reduce((a, r) => a + r[2], 0)) : null };
      ev({ k: 'over' });
    }
    S.step = dt => {
      if (S.over) return;
      S.t += dt; S.tk++;
      gridBuild();
      for (const p of S.P) if (p.alive) tankStep(p, dt);
      for (const s of S.sh) shapeStep(s, dt);
      for (const b of S.bul) bulletStep(b, dt);
      gridBuild();
      tankVsTank();
      for (const p of S.P) if (p.alive) tankVsShape(p);
      for (const b of S.bul) bulletHits(b);
      bulletVsBullet();
      let w = 0;
      for (const b of S.bul) { if (b.hp > 0) S.bul[w++] = b; else if (b.k === 1) { const o = S.P[b.o]; if (o && o.nd > 0) o.nd--; } }
      S.bul.length = w;
      w = 0;
      for (const s of S.sh) { if (s.hp > 0) S.sh[w++] = s; else S.cnt[s.k]--; }
      S.sh.length = w;
      for (const p of S.P) if (p.alive) { p.x = clamp(p.x, p.r, DPW - p.r); p.y = clamp(p.y, p.r, DPW - p.r); }
      topUpShapes(dt);
      respawnBots(dt);
      S.lbT -= dt;
      if (S.lbT <= 0) { S.lbT = .5; leaderboard(); }
      if (S.tl > 0 && S.t >= S.tl) finish();
    };
    S.dump = () => ({
      t: S.t, tl: S.tl, mode: S.mode, nid: S.nid, skill: S.skill,
      P: S.P.map(p => ({ id: p.id, name: p.name, bot: p.bot, team: p.team, x: p.x, y: p.y, vx: p.vx, vy: p.vy, a: p.a, lv: p.lv, cid: p.cid, score: p.score, pts: p.pts, st: p.st, hp: p.hp, alive: p.alive, kills: p.kills, best: p.best, rsT: p.rsT, shield: p.shield, born: p.born })),
      sh: S.sh.map(s => [s.id, s.k, Math.round(s.x), Math.round(s.y), Math.round(s.a * 100) / 100, s.va, Math.round(s.vx * 10) / 10, Math.round(s.vy * 10) / 10, Math.round(s.hp), s.dx, s.dy])
    });
    S.restore = d => {
      S.t = d.t; S.nid = d.nid; S.tl = d.tl;
      d.P.forEach((o, i) => {
        const p = S.P[i]; if (!p) return;
        Object.assign(p, { name: o.name, bot: o.bot, team: o.team, x: o.x, y: o.y, vx: o.vx, vy: o.vy, a: o.a, lv: o.lv, score: o.score, pts: o.pts, st: o.st, alive: o.alive, kills: o.kills, best: o.best, rsT: o.rsT, shield: o.shield, born: o.born });
        p.r = dpRad(p.lv);
        applyCls(p, o.cid);
        p.mhp = dpMaxHp(p); p.hp = Math.min(o.hp, p.mhp);
        if (p.bot && p.alive) dpBotInit(S, p, rnd);
      });
      S.sh.length = 0; S.cnt = [0, 0, 0, 0];
      for (const a of d.sh) {
        const D = DPSHAPE[a[1]];
        S.sh.push({ id: a[0], k: a[1], x: a[2], y: a[3], a: a[4], va: a[5], vx: a[6], vy: a[7], dx: a[9], dy: a[10], hp: a[8], mhp: D.hp, r: D.r, fl: 0 });
        S.cnt[a[1]]++;
      }
      S.bul.length = 0;
      leaderboard();
    };
    S.respawnHuman = p => { if (!p.alive && !p.bot) spawn(p); };
    S.init = () => {
      const hs = cfg.humans || [];
      const nh = hs.length;
      hs.forEach((h, i) => { const p = S.mk(h.name, false, i % 2); p.pid = h.pid || null; });
      const used = new Set(hs.map(h => h.name));
      const n = Math.max(cfg.n || 20, nh);
      for (let i = nh; i < n; i++) {
        const c0 = S.P.filter(q => q.team === 0).length, c1 = S.P.filter(q => q.team === 1).length;
        S.mk(botName(used, rnd), true, c0 <= c1 ? 0 : 1);
      }
      S.n = n;
      seedShapes();
      for (const p of S.P) spawn(p);
      gridBuild();
      leaderboard();
    };
    return S;
  }

  function dpBotInit(S, p, rnd) {
    p.br = { tt: rnd() * .2, mode: 'farm', tg: null, tk: 0, sx: rnd() < .5 ? 1 : -1, sT: 0, build: DPBUILDS[(rnd() * DPBUILDS.length) | 0], agg: .35 + rnd() * .65, wx: DPW / 2, wy: DPW / 2, wT: 0, aimE: 0, aimT: 0, pref: rnd(), fleeT: 0 };
  }
  function dpBotTick(S, p, dt, rnd) {
    const B = p.br;
    if (!B) { dpBotInit(S, p, rnd); return; }
    const I = p.in, sk = p.bsk == null ? S.skill : p.bsk, C = DPCLS[p.ci];
    B.tt -= dt;
    if (B.tt <= 0) { B.tt = sk >= 3 ? .15 + rnd() * .1 : .14 + rnd() * .1 - sk * .03; dpBotThink(S, p, B, rnd, C); }
    const tg = B.tg;
    const ok = tg && (tg.alive === undefined ? tg.hp > 0 : tg.alive);
    const bsp = dpBulSpd(p), rng = bsp * 1.5 * (C.b.length && C.b[0].sp ? Math.max(C.b[0].sp, .8) : 1);
    let mx = 0, my = 0, f = 0;
    if (ok) {
      const dx = tg.x - p.x, dy = tg.y - p.y, d = Math.hypot(dx, dy) || 1;
      const tl = Math.min(1.3, d / (bsp * (C.dmax ? .55 : 1))) * (sk >= 3 ? 1 : .55 + .2 * sk);
      let ax = tg.x + (tg.vx || 0) * tl, ay = tg.y + (tg.vy || 0) * tl;
      B.aimT -= dt;
      if (B.aimT <= 0) { B.aimT = .3 + rnd() * .4; B.aimE = (rnd() - .5) * (.14 - sk * .04) * (1 + d / 1500); }
      const want = Math.atan2(ay - p.y, ax - p.x) + B.aimE;
      const turn = (7 + 5 * sk) * dt;
      I.a += clamp(adiff(I.a, want), -turn, turn);
      I.ad = d;
      const err = Math.abs(adiff(I.a, want));
      const within = d < (C.dmax ? 1500 : rng * .92);
      if (err < .1 + (tg.r || 50) / d * .7 && within) f = 1;
      if (C.au.length && !C.b.length) f = 0;
      const melee = C.body > 0;
      let dd = melee ? 0 : Math.min(rng * .45, 750);
      if (C.dmax) dd = 650;
      if (B.mode === 'flee') {
        mx = -dx / d; my = -dy / d;
      } else if (melee) {
        mx = dx / d; my = dy / d;
      } else {
        B.sT -= dt; if (B.sT <= 0) { B.sT = 1 + rnd() * 1.6; B.sx = -B.sx; }
        const ap = d > dd * 1.2 ? 1 : d < dd * .65 ? -1 : 0;
        mx = dx / d * ap + (-dy / d) * B.sx * .8; my = dy / d * ap + (dx / d) * B.sx * .8;
      }
    } else {
      const dx = B.wx - p.x, dy = B.wy - p.y, d = Math.hypot(dx, dy) || 1;
      mx = dx / d; my = dy / d;
      I.a += clamp(adiff(I.a, Math.atan2(my, mx)), -4 * dt, 4 * dt);
      I.ad = 500;
    }
    const m = 500;
    if (p.x < m) mx += (m - p.x) / m * 1.2; else if (p.x > DPW - m) mx -= (p.x - (DPW - m)) / m * 1.2;
    if (p.y < m) my += (m - p.y) / m * 1.2; else if (p.y > DPW - m) my -= (p.y - (DPW - m)) / m * 1.2;
    const L = Math.hypot(mx, my);
    if (L > 1) { mx /= L; my /= L; }
    I.mx = mx; I.my = my; I.f = f; I.f2 = 0;
  }
  function dpBotThink(S, p, B, rnd, C) {
    const sk = p.bsk == null ? S.skill : p.bsk;
    while (p.pts > 0) {
      let done = false;
      for (const i of B.build) if (p.st[i] < DPMAXPT) { S.setStat(p, i); done = true; break; }
      if (!done) break;
    }
    const opts = dpUpOpts(p.cid, p.lv);
    if (opts.length) {
      let id;
      if (p.cid === 'tank') id = B.pref < .12 ? 'smasher' : ['twin', 'sniper', 'machine', 'flank'][(B.pref * 40) % 4 | 0];
      else id = opts[(B.pref * 97 * (p.lv + 1)) % opts.length | 0];
      S.chooseCls(p, id);
      if (DPCLS[p.ci].body) B.build = [1, 2, 0, 7, 3, 4, 5, 6];
    }
    const fov = dpFov(p), sight = 1900 * fov;
    let foe = null, fd = 1e9;
    for (const q of S.P) {
      if (!q.alive || q.team === p.team || q.shield > 0) continue;
      if (q.lv < 8 && S.t - (q.born || 0) < (sk >= 2 ? 8 : 16) && !(p.hitBy === q.id && p.hitT >= q.born)) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d < sight && d < fd) { fd = d; foe = q; }
    }
    const lowHp = p.hp < p.mhp * .4;
    const strong = foe && foe.lv > p.lv + 9 && fd < 1500;
    if (foe && (lowHp || strong) && fd < 1500) { B.mode = 'flee'; B.tg = foe; B.fleeT = 2; return; }
    if (B.fleeT > 0) B.fleeT -= .16;
    if (lowHp && !foe) { B.mode = 'farm'; B.tg = null; B.wx = p.x; B.wy = p.y; return; }
    const fight = foe && (fd < 500 + 650 * B.agg || (B.mode === 'fight' && fd < 1300)) && foe.lv < p.lv * 1.2 + 3 && p.hp > p.mhp * .5;
    if (fight) { B.mode = 'fight'; B.tg = foe; return; }
    let best = null, bs = -1;
    S.nearShapes(p.x, p.y, 1500 * fov, s => {
      if (s.hp <= 0) return;
      const d = Math.hypot(s.x - p.x, s.y - p.y) + 60;
      const val = DPSHAPE[s.k].xp / DPSHAPE[s.k].hp;
      const sc = (val * 600 + DPSHAPE[s.k].xp * .02) / d * (s.k === 3 && p.lv < 25 ? .1 : 1);
      if (sc > bs) { bs = sc; best = s; }
    });
    if (best) { B.mode = 'farm'; B.tg = best; return; }
    B.mode = 'wander'; B.tg = null;
    B.wT -= .16;
    if (B.wT <= 0 || Math.hypot(B.wx - p.x, B.wy - p.y) < 300) {
      B.wT = 6 + rnd() * 6;
      const a = rnd() * TAU, d = 1500 + rnd() * 2500;
      B.wx = clamp(DPW / 2 + Math.cos(a) * d * (p.lv < 15 ? 1.1 : .8), 400, DPW - 400); B.wy = clamp(DPW / 2 + Math.sin(a) * d * (p.lv < 15 ? 1.1 : .8), 400, DPW - 400);
    }
  }

  const dpFmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'm' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : Math.round(n) + '';
  const DPTILE = ['#7fd6f2', '#f6a98b', '#b9a0f5', '#a4e87c', '#f5df78'];
  function dpTxt(c, s, x, y, sz, col, al, mw) {
    c.font = `800 ${sz}px Arial,Helvetica,sans-serif`; c.textAlign = al || 'left'; c.lineJoin = 'round';
    c.lineWidth = Math.max(2, sz * .22); c.strokeStyle = 'rgba(0,0,0,.72)';
    if (mw) { c.strokeText(s, x, y, mw); c.fillStyle = col || '#fff'; c.fillText(s, x, y, mw); } else { c.strokeText(s, x, y); c.fillStyle = col || '#fff'; c.fillText(s, x, y); }
  }
  const dpPoly = (c, x, y, r, n, a) => {
    c.beginPath();
    for (let i = 0; i < n; i++) { const t = a + i * TAU / n; if (i) c.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r); else c.moveTo(x + Math.cos(t) * r, y + Math.sin(t) * r); }
    c.closePath();
  };
  function dpBarrel(c, B, r, kick) {
    const L = B.l * r, w = B.w * r, e = B.w2 ? B.w2 * r : w;
    c.save(); c.translate(B.y * r - kick, B.x * r); c.rotate(B.a);
    c.beginPath();
    if (B.k === 't') { const m = L * .62; c.moveTo(0, -w / 2); c.lineTo(m, -w / 2); c.lineTo(m, -e / 2); c.lineTo(L, -e / 2); c.lineTo(L, e / 2); c.lineTo(m, e / 2); c.lineTo(m, w / 2); c.lineTo(0, w / 2); }
    else { c.moveTo(0, -w / 2); c.lineTo(L, -e / 2); c.lineTo(L, e / 2); c.lineTo(0, w / 2); }
    c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function dpTank(c, t, col, lw, tm) {
    const C = DPCLS[t.ci], r = t.r;
    c.save(); c.translate(t.x, t.y);
    if (t.sh) c.globalAlpha = .55 + .2 * Math.sin(tm * 18);
    c.lineWidth = lw; c.lineJoin = 'round';
    if (C.body) {
      c.save(); c.rotate(tm * 1.3);
      c.fillStyle = DPCOL.gun[0]; c.strokeStyle = DPCOL.gun[1];
      if (C.body === 2) {
        c.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * PI / 8, rr = i % 2 ? r * 1.02 : r * 1.55; if (i) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        c.closePath();
      } else dpPoly(c, 0, 0, r * 1.3, 6, 0);
      c.fill(); c.stroke(); c.restore();
    }
    c.rotate(t.a);
    c.fillStyle = DPCOL.gun[0]; c.strokeStyle = DPCOL.gun[1];
    const kick = (t.kk || 0) * r * .22;
    for (const B of C.b) dpBarrel(c, B, r, kick);
    c.fillStyle = col[0]; c.strokeStyle = col[1];
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.stroke();
    if (t.fl > 0) { c.fillStyle = 'rgba(255,70,70,.42)'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); }
    for (let i = 0; i < C.au.length; i++) {
      const A = C.au[i];
      c.save(); c.translate(A.x * r, A.y * r); c.rotate((t.aa && t.aa[i] != null ? t.aa[i] : t.a) - t.a);
      c.fillStyle = DPCOL.gun[0]; c.strokeStyle = DPCOL.gun[1];
      c.beginPath(); c.rect(0, -A.w * r * .5, A.l * r, A.w * r); c.fill(); c.stroke();
      c.beginPath(); c.arc(0, 0, r * .4, 0, TAU); c.fill(); c.stroke();
      c.restore();
    }
    if (C.au.length && !C.b.length && !C.body) { c.fillStyle = DPCOL.gun[0]; c.strokeStyle = DPCOL.gun[1]; }
    c.restore();
  }
  function dpShapeDraw(c, s, lw) {
    const D = DPSHAPE[s.k];
    c.save(); c.translate(s.x, s.y); c.rotate(s.a);
    dpPoly(c, 0, 0, D.r * 1.04, D.sides, -PI / 2);
    c.fillStyle = D.fill; c.strokeStyle = D.line; c.lineWidth = lw; c.lineJoin = 'round';
    c.fill(); c.stroke();
    if (s.k === 3) { dpPoly(c, 0, 0, D.r * .55, 5, -PI / 2); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(); }
    if (s.fl > 0) { dpPoly(c, 0, 0, D.r * 1.04, D.sides, -PI / 2); c.fillStyle = 'rgba(255,70,70,.4)'; c.fill(); }
    c.restore();
  }
  function dpHpBar(c, x, y, w, f, lw) {
    const h = Math.max(5, w * .09);
    c.fillStyle = 'rgba(30,30,30,.7)'; c.beginPath(); c.roundRect(x - w / 2 - lw, y - lw, w + lw * 2, h + lw * 2, h); c.fill();
    c.fillStyle = '#85e37d'; c.beginPath(); c.roundRect(x - w / 2, y, Math.max(h, w * f), h, h / 2); c.fill();
  }
  function dpIcon(c, cid, x, y, size, col, ang) {
    const ci = DPCI[cid], C = DPCLS[ci];
    let ml = 1.4;
    for (const B of C.b) ml = Math.max(ml, B.l + B.y);
    const r = Math.min(size * .26, size * .42 / ml);
    c.save(); c.translate(x, y);
    dpTank(c, { x: 0, y: 0, a: ang == null ? -PI / 2 : ang, r, ci, aa: null, kk: 0, fl: 0, sh: 0 }, col, Math.max(1.5, r * .12), 0);
    c.restore();
  }

  function dpRenderer(ctx, W0, H0, o) {
    const R = { W: W0, H: H0, sc: .5, zoom: 1, camx: null, camy: null, fx: [], msgs: [], touch: false, statRects: [], clsRects: [], mmRect: null, tm: 0 };
    R.resize = (w, h) => { R.W = w; R.H = h; };
    R.msg = (t, d = 3, col) => { R.msgs.push({ t, d, age: 0, col }); if (R.msgs.length > 3) R.msgs.shift(); };
    R.addFx = e => { R.fx.push(Object.assign({ age: 0, life: e.k === 'kill' ? .5 : .32 }, e)); if (R.fx.length > 60) R.fx.shift(); };
    R.update = dt => {
      R.tm += dt;
      for (const f of R.fx) f.age += dt;
      R.fx = R.fx.filter(f => f.age < f.life);
      for (const m of R.msgs) m.age += dt;
      R.msgs = R.msgs.filter(m => m.age < m.d);
    };
    const colOf = (team, V) => team === V.myTeam ? DPCOL.t0 : DPCOL.t1;
    R.draw = (c, V) => {
      const W = R.W, H = R.H, T = R.touch;
      const base = Math.sqrt(W * H) / (T ? 1450 : 1500);
      R.zoom = R.zoom + (V.fov - R.zoom) * (R.camx == null ? 1 : .06);
      const sc = R.sc = base / R.zoom;
      R.camx = V.cx; R.camy = V.cy;
      const cx = V.cx, cy = V.cy, hw = W / 2 / sc, hh = H / 2 / sc;
      c.fillStyle = DPCOL.out; c.fillRect(0, 0, W, H);
      c.save(); c.translate(W / 2, H / 2); c.scale(sc, sc); c.translate(-cx, -cy);
      const lw = Math.max(4, 1.7 / sc);
      c.fillStyle = DPCOL.bg; c.fillRect(0, 0, DPW, DPW);
      c.fillStyle = 'rgba(110,100,150,.1)'; c.beginPath(); c.arc(DPW / 2, DPW / 2, 1500, 0, TAU); c.fill();
      if (V.mode === 'team') {
        const mine = V.myTeam === 0;
        c.fillStyle = 'rgba(0,178,225,.16)'; c.fillRect(mine ? 0 : DPW - 1500, 0, 1500, DPW);
        c.fillStyle = 'rgba(241,78,84,.16)'; c.fillRect(mine ? DPW - 1500 : 0, 0, 1500, DPW);
      }
      c.strokeStyle = DPCOL.grid; c.lineWidth = Math.max(1, .95 / sc);
      c.beginPath();
      const gs = 50, x0 = Math.max(0, Math.floor((cx - hw) / gs) * gs), x1 = Math.min(DPW, cx + hw), y0 = Math.max(0, Math.floor((cy - hh) / gs) * gs), y1 = Math.min(DPW, cy + hh);
      for (let x = x0; x <= x1; x += gs) { c.moveTo(x, Math.max(0, cy - hh)); c.lineTo(x, y1); }
      for (let y = y0; y <= y1; y += gs) { c.moveTo(Math.max(0, cx - hw), y); c.lineTo(x1, y); }
      c.stroke();
      const vis = (x, y, r) => Math.abs(x - cx) < hw + r && Math.abs(y - cy) < hh + r;
      for (const s of V.Sh) {
        const r = DPSHAPE[s.k].r;
        if (!vis(s.x, s.y, r * 1.2)) continue;
        dpShapeDraw(c, s, lw);
      }
      for (const s of V.Sh) {
        if (s.hp >= .999 || !vis(s.x, s.y, 200)) continue;
        const r = DPSHAPE[s.k].r;
        dpHpBar(c, s.x, s.y + r * 1.25 + 10, r * 1.5, s.hp, lw * .6);
      }
      for (const b of V.B) {
        if (!vis(b.x, b.y, b.r * 2)) continue;
        const col = colOf(b.tm, V);
        c.fillStyle = col[0]; c.strokeStyle = col[1]; c.lineWidth = lw; c.lineJoin = 'round';
        if (b.k === 0) { c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.stroke(); }
        else if (b.k === 1) { dpPoly(c, b.x, b.y, b.r * 1.45, 3, Math.atan2(b.vy, b.vx)); c.fill(); c.stroke(); }
        else { dpPoly(c, b.x, b.y, b.r * 1.35, 3, b.id * 1.7 + R.tm * .6); c.fill(); c.stroke(); dpPoly(c, b.x, b.y, b.r * .6, 3, b.id * 1.7 + R.tm * .6 + PI); c.fillStyle = 'rgba(255,255,255,.18)'; c.fill(); }
      }
      for (const t of V.P) {
        if (t.mine || !vis(t.x, t.y, t.r * 3)) continue;
        dpTank(c, t, colOf(t.team, V), lw, R.tm);
      }
      for (const t of V.P) if (t.mine) dpTank(c, t, colOf(t.team, V), lw, R.tm);
      for (const t of V.P) {
        if (!vis(t.x, t.y, t.r * 3) || t.hp >= .999) continue;
        dpHpBar(c, t.x, t.y + t.r + 16 + t.r * .12, t.r * 2.1, t.hp, lw * .6);
      }
      for (const f of R.fx) {
        const k = f.age / f.life;
        c.globalAlpha = (1 - k) * .85;
        if (f.k === 'sd') {
          const D = DPSHAPE[f.sk];
          dpPoly(c, f.x, f.y, D.r * (1.04 + k * .55), D.sides, f.a - PI / 2 + k * .5);
          c.fillStyle = D.fill; c.strokeStyle = D.line; c.lineWidth = lw; c.fill(); c.stroke();
        } else {
          const col = f.own ? DPCOL.t0 : DPCOL.t1;
          c.fillStyle = col[0]; c.strokeStyle = col[1]; c.lineWidth = lw;
          c.beginPath(); c.arc(f.x, f.y, f.r * (1 + k * .9), 0, TAU); c.fill(); c.stroke();
        }
        c.globalAlpha = 1;
      }
      c.restore();
      const sx = x => (x - cx) * sc + W / 2, sy = y => (y - cy) * sc + H / 2;
      for (const t of V.P) {
        if (!t.name || !vis(t.x, t.y, t.r * 3)) continue;
        const sz = clamp(t.r * sc * .62, 11, 22);
        dpTxt(c, t.name, sx(t.x), sy(t.y) - t.r * sc - 8, sz, '#fff', 'center');
      }
    };
    const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
    function bar(c, x, y, w, h, f, col, label, sz) {
      c.fillStyle = 'rgba(25,25,25,.78)'; rr(c, x - 3, y - 3, w + 6, h + 6, h / 2 + 3); c.fill();
      c.fillStyle = 'rgba(95,95,95,.9)'; rr(c, x, y, w, h, h / 2); c.fill();
      if (f > 0) { c.fillStyle = col; rr(c, x, y, Math.max(h, w * Math.min(1, f)), h, h / 2); c.fill(); }
      if (label) dpTxt(c, label, x + w / 2, y + h / 2 + sz * .36, sz, '#fff', 'center', w - 10);
    }
    R.hud = (c, V) => {
      const W = R.W, H = R.H, T = R.touch, m = V.me;
      R.statRects = []; R.clsRects = []; R.mmRect = null;
      const lb = V.lb || [];
      const lw = T ? 134 : 196, lx = W - lw - (T ? 6 : 12), ly = T ? 6 : 12, rows = T ? 5 : 10, rh = T ? 17 : 21;
      c.fillStyle = 'rgba(20,20,20,.18)'; rr(c, lx - 6, ly - 4, lw + 12, 30 + Math.min(rows, Math.max(1, lb.length)) * (rh + 3), 8); c.fill();
      dpTxt(c, 'Scoreboard', lx + lw / 2, ly + 17, T ? 13 : 17, '#fff', 'center');
      const top = lb.length ? Math.max(1, lb[0][1]) : 1;
      let shown = false;
      for (let i = 0; i < rows; i++) {
        const e = lb[i]; if (!e) break;
        const y = ly + 26 + i * (rh + 3), mine = e[0] === V.me.id;
        if (mine) shown = true;
        const tc = V.mode === 'team' ? (V.teamOf(e[0]) === V.myTeam ? DPCOL.t0[0] : DPCOL.t1[0]) : '#85e37d';
        c.fillStyle = 'rgba(25,25,25,.7)'; rr(c, lx - 2, y - 2, lw + 4, rh + 4, 5); c.fill();
        c.fillStyle = 'rgba(90,90,90,.9)'; rr(c, lx, y, lw, rh, 4); c.fill();
        c.fillStyle = tc; rr(c, lx, y, Math.max(8, lw * e[1] / top), rh, 4); c.fill();
        if (mine) { c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, lx - 1, y - 1, lw + 2, rh + 2, 5); c.stroke(); }
        dpTxt(c, V.nameOf(e[0]) + ' - ' + dpFmt(e[1]), lx + lw / 2, y + rh / 2 + (T ? 4 : 5), T ? 10 : 12, '#fff', 'center', lw - 8);
      }
      if (V.mode === 'team' || V.left != null) {
        const parts = [];
        if (V.mode === 'team') parts.push([DPCOL.t0[0], dpFmt(V.tsc[V.myTeam])], [DPCOL.t1[0], dpFmt(V.tsc[1 - V.myTeam])]);
        const tx = W / 2, ty = T ? 46 : 52;
        if (parts.length) {
          const bw = T ? 150 : 220, bx = tx - bw / 2, a = V.tsc[V.myTeam], b = V.tsc[1 - V.myTeam], f = a + b > 0 ? a / (a + b) : .5;
          c.fillStyle = 'rgba(25,25,25,.78)'; rr(c, bx - 3, ty - 3, bw + 6, 20, 10); c.fill();
          c.fillStyle = DPCOL.t1[0]; rr(c, bx, ty, bw, 14, 7); c.fill();
          c.fillStyle = DPCOL.t0[0]; rr(c, bx, ty, Math.max(14, bw * f), 14, 7); c.fill();
          dpTxt(c, dpFmt(a), bx + 8, ty + 12, 11, '#fff', 'left'); dpTxt(c, dpFmt(b), bx + bw - 8, ty + 12, 11, '#fff', 'right');
        }
        if (V.left != null) dpTxt(c, fmtTime(V.left), tx, ty + (parts.length ? 36 : 14), T ? 13 : 16, '#fff', 'center');
      }
      const ms = T ? 78 : 118, mx = T ? 6 : W - ms - 12, my = T ? 6 : H - ms - 12;
      c.fillStyle = 'rgba(25,25,25,.75)'; rr(c, mx - 3, my - 3, ms + 6, ms + 6, 5); c.fill();
      c.fillStyle = '#c2c2c2'; c.fillRect(mx, my, ms, ms);
      if (V.mode === 'team') {
        const mine = V.myTeam === 0, bw = ms * 1500 / DPW;
        c.fillStyle = 'rgba(0,178,225,.35)'; c.fillRect(mine ? mx : mx + ms - bw, my, bw, ms);
        c.fillStyle = 'rgba(241,78,84,.35)'; c.fillRect(mine ? mx + ms - bw : mx, my, bw, ms);
      }
      c.fillStyle = 'rgba(110,100,150,.18)'; c.beginPath(); c.arc(mx + ms / 2, my + ms / 2, ms * 1500 / DPW, 0, TAU); c.fill();
      for (const t of V.P) {
        if (t.mine || t.team !== V.myTeam || V.mode !== 'team') continue;
        c.fillStyle = DPCOL.t0[0]; c.beginPath(); c.arc(mx + t.x / DPW * ms, my + t.y / DPW * ms, 2.5, 0, TAU); c.fill();
      }
      if (!V.dead) {
        const px = mx + clamp(V.cx / DPW, 0, 1) * ms, py = my + clamp(V.cy / DPW, 0, 1) * ms;
        c.fillStyle = '#00b2e1'; c.strokeStyle = '#003e55'; c.lineWidth = 2;
        c.save(); c.translate(px, py); c.rotate(m.a);
        c.beginPath(); c.moveTo(6, 0); c.lineTo(-4, 4); c.lineTo(-4, -4); c.closePath(); c.fill(); c.stroke(); c.restore();
      }
      if (V.dead) return;
      const lv = m.lv, sc = m.score;
      const lo = DPLV[lv], hi = DPLV[Math.min(DPMAXLV, lv + 1)];
      const lf = lv >= DPMAXLV ? 1 : (sc - lo) / Math.max(1, hi - lo);
      const cn = DPCLS[DPCI[m.cid]].name;
      if (T) {
        dpTxt(c, V.myName, W / 2, H - 52, 15, '#fff', 'center', 150);
        bar(c, 14, H - 44, W - 28, 12, V.topScore ? sc / V.topScore : 1, '#f2d44a', 'Score ' + dpFmt(sc), 10);
        bar(c, 14, H - 26, W - 28, 14, lf, '#85e37d', 'Lvl ' + lv + ' ' + cn, 11);
      } else {
        dpTxt(c, V.myName, W / 2, H - 80, 26, '#fff', 'center', 300);
        bar(c, W / 2 - 120, H - 70, 240, 20, V.topScore ? sc / V.topScore : 1, '#f2d44a', 'Score: ' + dpFmt(sc), 14);
        bar(c, W / 2 - 160, H - 40, 320, 24, lf, '#85e37d', 'Lvl ' + lv + ' ' + cn, 16);
      }
      const pts = m.pts;
      const sw = T ? (pts > 0 ? 128 : 56) : 208, sh = T ? 20 : 21, gap = T ? 3 : 5;
      const sx0 = T ? 6 : 12, sy0 = T ? Math.round(H * .27) : H - 24 - 8 * (sh + gap) - 6;
      if (pts > 0 || !T) dpTxt(c, pts > 0 ? 'x' + pts : 'Upgrades', sx0 + 2, sy0 - 6, T ? 13 : 14, pts > 0 ? '#ffe869' : '#fff', 'left');
      for (let i = 0; i < 8; i++) {
        const y = sy0 + i * (sh + gap), v = m.st[i], act = pts > 0 && v < DPMAXPT;
        c.fillStyle = 'rgba(25,25,25,.78)'; rr(c, sx0 - 3, y - 3, sw + 6, sh + 6, 6); c.fill();
        c.fillStyle = 'rgba(95,95,95,.9)'; rr(c, sx0, y, sw, sh, 4); c.fill();
        const seg = sw / DPMAXPT;
        for (let k = 0; k < DPMAXPT; k++) {
          c.fillStyle = k < v ? DPSCOL[i] : 'rgba(0,0,0,.18)';
          c.fillRect(sx0 + k * seg + 1.5, y + 2, seg - 3, sh - 4);
        }
        if (!T || pts > 0) dpTxt(c, DPSTAT[i], sx0 + 8, y + sh / 2 + 4, T ? 10 : 12, '#fff', 'left', sw - 40);
        if (!T) dpTxt(c, '[' + (i + 1) + ']', sx0 + sw - 6, y + sh / 2 + 4, 11, 'rgba(255,255,255,.8)', 'right');
        if (act) {
          c.strokeStyle = DPSCOL[i]; c.lineWidth = 2.5; rr(c, sx0 - 1, y - 1, sw + 2, sh + 2, 5); c.stroke();
          c.fillStyle = DPSCOL[i]; c.beginPath(); c.arc(sx0 + sw + (T ? 12 : 17), y + sh / 2, T ? 9 : 10, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2; c.stroke();
          dpTxt(c, '+', sx0 + sw + (T ? 12 : 17), y + sh / 2 + 5, 16, '#fff', 'center');
          R.statRects.push({ x: sx0 - 4, y: y - 3, w: sw + (T ? 28 : 38), h: sh + 6, i });
        }
      }
      const opts = dpUpOpts(m.cid, lv);
      if (opts.length) {
        const ts = T ? 56 : 76, g = T ? 6 : 8;
        opts.forEach((cid, i) => {
          let x, y;
          if (T) { x = W - ts - 6; y = 142 + i * (ts + g); } else { x = 12 + (i % 2) * (ts + g); y = 12 + Math.floor(i / 2) * (ts + g); }
          c.fillStyle = 'rgba(25,25,25,.78)'; rr(c, x - 3, y - 3, ts + 6, ts + 6, 8); c.fill();
          c.fillStyle = DPTILE[i % DPTILE.length]; rr(c, x, y, ts, ts, 6); c.fill();
          dpIcon(c, cid, x + ts / 2, y + ts / 2 - (T ? 3 : 4), ts, DPCOL.t0);
          dpTxt(c, DPCLS[DPCI[cid]].name, x + ts / 2, y + ts - 5, T ? 9 : 11, '#fff', 'center', ts - 4);
          R.clsRects.push({ x, y, w: ts, h: ts, cid });
        });
        if (!T) dpTxt(c, 'Choose a class', 12, 12 + Math.ceil(opts.length / 2) * (ts + g) + 14, 13, '#ffe869', 'left');
      }
      R.msgs.forEach((mm, i) => {
        c.globalAlpha = clamp(Math.min(mm.age / .2, (mm.d - mm.age) / .5), 0, 1);
        dpTxt(c, mm.t, W / 2, (T ? 112 : 122) + i * (T ? 18 : 24), T ? 12 : 17, mm.col || '#fff', 'center', T ? 190 : 500);
        c.globalAlpha = 1;
      });
    };
    return R;
  }

  const DP_ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="32" y="26" width="26" height="12" rx="1"/><circle cx="26" cy="32" r="14"/><path d="M8 10l8 5-3 8-8-2z"/><circle cx="54" cy="52" r="5"/></svg>';
  const DP_COVER = '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="300" fill="#cdcdcd"/><g stroke="#00000020" stroke-width="2"><path d="M0 25h400M0 75h400M0 125h400M0 175h400M0 225h400M0 275h400M25 0v300M75 0v300M125 0v300M175 0v300M225 0v300M275 0v300M325 0v300M375 0v300"/></g><g stroke-width="5" stroke-linejoin="round"><rect x="95" y="168" width="14" height="14" fill="#ffe869" stroke="#bfae4e" transform="rotate(20 102 175)"/><polygon points="330,60 352,98 308,98" fill="#fc7677" stroke="#bd5a5a"/><polygon points="62,76 82,62 102,76 94,98 70,98" fill="#768dfc" stroke="#5a6abd"/><polygon points="340,230 348,244 332,244" fill="#fc7677" stroke="#bd5a5a"/></g><g transform="translate(160 150) rotate(-15)" stroke-width="5" stroke-linejoin="round"><rect x="0" y="-15" width="86" height="30" fill="#999" stroke="#727272"/><rect x="62" y="-15" width="24" height="30" fill="#999" stroke="#727272"/><circle r="40" fill="#00b2e1" stroke="#0083a8"/></g><g transform="translate(300 215) rotate(200)" stroke-width="5" stroke-linejoin="round"><rect x="0" y="-9" width="50" height="18" fill="#999" stroke="#727272"/><circle r="26" fill="#f14e54" stroke="#b2373b"/></g><g fill="#00b2e1" stroke="#0083a8" stroke-width="3"><circle cx="262" cy="130" r="5"/><circle cx="244" cy="136" r="5"/><circle cx="226" cy="141" r="5"/></g></svg>';
  const DP_CSS = baseCss('diep', '#00b2e1', '#00506a') + `
.gm-diep .io-wrap{background:#cdcdcd}
.gm-diep .io-wrap .g-canvas{background:#cdcdcd}
.gm-diep .io-ui.io-menu{background:radial-gradient(ellipse at 50% 40%,rgba(10,18,28,.55),rgba(5,9,14,.88))}
.gm-diep .io-logo{text-transform:lowercase;letter-spacing:.01em;color:#fff;text-shadow:0 4px 0 #00506a,0 0 22px rgba(0,178,225,.45)}
.gm-diep .io-logo i{font-style:normal;color:#00b2e1}
.gm-diep .io-hint kbd{color:#fff}
.gm-diep .io-btn.go{background:#2eb872}
.gm-diep .io-btn.big{background:#00a0cc}
.gm-diep .io-btn.alt{background:#4a5360}
.gm-diep .io-top{right:auto;left:50%;transform:translateX(-50%)}
.gm-diep .io-list{width:min(440px,100%);display:grid;gap:4px;text-align:left}
.gm-diep .io-list div{display:flex;justify-content:space-between;gap:8px;background:rgba(255,255,255,.08);padding:5px 10px;border-radius:6px;font-size:13px}
.gm-diep .io-list div.me{background:rgba(0,178,225,.3)}
.gm-diep .io-list div.t1{box-shadow:inset 3px 0 #f14e54}
.gm-diep .io-list div.t0{box-shadow:inset 3px 0 #00b2e1}`;

  const DPENG = {};
  function dpMount(root, api) {
    const sh = ioShell(root, api, { dw: 880, dh: 560, tw: 400, th: 640 });
    const { canvas, ctx, coarse } = sh;
    const AU = makeAudio(api);
    const saved = Object.assign({ nick: '', mode: 'ffa', n: 20, skill: 1, tl: 0, otl: 600 }, api.load() || {});
    let S = null, R = null, role = null, st = 'menu', me = 0, acc = 0, menuOpen = false, overShown = false, deathT = 0, tNow = 0, submitted = false, autoF = false, lastOpt = 0, runBest = 0;
    const G = { hooked: false, players: [], bots: false, size: 0, byPid: new Map(), evBuf: [], eid: 0, sendT: 0, saveT: 0, hum: [], mode: 'ffa', tl: 0 };
    let GS = null;
    const keys = new Set();
    const inp = { mx: 0, my: 0, a: 0, f: 0, f2: 0, ad: 400 };
    const ptr = { x: sh.W / 2 + 100, y: sh.H / 2, down: false, rdown: false };
    const touches = new Map();
    const tctl = { move: null, aim: null };
    let lastSent = '', seq = 0, sendAcc = 0, shootT = 0, hurtT = 0, lastHp = 0;
    const hist = [];

    const SND = {
      shoot: v => { AU.noise(.3 * v, .06, 2600, 700, 1.2); AU.tone(260, 110, .05, .1 * v, 'square'); },
      pop: v => { AU.noise(.4 * v, .14, 1800, 300, 1.5); },
      hit: v => { AU.tone(200, 90, .08, .22 * v, 'triangle'); },
      lvl: v => { [523, 659, 784].forEach((f, i) => AU.tone(f, f * 1.02, .12, .2, 'triangle', i * .07)); },
      kill: v => { AU.tone(380, 760, .12, .22 * v, 'square'); },
      die: v => { AU.tone(300, 70, .5, .3, 'sawtooth'); AU.noise(.6, .4, 900, 120, .8); },
      win: v => { [523, 659, 784, 1047].forEach((f, i) => AU.tone(f, f, .2, .25, 'triangle', i * .14)); },
      up: v => { AU.tone(500, 800, .07, .16, 'triangle'); },
      tap: v => { AU.tone(700, 500, .04, .12, 'square'); }
    };
    const snd = (k, x, y, v = 1) => {
      if (api.muted || st === 'menu') return;
      let vol = v;
      if (x != null && R && R.camx != null) vol = v * clamp(1 - Math.hypot(x - R.camx, y - R.camy) / 1700, 0, 1) ** 1.3;
      if (vol < .03) return;
      try { SND[k](vol); } catch (e) {}
    };
    api.on(window, 'pointerdown', () => { try { AU.noise(0, .01, 100, 100); } catch (e) {} }, { once: true });

    const meId = () => role === 'guest' ? GS.me : me;
    const nameOf = id => (S ? S.P[id] && S.P[id].name : GS && GS.names[id]) || '?';
    const teamOf = id => (S ? S.P[id] && S.P[id].team : GS && GS.teams[id]);
    const myTeam = () => S ? S.P[me].team : GS.teams[GS.me];
    const modeNow = () => S ? S.mode : GS ? GS.mode : 'ffa';

    function onEv(e) {
      if (!R) return;
      const pid = meId();
      switch (e.k) {
        case 'sd': R.addFx({ k: 'sd', x: e.x, y: e.y, sk: e.sk, a: (e.a || 0) / 100 }); snd('pop', e.x, e.y, .7); break;
        case 'kill': {
          const t = teamOf(e.v);
          R.addFx({ k: 'kill', x: e.x, y: e.y, r: dpRad(e.lv || 1), own: t === myTeam() });
          snd('pop', e.x, e.y, 1);
          if (e.b === pid && e.v !== pid) { R.msg(`You killed ${nameOf(e.v)}`, 3.5, '#9cf59a'); snd('kill', null, null, .9); }
          else if (e.v === pid) { R.msg(e.b >= 0 ? `Killed by ${nameOf(e.b)}` : 'You died', 3, '#ff9b9b'); snd('die', null, null, 1); }
          break;
        }
        case 'lv': if (e.id === pid) { snd('lvl', null, null, .7); } break;
        case 'over': break;
      }
    }

    function newSim(humans, o, restore) {
      S = DpSim({ mode: o.mode, n: o.n, humans, tl: o.tl, skill: o.skill });
      S.init();
      R = dpRenderer(ctx, sh.W, sh.H, {});
      R.touch = coarse; R.resize(sh.W, sh.H);
      acc = 0; overShown = false; deathT = 0; submitted = false; runBest = 0;
    }
    function startSolo() {
      role = 'solo'; G.byPid.clear();
      newSim([{ name: (saved.nick || 'You').slice(0, 16), pid: null }], { mode: saved.mode, n: +saved.n, tl: +saved.tl, skill: +saved.skill });
      me = 0; beginPlay();
    }
    function beginPlay() {
      st = 'play'; sh.hide(); sh.top.hidden = false; menuOpen = false;
      sh.canvas.focus && sh.canvas.focus();
      keys.clear(); touches.clear(); tctl.move = tctl.aim = null; autoF = false; lastOpt = 0; lastHp = 0;
      if (R) { R.camx = null; R.fx.length = 0; R.msgs.length = 0; }
      api.score(0); api.label && api.label('Score');
      const mode = modeNow();
      if (R) R.msg(mode === 'team' ? 'Team deathmatch: red vs blue' : role === 'guest' ? 'Free for all' : 'Free for all: ' + S.P.length + ' tanks', 4);
    }
    const submitRun = () => { if (!submitted && runBest > 0) { submitted = true; try { api.submit(Math.round(runBest)); } catch (e) {} } };

    function menuHtml() {
      const hint = coarse ? 'Left stick moves, right stick aims and fires. Tap the green + to upgrade and tap a class tile at levels 15, 30 and 45.' : '<kbd>WASD</kbd> move · mouse aim · click or <kbd>Space</kbd> fire · <kbd>1-8</kbd> upgrade · <kbd>E</kbd> auto fire · right click repel drones · click a class tile at lv 15 / 30 / 45';
      return `<div class="io-logo">diep<i>.io</i></div><div class="io-sub">Shoot shapes, level up to <b>45</b>, evolve your tank and become the biggest on the scoreboard.</div>
<input class="io-nick" maxlength="16" placeholder="Nickname" value="${esc(saved.nick || '')}" data-nick>
<div class="io-row"><span class="io-lab">Mode</span>${segHtml('mode', [['ffa', 'Free for all'], ['team', '2 Teams']], saved.mode)}</div>
<div class="io-row"><span class="io-lab">Tanks</span>${segHtml('n', [[10, '10'], [20, '20'], [30, '30']], saved.n)}<span class="io-lab">Bots</span>${segHtml('skill', [[0, 'Easy'], [1, 'Normal'], [2, 'Hard'], [3, 'Hardest']], saved.skill)}</div>
<div class="io-row"><span class="io-lab">Match</span>${segHtml('tl', [[0, 'Endless'], [300, '5 min'], [600, '10 min']], saved.tl)}</div>
<div class="io-row">${ioBtn('play', 'Play vs bots', 'big go')}${ioBtn('online', 'Play online', 'big')}</div><div class="io-hint">${hint}</div>`;
    }
    function showMenu() {
      submitRun();
      st = 'menu'; role = null; S = null; GS = null; R = null; sh.top.hidden = true; menuOpen = false;
      G.byPid.clear();
      sh.show(menuHtml(), a => {
        const nk = sh.ui.querySelector('[data-nick]');
        if (nk) { saved.nick = nk.value.trim().slice(0, 16); api.save(saved); }
        if (a === 'play') startSolo(); else if (a === 'online') goOnline();
      });
      bindSeg(sh.ui, (k, v) => { saved[k] = k === 'mode' ? v : +v; api.save(saved); });
    }

    const mineRec = () => role === 'guest' ? GS.meb : S && S.P[me];
    function fmtAlive(s) { return fmtTime(s); }
    function showDeath() {
      if (st !== 'play') return;
      st = 'dead';
      const p = mineRec();
      const by = role === 'guest' ? p.byN : S.P[me].byN;
      const b = [ioBtn('respawn', role === 'solo' ? 'Play again' : 'Respawn', 'go')];
      if (role === 'solo') b.push(ioBtn('menu', 'Menu', 'alt')); else b.push(ioBtn('leave', 'Leave', 'alt'));
      runBest = Math.max(runBest, p.best || p.score || 0);
      sh.show(`<div class="io-kick">Eliminated</div><div class="io-title">${by ? 'Killed by ' + esc(by) : 'You died'}</div>${ioStats([['Score', dpFmt(p.best || p.score)], ['Level', p.lv], ['Kills', p.kills], ['Alive', fmtAlive(role === 'guest' ? p.ta : S.P[me].tAlive)]])}<div class="io-row">${b.join('')}</div>`, endHandler, 'io-ui io-panel');
      snd('die', null, null, .5);
      submitRun();
    }
    function respawn() {
      if (role === 'guest') { api.net.send({ t: 'rs' }); GS.rsWait = tNow + 3000; if (GS.meb) GS.meb.alive = false; }
      else S.respawnHuman(S.P[me]);
      st = 'play'; deathT = 0; submitted = false; runBest = 0; sh.hide(); R.camx = null;
    }
    function showOver(res) {
      if (overShown) return;
      overShown = true; st = 'over';
      const rows = res.rows, mid = meId();
      const mr = res.all.find(r => r[0] === mid);
      let head;
      const tm = modeNow() === 'team';
      let win = false;
      if (tm && res.tsc) { const t = res.tsc[0] === res.tsc[1] ? -1 : res.tsc[0] > res.tsc[1] ? 0 : 1; win = t === myTeam(); head = t < 0 ? 'Draw' : (win ? 'Your team wins' : (t === 0 ? 'Blue' : 'Red') + ' team wins'); }
      else { win = rows[0] && rows[0][0] === mid; head = win ? 'You win!' : esc(rows[0] ? rows[0][1] : '') + ' wins'; }
      const list = `<div class="io-list">${rows.map((r, i) => `<div class="${r[0] === mid ? 'me ' : ''}${tm ? 't' + (r[4] === myTeam() ? 0 : 1) : ''}"><span>#${i + 1} ${esc(r[1])}</span><span>${dpFmt(r[2])} · ${r[3]} kills</span></div>`).join('')}</div>`;
      const b = [];
      if (role === 'solo') { b.push(ioBtn('again', 'Play again', 'go')); b.push(ioBtn('menu', 'Menu', 'alt')); }
      else if (role === 'host') { b.push(ioBtn('rematch', 'Rematch', 'go')); b.push(ioBtn('lobby', 'Back to lobby', 'alt')); b.push(ioBtn('leave', 'Leave', 'alt')); }
      else { b.push(ioBtn('leave', 'Leave', 'alt')); }
      const note = role === 'guest' ? '<div class="io-hint">Waiting for the host to start a rematch.</div>' : '';
      sh.show(`<div class="io-kick">Match over</div><div class="io-title">${head}</div>${ioStats([['Your score', dpFmt(mr ? mr[2] : 0)], ['Kills', mr ? mr[3] : 0], ['Rank', '#' + (res.all.findIndex(r => r[0] === mid) + 1)]])}${list}<div class="io-row">${b.join('')}</div>${note}`, endHandler, 'io-ui io-panel');
      snd(win ? 'win' : 'die', null, null, 1);
      if (mr) runBest = Math.max(runBest, mr[2]);
      submitRun();
      if (role === 'host') ioSaveSet('diep', null);
    }
    function endHandler(a) {
      if (a === 'respawn') { respawn(); return; }
      if (a === 'again') { startSolo(); return; }
      if (a === 'menu') { showMenu(); return; }
      if (a === 'lobby') { goOnline(); return; }
      if (a === 'rematch') { hostStart(null); return; }
      if (a === 'leave') leaveOnline();
    }
    function inGameMenu() {
      if (st !== 'play' && st !== 'dead') return;
      menuOpen = true;
      sh.show(`<div class="io-kick">Paused</div><div class="io-title">Menu</div><div class="io-row">${ioBtn('resume', 'Resume', 'go')}${ioBtn('quit', role === 'solo' ? 'Quit to menu' : 'Leave game', 'alt')}</div>`, a => {
        menuOpen = false; sh.hide();
        if (a === 'quit') { if (role === 'solo') showMenu(); else leaveOnline(); }
        else if (st === 'dead') showDeathAgain();
      }, 'io-ui io-panel');
    }
    function showDeathAgain() { st = 'play'; showDeath(); }
    sh.onTop = () => { if (menuOpen) { menuOpen = false; sh.hide(); if (st === 'dead') showDeathAgain(); } else inGameMenu(); };

    function doStat(i) {
      if (st !== 'play') return;
      if (role === 'guest') {
        const m = GS.meb;
        if (!m || !m.alive || m.pts <= 0 || m.st[i] >= DPMAXPT) return;
        m.st = m.st.slice(); m.st[i]++; m.pts--;
        api.net.send({ t: 'st', i }); snd('up', null, null, 1);
      } else if (S.setStat(S.P[me], i)) snd('up', null, null, 1);
    }
    function doCls(cid) {
      if (st !== 'play') return;
      if (role === 'guest') { api.net.send({ t: 'cl', c: cid }); snd('lvl', null, null, .6); const m = GS.meb; if (m) m.cid = cid; }
      else if (S.chooseCls(S.P[me], cid)) snd('lvl', null, null, .6);
    }

    function readInput() {
      let mx = 0, my = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) my -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) my += 1;
      const m = Math.hypot(mx, my) || 1;
      mx /= m; my /= m;
      let f = ptr.down || keys.has('Space') || autoF ? 1 : 0, f2 = ptr.rdown || keys.has('ShiftLeft') ? 1 : 0;
      const sc = R && R.sc || .5;
      let a = Math.atan2(ptr.y - sh.H / 2, ptr.x - sh.W / 2), ad = Math.hypot(ptr.x - sh.W / 2, ptr.y - sh.H / 2) / sc;
      if (tctl.move) { const t = tctl.move, dx = t.x - t.ox, dy = t.y - t.oy, d = Math.hypot(dx, dy), k = Math.min(1, d / 46); if (d > 6) { mx = dx / d * k; my = dy / d * k; } else mx = my = 0; }
      if (tctl.aim) { const t = tctl.aim, dx = t.x - t.ox, dy = t.y - t.oy, d = Math.hypot(dx, dy); if (d > 10) { a = Math.atan2(dy, dx); ad = 150 + Math.min(1, d / 56) * 1100; t.lastA = a; } else if (t.lastA != null) a = t.lastA; f = d > 36 || autoF ? 1 : 0; }
      inp.mx = mx; inp.my = my; inp.a = a; inp.f = f; inp.f2 = f2; inp.ad = clamp(ad, 40, 3000);
    }

    function pointerHud(x, y) {
      if (!R || st !== 'play') return false;
      const hit = r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
      for (const r of R.clsRects) if (hit(r)) { doCls(r.cid); return true; }
      for (const r of R.statRects) if (hit(r)) { doStat(r.i); return true; }
      return false;
    }
    const cvXY = e => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * sh.W / r.width, y: (e.clientY - r.top) * sh.H / r.height }; };
    api.on(canvas, 'contextmenu', e => e.preventDefault());
    api.on(canvas, 'pointerdown', e => {
      if (st !== 'play' && st !== 'dead') return;
      if (sh.shown()) return;
      const p = cvXY(e);
      ptr.x = p.x; ptr.y = p.y;
      try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
      if (e.pointerType !== 'touch' && e.button === 2) { ptr.rdown = true; e.preventDefault(); return; }
      if (pointerHud(p.x, p.y)) { e.preventDefault(); return; }
      if (e.pointerType === 'touch') {
        const t = { id: e.pointerId, x: p.x, y: p.y, ox: p.x, oy: p.y };
        if (p.x < sh.W / 2) { if (!tctl.move) tctl.move = t; } else if (!tctl.aim) tctl.aim = t;
        touches.set(e.pointerId, t);
      } else if (e.button === 0) ptr.down = true;
      e.preventDefault();
    });
    api.on(canvas, 'pointermove', e => {
      const p = cvXY(e);
      if (e.pointerType !== 'touch') { ptr.x = p.x; ptr.y = p.y; return; }
      const t = touches.get(e.pointerId);
      if (t) { t.x = p.x; t.y = p.y; }
    });
    const pup = e => {
      if (e.pointerType !== 'touch') { if (e.button === 2) ptr.rdown = false; else ptr.down = false; }
      const t = touches.get(e.pointerId);
      if (t) { touches.delete(e.pointerId); if (tctl.move === t) tctl.move = null; if (tctl.aim === t) tctl.aim = null; }
    };
    api.on(canvas, 'pointerup', pup);
    api.on(canvas, 'pointercancel', pup);
    api.on(window, 'blur', () => { keys.clear(); ptr.down = false; ptr.rdown = false; });
    api.on(window, 'keyup', e => keys.delete(e.code));
    api.on(window, 'keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (st !== 'play') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const c = e.code;
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft'].includes(c)) { keys.add(c); e.preventDefault(); return; }
      if (e.repeat) return;
      if (c >= 'Digit1' && c <= 'Digit8') doStat(+c.slice(5) - 1);
      else if (c === 'KeyE') { autoF = !autoF; R.msg(autoF ? 'Auto fire on' : 'Auto fire off', 1.5); }
    });

    function viewFocus() {
      const mp = S.P[me];
      if (mp.alive) return mp;
      const k = mp.by >= 0 ? S.P[mp.by] : null;
      if (k && k.alive) return k;
      for (const e of S.lb) { const q = S.P[e[0]]; if (q && q.alive) return q; }
      return mp;
    }
    function buildViewLocal(a) {
      const mp = S.P[me], fp = viewFocus(), alive = mp.alive;
      const P = [];
      for (const p of S.P) {
        if (!p.alive) continue;
        const own = p === mp;
        const x = clamp(p.x + p.vx * a, p.r, DPW - p.r), y = clamp(p.y + p.vy * a, p.r, DPW - p.r);
        P.push({ id: p.id, x, y, a: own ? inp.a : p.a, r: p.r, ci: p.ci, team: p.team, name: p.name, hp: p.hp / p.mhp, sh: p.shield > 0 ? 1 : 0, fl: p.fl, kk: p.kk, aa: p.aa, mine: own });
      }
      const fr = P.find(r => r.id === fp.id);
      const cx = fr ? fr.x : fp.x, cy = fr ? fr.y : fp.y;
      const fov = dpFov(fp), ri = 2300 * fov;
      const B = [];
      for (const b of S.bul) { if (Math.abs(b.x - cx) > ri || Math.abs(b.y - cy) > ri) continue; B.push({ id: b.id, x: b.x + b.vx * a, y: b.y + b.vy * a, r: b.r, k: b.k, tm: b.tm, vx: b.vx, vy: b.vy }); }
      const Sh = [];
      for (const s of S.sh) { if (Math.abs(s.x - cx) > ri || Math.abs(s.y - cy) > ri) continue; Sh.push({ id: s.id, k: s.k, x: s.x + s.vx * a, y: s.y + s.vy * a, a: s.a + s.va * a, hp: s.hp / s.mhp, fl: s.fl }); }
      return {
        t: S.t, me: { id: mp.id, x: mp.x, y: mp.y, a: inp.a, lv: mp.lv, score: mp.score, pts: mp.pts, st: mp.st, cid: mp.cid, hp: mp.hp, mhp: mp.mhp, alive }, cx, cy, fov, P, B, Sh, lb: S.lb, mode: S.mode, myTeam: mp.team, tsc: S.tsc, left: S.tl > 0 ? Math.max(0, S.tl - S.t) : null,
        dead: !alive, nameOf, teamOf, myName: mp.name, topScore: S.lb.length ? S.lb[0][1] : 1
      };
    }

    function trackMe(m, now) {
      if (m.alive) {
        if (lastHp && m.hp < lastHp - .01 && now - hurtT > 140) { hurtT = now; snd('hit', null, null, .6); }
        lastHp = m.hp;
        if (inp.f && now - shootT > clamp(dpReload(m) * 1000 * .9, 90, 520)) { shootT = now; snd('shoot', null, null, .4); }
        if (m.score !== runBest) { runBest = Math.max(runBest, m.score); api.score(Math.round(m.score)); }
        const no = dpUpOpts(m.cid, m.lv).length;
        if (no && !lastOpt) R.msg('Choose a class upgrade!', 4, '#ffe869');
        lastOpt = no;
      } else lastHp = 0;
    }

    function hostFrame(dt, now) {
      if (menuOpen && role === 'solo') return;
      readInput();
      const mp = S.P[me];
      if (mp.alive && st === 'play') { const I = mp.in; I.mx = inp.mx; I.my = inp.my; I.a = inp.a; I.f = inp.f; I.f2 = inp.f2; I.ad = inp.ad; }
      else if (mp.alive) { mp.in.mx = mp.in.my = 0; mp.in.f = 0; }
      acc += dt;
      let n = 0;
      while (acc >= DPDT && n < 4) {
        acc -= DPDT; n++;
        S.step(DPDT);
        if (S.ev.length) { for (const e of S.ev) hostEv(e); S.ev.length = 0; }
        if (role === 'host') hostNet();
      }
      if (role === 'host') for (const g of G.byPid.values()) { const q = S.P[g.i]; if (q && now - (g.inAt || now) > 1200) { q.in.mx = q.in.my = 0; q.in.f = 0; q.in.f2 = 0; } }
      if (n === 4) acc = 0;
      R.update(dt);
      trackMe(mp, now);
      if (st === 'play' && !mp.alive && !deathT) deathT = now;
      if (st === 'play' && !mp.alive && now - deathT > 1500 && !S.over) showDeath();
      if (S.over && !overShown) {
        if (role === 'host') api.net.send({ t: 'over', res: S.res }, false);
        showOver(S.res);
      }
    }
    function hostEv(e) {
      onEv(e);
      if (role === 'host') { e.i2 = ++G.eid; G.evBuf.push(e); }
    }

    const wireInit = pid => ({ t: 'init', n: S.P.length, mode: S.mode, tl: S.tl, me: G.byPid.get(pid).i, names: S.P.map(p => p.name), bots: S.P.map(p => p.bot ? 1 : 0), teams: S.P.map(p => p.team), left: S.tl > 0 ? S.tl - S.t : 0 });
    const EV_GLOBAL = { kill: 1, over: 1 };
    const slimEv = e => { const o = {}; for (const k in e) { if (k === 'i2') continue; o[k] = e[k]; } return o; };
    const mePack = p => ({ id: p.id, x: q10(p.x) / 10, y: q10(p.y) / 10, vx: Math.round(p.vx), vy: Math.round(p.vy), lv: p.lv, score: Math.round(p.score), pts: p.pts, st: p.st, cid: p.cid, hp: Math.round(p.hp * 10) / 10, mhp: p.mhp, alive: p.alive, kills: p.kills, sh: p.shield > 0 ? 1 : 0, spd: Math.round(dpMaxSpd(p)), by: p.by, byN: p.byN, ta: Math.round(p.tAlive), best: Math.round(p.best) });
    function snapFor(g) {
      const p = S.P[g.i];
      let fp = p;
      if (!p.alive) {
        const k = p.by >= 0 ? S.P[p.by] : null;
        fp = k && k.alive ? k : null;
        if (!fp) for (const e of S.lb) { const q = S.P[e[0]]; if (q && q.alive) { fp = q; break; } }
        if (!fp) fp = p;
      }
      const fov = dpFov(fp), ri = 1700 * fov, cx = fp.x, cy = fp.y;
      const d = { t: 's', k: Math.round(S.t * 1000) / 1000, q: g.ack || 0, sp: fp.id, c: [Math.round(cx), Math.round(cy)], lb: S.lb, ts: [Math.round(S.tsc[0]), Math.round(S.tsc[1])], lf: S.tl > 0 ? Math.max(0, Math.round(S.tl - S.t)) : -1, fv: Math.round(fov * 1000) / 1000 };
      const Pn = [];
      for (const q of S.P) {
        if (!q.alive || q === p) continue;
        if (Math.abs(q.x - cx) > ri || Math.abs(q.y - cy) > ri) continue;
        const r = [q.id, q10(q.x), q10(q.y), q100(q.a), q.lv, q.ci, Math.round(q.hp / q.mhp * 100), (q.fl > 0 ? 1 : 0) | (q.shield > 0 ? 2 : 0)];
        if (q.aa.length) for (const a of q.aa) r.push(q100(a));
        Pn.push(r);
      }
      d.P = Pn;
      const Bn = [];
      for (const b of S.bul) { if (Math.abs(b.x - cx) > ri || Math.abs(b.y - cy) > ri) continue; Bn.push([b.id, Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), Math.round(b.r), b.tm * 4 + b.k]); }
      d.B = Bn;
      const kn = g.known, stp = ++g.ls, sa = [], sr = [];
      for (const s of S.sh) {
        if (Math.abs(s.x - cx) > ri + 80 || Math.abs(s.y - cy) > ri + 80) continue;
        const pc = Math.round(s.hp / s.mhp * 100), v = kn.get(s.id);
        if (!v || v.hp !== pc || S.t - v.t > .9) {
          sa.push([s.id, s.k, Math.round(s.x), Math.round(s.y), q100(s.a), pc, Math.round(s.vx), Math.round(s.vy), q100(s.va)]);
          kn.set(s.id, { hp: pc, t: S.t, s: stp });
        } else v.s = stp;
      }
      for (const [id, v] of kn) if (v.s !== stp) { sr.push(id); kn.delete(id); }
      d.sa = sa; d.sr = sr;
      d.me = mePack(p);
      const ev = [];
      for (const e of G.evBuf) {
        if (e.i2 <= g.lastEv) continue;
        if (e.k === 'lv') { if (e.id === g.i) ev.push(slimEv(e)); continue; }
        if (!EV_GLOBAL[e.k] && e.x != null && (Math.abs(e.x - cx) > ri + 200 || Math.abs(e.y - cy) > ri + 200)) continue;
        ev.push(slimEv(e));
      }
      g.lastEv = G.eid;
      d.E = ev;
      return d;
    }
    function hostNet() {
      if (++G.sendT % 2) return;
      while (G.evBuf.length && G.evBuf[0].i2 < G.eid - 400) G.evBuf.shift();
      for (const g of G.byPid.values()) {
        if (!g.ready || !api.net.connected) continue;
        const d = snapFor(g);
        api.net.sendTo(g.pid, d, !d.E.length);
      }
      if (S.t - G.saveT > 2.5) { G.saveT = S.t; hostSave(); }
    }
    function hostSave() {
      if (role !== 'host' || !S || S.over) return;
      ioSaveSet('diep', { code: api.net.code, at: Date.now(), n: S.P.length, mode: S.mode, tl: S.tl, skill: S.skill, hum: G.hum, dump: S.dump() });
    }

    function hookNet() {
      if (G.hooked) return;
      G.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || !role) return;
        if (role === 'host') hostData(d, from); else if (role === 'guest') guestData(d);
      });
      api.net.on('leave', pl => { if (role === 'host' && pl) seatToBot(pl.id); });
      api.net.on('rejoin', pl => {
        if (role !== 'host' || !pl || !S) return;
        const g = G.byPid.get(pl.id);
        if (!g) return;
        g.known.clear(); g.lastEv = G.eid; g.ready = false;
        api.net.sendTo(pl.id, wireInit(pl.id));
      });
      api.net.on('lobby', () => { if (role === 'guest') goOnline(); });
      api.net.on('close', why => {
        if (role !== 'guest') return;
        role = null; GS = null; st = 'left'; sh.top.hidden = true;
        sh.show(`<div class="io-kick">Online</div><div class="io-title">${why === 'kicked' ? 'You were removed' : why === 'host-left' ? 'The host left' : 'Connection lost'}</div><div class="io-sub">${why === 'host-left' ? 'The host ended the game.' : why === 'kicked' ? 'The host removed you from the party.' : 'The connection to the host was lost.'}</div><div class="io-row">${ioBtn('online', 'Online lobby', 'go')}${ioBtn('menu', 'Menu', 'alt')}</div>`, a => { if (a === 'online') goOnline(); else showMenu(); }, 'io-ui io-panel');
        snd('die', null, null, 1);
      });
    }
    function hostData(d, from) {
      const g = G.byPid.get(from);
      if (d.t === 'hi') {
        if (!g || !S) return;
        g.known.clear(); g.lastEv = G.eid; g.ready = false;
        api.net.sendTo(from, wireInit(from));
        return;
      }
      if (!g || !S) return;
      const p = S.P[g.i];
      if (d.t === 'rdy') { g.ready = true; return; }
      if (d.t === 'in') {
        if (!p || !p.alive) { g.ack = d.q | 0; return; }
        if ((d.q | 0) < (g.ack | 0)) return;
        g.ack = d.q | 0; g.inAt = tNow;
        const I = p.in;
        I.mx = clamp(+d.mx || 0, -1, 1); I.my = clamp(+d.my || 0, -1, 1);
        if (Number.isFinite(d.a)) I.a = d.a;
        I.f = d.f ? 1 : 0; I.f2 = d.f2 ? 1 : 0; I.ad = clamp(+d.ad || 400, 40, 3000);
      } else if (d.t === 'st') S.setStat(p, d.i | 0);
      else if (d.t === 'cl') { if (typeof d.c === 'string') S.chooseCls(p, d.c); }
      else if (d.t === 'rs') S.respawnHuman(p);
    }
    function seatToBot(pid) {
      const g = G.byPid.get(pid);
      if (!g || !S) return;
      const p = S.P[g.i];
      G.byPid.delete(pid);
      if (!p) return;
      p.pid = null; p.bot = true; dpBotInit(S, p, Math.random); p.in.f = 0; p.in.mx = p.in.my = 0;
      api.toast && api.toast(p.name + ' left. A bot takes over.');
    }

    function startPanel() {
      sh.show(`<div class="io-kick">Online</div><div class="io-title">Start the match</div><div class="io-sub">${G.players.length} player${G.players.length > 1 ? 's' : ''} in the party. Bots fill the rest.</div>
<div class="io-row"><span class="io-lab">Mode</span>${segHtml('mode', [['ffa', 'Free for all'], ['team', '2 Teams']], saved.mode)}</div>
<div class="io-row"><span class="io-lab">Tanks</span>${segHtml('n', [[10, '10'], [20, '20'], [30, '30']], saved.n)}<span class="io-lab">Bots</span>${segHtml('skill', [[0, 'Easy'], [1, 'Normal'], [2, 'Hard'], [3, 'Hardest']], saved.skill)}</div>
<div class="io-row"><span class="io-lab">Match</span>${segHtml('otl', [[0, 'Endless'], [300, '5 min'], [600, '10 min'], [900, '15 min']], saved.otl)}</div>
<div class="io-row">${ioBtn('go', 'Start', 'big go')}${ioBtn('leave', 'Leave', 'alt')}</div>`, a => { if (a === 'go') hostStart(null); else if (a === 'leave') leaveOnline(); }, 'io-ui io-panel');
      bindSeg(sh.ui, (k, v) => { saved[k] = k === 'mode' ? v : +v; api.save(saved); });
    }
    async function goOnline() {
      hookNet();
      st = 'wait'; role = null; S = null; GS = null; R = null; sh.top.hidden = true;
      sh.hide();
      const r = await api.net.room({ title: 'Diep.io', sizes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], defaultSize: 8, min: 2, max: 16, bots: true });
      if (!api.alive) return;
      if (!r) { showMenu(); return; }
      if (r.role === 'host') {
        role = 'host';
        G.players = r.players.slice(0, 16); G.bots = !!r.bots; G.size = +r.size || G.players.length;
        const sv = ioSaveGet('diep', api.net.code);
        if (sv && sv.dump) {
          const names = G.players.slice(1).map(x => x.name), hum = sv.hum || [];
          const rest = hum.slice(1);
          if (names.every(nm => rest.includes(nm))) {
            const lost = rest.filter(nm => !names.includes(nm)).length;
            sh.show(`<div class="io-kick">Online</div><div class="io-title">Game in progress</div><div class="io-sub">Saved ${sv.mode === 'team' ? 'team' : 'free for all'} game, ${fmtTime(sv.dump.t)} played.${lost ? ' ' + lost + ' missing player' + (lost > 1 ? 's' : '') + ' will be replaced by bots.' : ''}</div><div class="io-row">${ioBtn('go', 'Resume game', 'go')}${ioBtn('new', 'New game', 'alt')}${ioBtn('leave', 'Leave', 'alt')}</div>`, a => {
              if (a === 'go') hostStart(sv); else if (a === 'new') startPanel(); else leaveOnline();
            }, 'io-ui io-panel');
            return;
          }
        }
        startPanel();
      } else {
        role = 'guest';
        sh.show('<div class="io-kick">Online</div><div class="io-title">Connected</div><div class="io-sub">Waiting for the host to start the game...</div>' + ioBtn('leave', 'Leave', 'alt'), a => { if (a === 'leave') leaveOnline(); }, 'io-ui io-panel');
        api.net.send({ t: 'hi' });
      }
    }
    function leaveOnline() {
      ioSaveSet('diep', null);
      try { api.net.close(); } catch (e) {}
      showMenu();
    }
    function hostStart(sv) {
      G.byPid.clear(); G.evBuf.length = 0; G.eid = 0; G.sendT = 0; G.saveT = 0;
      const pls = G.players.filter((x, k) => !k || api.net.players.some(q => q.id === x.id && !q.away));
      let humans;
      if (sv) {
        humans = sv.hum.map(nm => ({ name: nm, pid: null }));
        newSim(humans, { mode: sv.mode, n: sv.n, tl: sv.tl, skill: sv.skill });
        S.restore(sv.dump);
        const taken = new Set();
        S.P.forEach((p, i) => {
          if (i >= humans.length) return;
          if (i === 0) { p.name = pls[0].name; p.bot = false; p.pid = null; return; }
          const pl = pls.find(x => x.name === p.name && !taken.has(x.id));
          if (pl && !p.bot) { taken.add(pl.id); p.pid = pl.id; G.byPid.set(pl.id, { i, pid: pl.id, known: new Map(), ls: 0, lastEv: 0, ack: 0, ready: false }); }
          else if (!p.bot) { p.bot = true; dpBotInit(S, p, Math.random); }
        });
        S.P[0].bot = false;
        ioSaveSet('diep', null);
      } else {
        humans = pls.map(x => ({ name: x.name, pid: x.id }));
        const n = G.bots ? Math.max(+saved.n, humans.length) : Math.max(humans.length, 2);
        newSim(humans, { mode: saved.mode, n, tl: +saved.otl, skill: +saved.skill });
        humans.forEach((h, i) => { if (i) G.byPid.set(h.pid, { i, pid: h.pid, known: new Map(), ls: 0, lastEv: 0, ack: 0, ready: false }); });
      }
      me = 0;
      G.hum = humans.map(h => h.name);
      G.players = pls;
      beginPlay();
      for (const g of G.byPid.values()) api.net.sendTo(g.pid, wireInit(g.pid));
      hostSave();
    }

    function guestData(d) {
      if (d.t === 'init') {
        S = null; ioSaveSet('diep', null);
        R = dpRenderer(ctx, sh.W, sh.H, {}); R.touch = coarse; R.resize(sh.W, sh.H);
        GS = { me: d.me, n: d.n, mode: d.mode, tl: d.tl, names: d.names, teams: d.teams, off: 0, has: false, buf: [], shapes: new Map(), pr: { x: 0, y: 0, vx: 0, vy: 0 }, meb: null, corr: { x: 0, y: 0 }, inited: false, c: [DPW / 2, DPW / 2], over: null, lb: [], ts: [0, 0], lf: -1, fv: 1, sp: d.me, rsWait: 0 };
        hist.length = 0; seq = 0; overShown = false; deathT = 0; submitted = false; runBest = 0;
        role = 'guest';
        beginPlay();
        api.net.send({ t: 'rdy' });
        return;
      }
      if (!GS) return;
      if (d.t === 's') gSnap(d);
      else if (d.t === 'over') GS.over = d;
    }
    function gSnap(d) {
      const now = performance.now();
      const o = now - d.k * 1000;
      GS.off = GS.has ? Math.min(o, GS.off + 1) : o; GS.has = true;
      const P = new Map();
      for (const a of d.P) P.set(a[0], { id: a[0], x: a[1] / 10, y: a[2] / 10, a: a[3] / 100, lv: a[4], ci: a[5], hp: a[6] / 100, fl: a[7], aa: a.length > 8 ? a.slice(8).map(v => v / 100) : null });
      const snap = { k: d.k, P, B: d.B, E: d.E, evDone: !d.E.length, at: now };
      GS.buf.push(snap);
      if (GS.buf.length > 14) GS.buf.shift();
      for (const a of d.sa) GS.shapes.set(a[0], { id: a[0], k: a[1], x: a[2], y: a[3], a: a[4] / 100, hp: a[5] / 100, vx: a[6], vy: a[7], va: a[8] / 100, at: now });
      for (const id of d.sr) GS.shapes.delete(id);
      GS.lb = d.lb; GS.ts = d.ts; GS.lf = d.lf; GS.fv = d.fv; GS.c = d.c; GS.sp = d.sp;
      const m = d.me;
      GS.meb = Object.assign(m, { st: m.st });
      if (m.alive) {
        const pr = GS.pr;
        if (!GS.inited) { pr.x = m.x; pr.y = m.y; pr.vx = m.vx; pr.vy = m.vy; GS.inited = true; }
        else {
          const ox = pr.x, oy = pr.y;
          let x = m.x, y = m.y, vx = m.vx, vy = m.vy;
          while (hist.length && hist[0].q <= d.q) hist.shift();
          const r = dpRad(m.lv);
          for (const h of hist) { const q = stepPred(x, y, vx, vy, h.mx, h.my, h.dt, m.spd, r); x = q[0]; y = q[1]; vx = q[2]; vy = q[3]; }
          const ex = x - ox, ey = y - oy;
          if (Math.hypot(ex, ey) > 220) { GS.corr.x = 0; GS.corr.y = 0; } else { GS.corr.x -= ex; GS.corr.y -= ey; }
          pr.x = x; pr.y = y; pr.vx = vx; pr.vy = vy;
        }
      } else { GS.pr.x = m.x; GS.pr.y = m.y; GS.pr.vx = 0; GS.pr.vy = 0; GS.inited = false; }
    }
    function stepPred(x, y, vx, vy, mx, my, dt, spd, r) {
      const mag = Math.hypot(mx, my);
      const tvx = mag > 0 ? mx / Math.max(1, mag) * spd : 0, tvy = mag > 0 ? my / Math.max(1, mag) * spd : 0;
      const k = Math.min(1, dt * 3);
      vx += (tvx - vx) * k; vy += (tvy - vy) * k;
      x += vx * dt; y += vy * dt;
      if (x < r) { x = r; if (vx < 0) vx = 0; } else if (x > DPW - r) { x = DPW - r; if (vx > 0) vx = 0; }
      if (y < r) { y = r; if (vy < 0) vy = 0; } else if (y > DPW - r) { y = DPW - r; if (vy > 0) vy = 0; }
      return [x, y, vx, vy];
    }
    function guestFrame(dt, now) {
      readInput();
      const m = GS.meb;
      if (!m) return null;
      const alive = m.alive && st === 'play';
      if (m.alive) {
        const r = stepPred(GS.pr.x, GS.pr.y, GS.pr.vx, GS.pr.vy, st === 'play' ? inp.mx : 0, st === 'play' ? inp.my : 0, dt, m.spd, dpRad(m.lv));
        GS.pr.x = r[0]; GS.pr.y = r[1]; GS.pr.vx = r[2]; GS.pr.vy = r[3];
      }
      sendAcc += dt;
      const imx = st === 'play' ? inp.mx : 0, imy = st === 'play' ? inp.my : 0, ifr = st === 'play' ? inp.f : 0;
      hist.push({ q: seq + 1, mx: imx, my: imy, dt });
      if (hist.length > 90) hist.shift();
      const sig = imx.toFixed(2) + imy.toFixed(2) + ifr + inp.f2 + inp.a.toFixed(2);
      if (sendAcc >= .033 || (sig !== lastSent && sendAcc >= .012)) {
        sendAcc = 0; lastSent = sig; seq++;
        if (m.alive) api.net.send({ t: 'in', q: seq, mx: +imx.toFixed(3), my: +imy.toFixed(3), a: +inp.a.toFixed(3), f: ifr, f2: inp.f2, ad: Math.round(inp.ad) }, true);
      }
      const rt = now - GS.off - 110;
      const B = GS.buf;
      for (const s of B) { if (s.k * 1000 + GS.off > now - 110) break; if (!s.evDone) { s.evDone = true; for (const e of s.E) onEv(e); } }
      while (B.length > 2 && B[1].k * 1000 + GS.off <= rt) B.shift();
      GS.corr.x *= Math.exp(-dt * 8); GS.corr.y *= Math.exp(-dt * 8);
      return rt;
    }
    function buildViewGuest(now, rt) {
      const m = GS.meb, B = GS.buf;
      const A = B[0], C = B[1] || A;
      const kA = A.k * 1000 + GS.off, kC = C.k * 1000 + GS.off;
      const al = C === A ? 0 : clamp((rt - kA) / (kC - kA), 0, 1);
      const alive = m.alive;
      const pr = GS.pr;
      const P = [];
      let cx, cy;
      const mx = pr.x + GS.corr.x, my = pr.y + GS.corr.y;
      const mt = GS.teams[GS.me];
      if (alive) { P.push({ id: GS.me, x: mx, y: my, a: inp.a, r: dpRad(m.lv), ci: DPCI[m.cid], team: mt, name: GS.names[GS.me], hp: m.hp / m.mhp, sh: m.sh, fl: 0, kk: 0, aa: null, mine: true }); cx = mx; cy = my; }
      for (const [id, c] of C.P) {
        const a = A.P.get(id) || c;
        const r = { id, x: lerp(a.x, c.x, al), y: lerp(a.y, c.y, al), a: a.a + adiff(a.a, c.a) * al, r: dpRad(c.lv), ci: c.ci, team: GS.teams[id], name: GS.names[id], hp: c.hp, sh: c.fl & 2 ? 1 : 0, fl: c.fl & 1 ? .1 : 0, kk: 0, aa: c.aa, mine: false };
        if (id === GS.sp && !alive) { cx = r.x; cy = r.y; }
        P.push(r);
      }
      if (cx == null) { cx = GS.c[0]; cy = GS.c[1]; }
      const Cs = B.find(s => s.k * 1000 + GS.off >= rt) || B[B.length - 1];
      const dtb = (Cs.k * 1000 + GS.off - rt) / 1000;
      const Bl = Cs.B.map(b => ({ id: b[0], x: b[1] - b[3] * dtb, y: b[2] - b[4] * dtb, vx: b[3], vy: b[4], r: b[5], k: b[6] & 3, tm: b[6] >> 2 }));
      const fov = alive ? dpFovLv(m.lv) * DPCLS[DPCI[m.cid]].fov : GS.fv, ri = 2300 * fov;
      const Sh = [];
      for (const s of GS.shapes.values()) {
        const e = (now - s.at) / 1000, x = s.x + s.vx * e, y = s.y + s.vy * e;
        if (Math.abs(x - cx) > ri || Math.abs(y - cy) > ri) continue;
        Sh.push({ id: s.id, k: s.k, x, y, a: s.a + s.va * e, hp: s.hp, fl: 0 });
      }
      const mm = Object.assign({}, m, { x: cx, y: cy, a: inp.a });
      return {
        t: Cs.k, me: mm, cx, cy, fov, P, B: Bl, Sh, lb: GS.lb, mode: GS.mode, myTeam: mt, tsc: GS.ts, left: GS.lf >= 0 ? GS.lf : null,
        dead: !alive, nameOf, teamOf, myName: GS.names[GS.me], topScore: GS.lb.length ? GS.lb[0][1] : 1
      };
    }

    let V = null;
    const backdrop = (() => {
      const r = mkRng(11), t = [];
      for (let i = 0; i < 28; i++) t.push([r(), r(), (r() * 3.2) | 0, r() * TAU, (r() < .5 ? -1 : 1) * (.1 + r() * .3)]);
      return t;
    })();
    function drawBackdrop(c) {
      const W = sh.W, H = sh.H;
      c.fillStyle = DPCOL.bg; c.fillRect(0, 0, W, H);
      c.strokeStyle = DPCOL.grid; c.lineWidth = 1; c.beginPath();
      const off = (tNow / 90) % 24;
      for (let x = off - 24; x < W; x += 24) { c.moveTo(x, 0); c.lineTo(x, H); }
      for (let y = off - 24; y < H; y += 24) { c.moveTo(0, y); c.lineTo(W, y); }
      c.stroke();
      for (const [x, y, k, a, va] of backdrop) {
        c.save(); c.translate(x * W, y * H); c.scale(.7, .7);
        dpShapeDraw(c, { x: 0, y: 0, a: a + va * tNow / 1000, k, fl: 0 }, 3);
        c.restore();
      }
    }
    function drawTouch(c) {
      if (!coarse || st === 'menu' || st === 'wait' || st === 'left' || st === 'over') return;
      const W = sh.W, H = sh.H;
      const stick = (t, dx, dy, col) => {
        const bx = t ? t.ox : dx, by = t ? t.oy : dy;
        c.globalAlpha = t ? .55 : .28;
        c.fillStyle = 'rgba(255,255,255,.14)'; c.strokeStyle = col; c.lineWidth = 3;
        c.beginPath(); c.arc(bx, by, 50, 0, TAU); c.fill(); c.stroke();
        let kx = bx, ky = by;
        if (t) { const ddx = t.x - t.ox, ddy = t.y - t.oy, d = Math.hypot(ddx, ddy) || 1, k = Math.min(d, 50) / d; kx = bx + ddx * k; ky = by + ddy * k; }
        c.fillStyle = col; c.beginPath(); c.arc(kx, ky, 22, 0, TAU); c.fill();
        c.globalAlpha = 1;
      };
      stick(tctl.move, 78, H - 104, '#2a2a2a');
      stick(tctl.aim, W - 78, H - 104, '#f14e54');
    }

    function render() {
      const c = ctx;
      c.setTransform(sh.DPR, 0, 0, sh.DPR, 0, 0);
      if (!R || !V || st === 'menu' || st === 'wait' || st === 'left') { drawBackdrop(c); return; }
      R.draw(c, V);
      R.hud(c, V);
      drawTouch(c);
    }
    let lastFit = 0;
    api.loop((dt, now) => {
      tNow = now;
      if (++lastFit % 20 === 0 && sh.fit() && R) R.resize(sh.W, sh.H);
      if (role === 'guest' && GS && GS.meb && GS.buf.length) {
        const rt = guestFrame(dt, now);
        R.update(dt);
        V = buildViewGuest(now, rt);
        const m = GS.meb;
        trackMe(m, now);
        if (st === 'play' && !m.alive && now > GS.rsWait && !deathT) deathT = now;
        if (st === 'play' && deathT && now - deathT > 1500 && !GS.over && !m.alive) showDeath();
        if (m.alive) deathT = 0;
        if (GS.over && !overShown) showOver(GS.over.res);
      } else if (S && (role === 'solo' || role === 'host')) {
        hostFrame(dt, now);
        V = buildViewLocal(acc);
      } else V = null;
      render();
    });
    DPENG.live = () => ({ S, GS, R, V, role, st, inp, G, sh, doStat, doCls, hist, saved, ico: dpIcon, cls: DPCLS, ci: DPCI });
    root.__dp = DPENG.live;
    if (api.net.invite) goOnline(); else showMenu();
    const bgEnd = bgHost(api, root, () => role === 'host' && !!S, (d, now) => { tNow = now; hostFrame(d, now); });
    return { destroy() { bgEnd(); DPENG.live = null; AU.close(); if (role) { try { api.net.close(); } catch (e) {} } } };
  }

  Ameplay.register({
    id: 'diep',
    title: 'Diep.io',
    category: 'Action',
    tint: '#00b2e1',
    blurb: 'Shoot shapes, level up your tank to 45 and evolve it into a monster class in free for all or team battles.',
    help: '<kbd>WASD</kbd> move · mouse aim · click or <kbd>Space</kbd> fire · <kbd>1-8</kbd> upgrade stats · <kbd>E</kbd> auto fire · right click repels drones · click a class tile at levels 15, 30, 45 · touch: two sticks',
    better: 'high',
    width: 880,
    engine: DPENG,
    icon: DP_ICON,
    css: DP_CSS,
    mount: dpMount
  });
  Ameplay.covers['diep'] = DP_COVER;
})();
