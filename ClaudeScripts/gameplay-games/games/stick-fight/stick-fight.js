(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rr = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rr(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const sgn = v => v < 0 ? -1 : v > 0 ? 1 : 0;
  const q1 = v => Math.round(v * 10) / 10;
  const q2 = v => Math.round(v * 100) / 100;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const angLerp = (a, b, t) => { let d = ((b - a + Math.PI) % TAU + TAU) % TAU - Math.PI; return a + d * t; };
  const isTouchDev = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;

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
    let AC = null, master = null, nb = null;
    const last = {};
    const ctx = () => {
      if (api.muted) return null;
      if (!AC) {
        try {
          AC = new (window.AudioContext || window.webkitAudioContext)();
          master = AC.createGain(); master.gain.value = .5; master.connect(AC.destination);
          nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
          const d = nb.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        } catch (e) { AC = null; return null; }
      }
      if (AC.state === 'suspended') AC.resume().catch(() => {});
      return AC;
    };
    const tone = (f0, f1, dur, type, vol, delay = 0) => {
      const A = ctx(); if (!A) return;
      const t = A.currentTime + delay, o = A.createOscillator(), g = A.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(master); o.start(t); o.stop(t + dur + .03);
    };
    const noise = (dur, vol, f0, f1, delay = 0, q = 1, ft = 'lowpass') => {
      const A = ctx(); if (!A) return;
      const t = A.currentTime + delay, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain();
      s.buffer = nb; s.loop = true; s.playbackRate.value = .8 + Math.random() * .4;
      f.type = ft; f.Q.value = q; f.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f).connect(g).connect(master); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
    };
    const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };
    return { tone, noise, gate, close() { try { if (AC) AC.close(); } catch (e) {} AC = null; } };
  }

  function makeKeys(api, map) {
    const down = new Set();
    const act = {};
    Object.keys(map).forEach(a => map[a].forEach(c => { (act[c] = act[c] || []).push(a); }));
    api.on(window, 'keydown', e => { if (act[e.code] && !e.ctrlKey && !e.metaKey && !e.altKey) down.add(e.code); });
    api.on(window, 'keyup', e => { down.delete(e.code); });
    api.on(window, 'blur', () => down.clear());
    const h = a => { for (const c of map[a]) if (down.has(c)) return true; return false; };
    return { h, down, clear: () => down.clear() };
  }

  function touchBar(parent, defs, held) {
    const bar = document.createElement('div');
    bar.className = 'tb';
    const mk = (side, list) => {
      const g = document.createElement('div');
      g.className = 'tb-' + side;
      list.forEach(d => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'tb-b ' + (d.c || ''); b.innerHTML = d.l; b.setAttribute('aria-label', d.n || d.k);
        if (d.pos) b.style.cssText = d.pos;
        const on = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} held[d.k] = 1; b.classList.add('on'); if (d.tap) d.tap(); };
        const off = e => { e.preventDefault(); held[d.k] = 0; b.classList.remove('on'); };
        b.addEventListener('pointerdown', on);
        b.addEventListener('pointerup', off);
        b.addEventListener('pointercancel', off);
        b.addEventListener('lostpointercapture', off);
        b.addEventListener('contextmenu', e => e.preventDefault());
        g.append(b);
      });
      bar.append(g);
    };
    mk('l', defs.l); mk('r', defs.r);
    parent.append(bar);
    return bar;
  }

  function bumpStick(el, set) {
    let id = null, cx = 0, cy = 0;
    const knob = el.querySelector('i');
    const upd = e => {
      const r = el.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      knob.style.transform = `translate(${dx * 38}%,${dy * 38}%)`;
      set(dx, dy);
    };
    el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (x) {} upd(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) upd(e); });
    const end = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; set(0, 0); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  const TOUCH_CSS = (g) => `
.gm-${g} .tb{display:none;width:100%;box-sizing:border-box;justify-content:space-between;align-items:flex-end;gap:10px;padding:6px 4px 0;touch-action:none;user-select:none;-webkit-user-select:none}
.gm-${g}.touch .tb{display:flex}
.gm-${g} .tb-l,.gm-${g} .tb-r{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap}
.gm-${g} .tb-r{justify-content:flex-end}
.gm-${g} .tb-b{min-width:58px;height:58px;padding:0 10px;border-radius:50%;border:2px solid rgba(0,0,0,.22);background:rgba(20,20,30,.12);color:#222;font:900 14px var(--sans);display:grid;place-items:center;touch-action:none;cursor:pointer}
.gm-${g} .tb-b.big{min-width:74px;height:74px}
.gm-${g} .tb-b.on{background:rgba(20,20,30,.4);color:#fff;transform:scale(.94)}
.gm-${g} .tb-stick{position:relative;width:118px;height:118px;border-radius:50%;background:rgba(20,20,30,.1);border:2px solid rgba(0,0,0,.2);touch-action:none}
.gm-${g} .tb-stick i{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:rgba(20,20,30,.45);transition:transform .05s}
@media (orientation:landscape) and (max-height:520px){.gm-${g}.touch .tb{position:absolute;left:0;right:0;bottom:6px;padding:0 10px;pointer-events:none;z-index:3}.gm-${g}.touch .tb>*{pointer-events:auto}.gm-${g} .tb-b{opacity:.75;min-width:52px;height:52px}.gm-${g} .tb-stick{width:104px;height:104px}}`;

  const SF_W = 960, SF_H = 540, SF_DT = 1 / 120;
  const SF_COL = [
    { n: 'Yellow', c: '#f7c61b', d: '#9a7600' },
    { n: 'Blue', c: '#3c86f4', d: '#1a478f' },
    { n: 'Red', c: '#ee4a47', d: '#98201e' },
    { n: 'Green', c: '#37c25a', d: '#1c7134' }
  ];
  const SF_BONES = [[0, 1, 13], [1, 2, 17], [1, 3, 11], [3, 4, 11], [1, 5, 11], [5, 6, 11], [2, 7, 12], [7, 8, 12], [2, 9, 12], [9, 10, 12], [0, 2, 28]];
  const SF_PR = [8, 4.5, 4.5, 3.5, 3.5, 3.5, 3.5, 3.5, 3.5, 3.5, 3.5];
  const SF_HW = 6, SF_HH = 48;
  const SF_WP = {
    pistol: { n: 'Pistol', ammo: 14, cd: .3, dmg: 13, kb: 230, spd: 980, spr: .02, rec: 80, auto: 0, len: 15, w: 20 },
    uzi: { n: 'Burst SMG', ammo: 44, cd: .075, dmg: 5, kb: 70, spd: 980, spr: .09, rec: 26, auto: 1, len: 16, w: 12 },
    shotgun: { n: 'Shotgun', ammo: 6, cd: .78, dmg: 9, kb: 125, spd: 860, spr: .2, pel: 7, rec: 330, auto: 0, len: 25, two: 1, w: 14 },
    sniper: { n: 'Sniper', ammo: 5, cd: 1.15, dmg: 60, kb: 640, spd: 2800, spr: 0, rec: 430, auto: 0, len: 36, two: 1, w: 8 },
    minigun: { n: 'Minigun', ammo: 180, cd: .052, dmg: 4.5, kb: 60, spd: 1050, spr: .1, rec: 24, auto: 1, spin: .55, len: 30, two: 1, w: 6 },
    sword: { n: 'Sword', ammo: 0, melee: 1, cd: .46, dmg: 30, kb: 440, len: 40, w: 12 },
    snake: { n: 'Viper Launcher', ammo: 7, cd: .7, rec: 100, auto: 0, len: 22, two: 0, w: 8 },
    rocket: { n: 'Rocket Launcher', ammo: 3, cd: 1.5, dmg: 62, kb: 720, rec: 380, auto: 0, len: 32, two: 1, w: 6 }
  };
  const SF_WK = Object.keys(SF_WP);
  const SF_BOT = [
    { n: 'Rookie', rt: .55, err: .4, blk: 0, aggr: .45, haz: .4, jmp: .5, wall: 0, wpn: .35 },
    { n: 'Easy', rt: .38, err: .25, blk: .25, aggr: .6, haz: .65, jmp: .7, wall: 0, wpn: .55 },
    { n: 'Normal', rt: .24, err: .15, blk: .55, aggr: .75, haz: .85, jmp: .85, wall: .35, wpn: .75 },
    { n: 'Hard', rt: .14, err: .07, blk: .8, aggr: .9, haz: .95, jmp: .95, wall: .75, wpn: .9 },
    { n: 'Hardest', rt: .08, err: .008, blk: 1, aggr: 1, haz: 1, jmp: 1, wall: 1, wpn: 1, hard: 1, lag: .15, pw: 26, mb: 0, safe: 1 }
  ];
  const SB = (x, y, w, h, o) => Object.assign({ x, y, w, h }, o || {});
  const SF_MAPS = [
    { n: 'Warm-Up', bg: ['#fde68a', '#fbbf24'], dc: '#fff3', s: [SB(0, 480, 960, 60), SB(140, 370, 200, 18), SB(620, 370, 200, 18), SB(380, 270, 200, 18)], sps: [[100, 480], [860, 480], [240, 370], [720, 370]] },
    { n: 'Lava Pit', bg: ['#fecaca', '#fb923c'], dc: '#fff3', s: [SB(0, 470, 330, 70), SB(630, 470, 330, 70), SB(430, 390, 100, 16), SB(40, 350, 170, 16), SB(750, 350, 170, 16)], lava: [{ x: 330, y: 500, w: 300, h: 60 }], sps: [[80, 470], [880, 470], [125, 350], [835, 350]] },
    { n: 'Spike Garden', bg: ['#bbf7d0', '#4ade80'], dc: '#fff4', s: [SB(0, 480, 960, 60), SB(60, 370, 170, 16), SB(730, 370, 170, 16), SB(380, 320, 200, 16), SB(200, 220, 170, 16), SB(590, 220, 170, 16)], sp: [{ x: 200, y: 468, w: 90, h: 12 }, { x: 440, y: 468, w: 80, h: 12 }, { x: 670, y: 468, w: 90, h: 12 }, { x: 380, y: 336, w: 200, h: 12, d: 'd' }], sps: [[100, 480], [860, 480], [145, 370], [815, 370]] },
    { n: 'Sawmill', bg: ['#e9d5ff', '#a78bfa'], dc: '#fff4', s: [SB(0, 480, 960, 60), SB(100, 350, 180, 16), SB(680, 350, 180, 16), SB(390, 260, 180, 16)], saw: [{ r: 24, ax: 130, ay: 456, bx: 470, by: 456, per: 4.4, ph: 0 }, { r: 24, ax: 830, ay: 456, bx: 490, by: 456, per: 4.4, ph: .5 }, { r: 22, ax: 480, ay: 110, bx: 480, by: 230, per: 3.6, ph: 0 }], sps: [[60, 480], [900, 480], [190, 350], [770, 350]] },
    { n: 'Crumble', bg: ['#bae6fd', '#38bdf8'], dc: '#fff4', s: [SB(0, 300, 90, 240), SB(870, 300, 90, 240)].concat([0, 1, 2, 3, 4, 5, 6].map(i => SB(110 + i * 106, 400, 100, 20, { f: 1 })), [0, 1, 2].map(i => SB(210 + i * 220, 310, 130, 18, { f: 1 }))), lava: [{ x: 0, y: 505, w: 960, h: 60 }], sps: [[25, 300], [65, 300], [895, 300], [935, 300]] },
    { n: 'Elevators', bg: ['#fed7aa', '#fb923c'], dc: '#fff4', s: [SB(0, 480, 250, 60), SB(710, 480, 250, 60), SB(290, 460, 110, 16, { m: { ax: 290, ay: 460, bx: 290, by: 190, per: 6, ph: 0 } }), SB(560, 190, 110, 16, { m: { ax: 560, ay: 190, bx: 560, by: 460, per: 6, ph: 0 } }), SB(0, 240, 240, 16), SB(720, 240, 240, 16), SB(400, 110, 160, 16)], sp: [{ x: 250, y: 508, w: 460, h: 32 }], sps: [[60, 480], [900, 480], [100, 240], [860, 240]] },
    { n: 'Crusher Hall', bg: ['#e5e7eb', '#9ca3af'], dc: '#fff4', s: [SB(0, 480, 960, 60), SB(40, 350, 110, 16), SB(810, 350, 110, 16), SB(300, 335, 120, 16), SB(540, 335, 120, 16), SB(190, -60, 90, 100, { k: { y0: -60, y1: 380, per: 4, ph: 0 } }), SB(440, -60, 90, 100, { k: { y0: -60, y1: 380, per: 4, ph: .33 } }), SB(690, -60, 90, 100, { k: { y0: -60, y1: 380, per: 4, ph: .66 } })], sps: [[80, 480], [880, 480], [95, 350], [865, 350]] },
    { n: 'The Tower', bg: ['#c7d2fe', '#818cf8'], dc: '#fff4', s: [SB(0, 0, 250, 540), SB(710, 0, 250, 540), SB(250, 500, 460, 40), SB(250, 410, 140, 14), SB(570, 320, 140, 14), SB(250, 230, 140, 14), SB(570, 140, 140, 14), SB(400, 275, 80, 14)], rise: { y: 548, from: 9, sp: 8 }, dx: [270, 690], sps: [[320, 500], [640, 500], [320, 410], [640, 320]] },
    { n: 'Islands', bg: ['#fbcfe8', '#f472b6'], dc: '#fff4', s: [SB(40, 370, 220, 28), SB(700, 370, 220, 28), SB(340, 300, 280, 28), SB(110, 230, 120, 16), SB(730, 230, 120, 16), SB(420, 170, 120, 16), SB(260, 440, 120, 16, { m: { ax: 260, ay: 440, bx: 580, by: 440, per: 7, ph: 0 } })], lava: [{ x: 0, y: 490, w: 960, h: 60 }], sps: [[100, 370], [820, 370], [400, 300], [560, 300]] },
    { n: 'Rickety Bridge', bg: ['#fef3c7', '#fcd34d'], dc: '#fff5', s: [SB(0, 300, 150, 240), SB(810, 300, 150, 240)].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => SB(150 + i * 60, 300, 60, 14, { f: 1 }))), sp: [{ x: 150, y: 508, w: 660, h: 32 }], saw: [{ r: 22, ax: 250, ay: 200, bx: 710, by: 200, per: 6.5, ph: 0 }], sps: [[60, 300], [900, 300], [110, 300], [850, 300]] },
    { n: 'Factory', bg: ['#d1d5db', '#6b7280'], dc: '#fff3', s: [SB(0, 480, 960, 60), SB(220, 468, 200, 12, { belt: 150 }), SB(540, 468, 200, 12, { belt: -150 }), SB(60, 360, 160, 16), SB(740, 360, 160, 16), SB(380, 330, 200, 16, { belt: 90 })], saw: [{ r: 22, ax: 150, ay: 240, bx: 810, by: 240, per: 7, ph: .25 }], sps: [[100, 480], [860, 480], [140, 360], [820, 360]] },
    { n: 'The Cage', bg: ['#fecdd3', '#fb7185'], dc: '#fff4', s: [SB(0, 0, 960, 40), SB(0, 480, 960, 60), SB(440, 330, 80, 150), SB(80, 360, 150, 16), SB(730, 360, 150, 16), SB(300, 230, 120, 16), SB(540, 230, 120, 16), SB(200, 466, 60, 14, { sp: 1 }), SB(700, 466, 60, 14, { sp: 1 })], sp: [{ x: 0, y: 40, w: 140, h: 12, d: 'd' }, { x: 820, y: 40, w: 140, h: 12, d: 'd' }], sps: [[120, 480], [840, 480], [155, 360], [805, 360]] },
    { n: 'Windmill', bg: ['#a7f3d0', '#2dd4bf'], dc: '#fff4', s: [SB(0, 360, 100, 180), SB(860, 360, 100, 180), SB(420, 330, 120, 14)].concat([0, 1, 2, 3].map(i => SB(0, 0, 110, 16, { o: { cx: 480, cy: 290, r: 190, per: 10, ph: i / 4 } }))), lava: [{ x: 0, y: 505, w: 960, h: 60 }], sps: [[50, 360], [910, 360], [450, 330], [510, 330]] },
    { n: 'Pillars', bg: ['#ddd6fe', '#8b5cf6'], dc: '#fff4', s: [SB(60, 400, 90, 140), SB(210, 340, 90, 200), SB(360, 270, 90, 270), SB(510, 340, 90, 200), SB(660, 400, 90, 140), SB(810, 300, 90, 240)], sp: [{ x: 360, y: 258, w: 90, h: 12 }], lava: [{ x: 0, y: 500, w: 960, h: 60 }], sps: [[105, 400], [255, 340], [705, 400], [855, 300]] }
  ];

  function sfIk(ax, ay, tx, ty, l1, l2, bend, out, o) {
    let dx = tx - ax, dy = ty - ay, d = Math.hypot(dx, dy);
    const m = l1 + l2 - .02;
    if (d > m) { dx *= m / d; dy *= m / d; d = m; tx = ax + dx; ty = ay + dy; }
    if (d < .5) d = .5;
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / d, uy = dy / d;
    out[o] = ax + ux * a - uy * hh * bend; out[o + 1] = ay + uy * a + ux * hh * bend;
    out[o + 2] = tx; out[o + 3] = ty;
  }

  function sfPose(f, T) {
    const s = f.face, x = f.x, y = f.y, wc = f.wallc, air = !f.gnd && !wc, k = clamp(Math.abs(f.vx) / 205, 0, 1) * (f.gnd ? 1 : 0);
    const win = f.win > 0;
    const crouch = f.blk > 0 ? 8 : f.land * 6;
    const hipy = y - 22 + crouch;
    let tilt = clamp(f.vx / 260, -1, 1) * .22;
    const pe = f.atkT > 0 && !f.wpn ? (() => { const p = 1 - f.atkT / .26; return p < .4 ? p / .4 : Math.max(0, 1 - (p - .4) / .6); })() : 0;
    tilt += s * pe * .18 + (f.blk > 0 ? s * .22 : 0) - s * f.rc * .0005;
    const hx = x + (f.blk > 0 ? s * 3 : 0), cx = hx + Math.sin(tilt) * 17, cy = hipy - Math.cos(tilt) * 17;
    const ht = tilt * 1.25, hdx = cx + Math.sin(ht) * 13, hdy = cy - Math.cos(ht) * 13;
    T[0] = hdx; T[1] = hdy; T[2] = cx; T[3] = cy; T[4] = hx; T[5] = hipy;
    const sa = Math.sin(f.ph), ca = Math.cos(f.ph);
    let fax, fay, fbx, fby;
    if (wc) {
      fax = x + wc * 4; fay = y - 6; fbx = x + wc * 5; fby = y - 15;
    } else if (air) {
      const r = clamp(f.vy / 500, -1, 1);
      fax = x + s * lerp(7, 8, (r + 1) / 2); fay = y + lerp(-10, -1, (r + 1) / 2);
      fbx = x - s * lerp(4, 7, (r + 1) / 2); fby = y + lerp(-5, -1, (r + 1) / 2);
    } else {
      fax = x + lerp(-5, sa * 13, k); fay = y - lerp(0, Math.max(0, ca) * 7, k);
      fbx = x + lerp(5, -sa * 13, k); fby = y - lerp(0, Math.max(0, -ca) * 7, k);
    }
    sfIk(hx, hipy, fax, fay, 12, 12, -s, T, 14);
    sfIk(hx, hipy, fbx, fby, 12, 12, -s, T, 18);
    let lhx, lhy, rhx, rhy;
    const w = f.wpn, S = w && SF_WP[w.k];
    if (win) {
      const wv = Math.sin(f.t * 12) * 4;
      lhx = cx - 9; lhy = cy - 20 + wv; rhx = cx + 9; rhy = cy - 20 - wv;
    } else if (wc) {
      lhx = x + wc * 8; lhy = cy - 12; rhx = x + wc * 8; rhy = cy - 24;
    } else if (S && !S.melee) {
      const a = f.wa, dx = Math.cos(a), dy = Math.sin(a), sh = S.two ? 8 : 12;
      rhx = cx + dx * sh; rhy = cy + 2 + dy * sh;
      if (S.two) { lhx = cx + dx * (sh + 12); lhy = cy + 2 + dy * (sh + 12); }
      else { lhx = cx + s * 3 - sa * 4 * k; lhy = cy + 17; }
    } else if (S && S.melee) {
      const p = f.swing > 0 ? 1 - f.swing / .36 : 0;
      const ang = f.swing > 0 ? lerp(-2.0, 1.1, Math.min(1, p * 1.25)) : -.9;
      f.wa = s > 0 ? ang : Math.PI - ang;
      rhx = cx + s * 10 * Math.cos(ang) + (f.swing > 0 ? s * 6 : 0); rhy = cy + 4 + 14 * Math.sin(ang);
      lhx = cx + s * 6; lhy = cy + 11;
    } else if (f.blk > 0) {
      rhx = cx + s * 13; rhy = cy - 11; lhx = cx + s * 9; lhy = cy + 1;
    } else if (pe > 0) {
      const ex = s * (6 + 21 * pe);
      if (f.atkHand) { rhx = cx + ex; rhy = cy + 3 - 2 * pe; lhx = cx + s * 8; lhy = cy + 5; }
      else { lhx = cx + ex; lhy = cy + 3 - 2 * pe; rhx = cx + s * 8; rhy = cy + 5; }
    } else {
      lhx = cx + sa * 9 * k + s * 2; lhy = cy + 18 - Math.abs(sa) * 2 * k;
      rhx = cx - sa * 9 * k + s * 2; rhy = cy + 18 - Math.abs(sa) * 2 * k;
      if (air) { lhx = cx - s * 5; lhy = cy + 13; rhx = cx + s * 8; rhy = cy + 11 - clamp(f.vy / 300, -1, 1) * 4; }
    }
    sfIk(cx, cy, lhx, lhy, 11, 11, s, T, 6);
    sfIk(cx, cy, rhx, rhy, 11, 11, s, T, 10);
  }

  const SF_K = [[1800, 70], [2600, 100], [4200, 130], [1500, 50], [1700, 55], [1500, 50], [1900, 60], [1700, 55], [2200, 65], [1700, 55], [2200, 65]];

  function sfNewF(pl, sp) {
    const f = {
      slot: pl.slot, name: pl.name, kind: pl.kind, lvl: pl.lvl || 3, id: pl.id || null, alive: true, hp: 100, x: sp[0], y: sp[1], vx: 0, vy: 0,
      face: sp[0] < 480 ? 1 : -1, gnd: true, gs: null, wall: 0, wallc: 0, coy: 0, jb: 0, jh: 0, ah: 0, xh: 0, mode: 'ctl', ragT: 0, getup: 0, stun: 0, daze: 0,
      atkT: 0, atkCd: 0, atkHand: 0, atkHit: null, swing: 0, blk: 0, bm: 1, bs: 0, wpn: null, aim: 0, wa: 0, ph: 0, land: 0, t: 0, fireCd: 0, spin: 0, pick: 0, win: 0, rc: 0, inv: 1,
      in: { l: 0, r: 0, u: 0, d: 0, j: 0, a: 0, b: 0, x: 0, ang: null }, bot: null, p: new Array(22).fill(0), v: new Array(22).fill(0), kills: 0
    };
    f.wa = f.face > 0 ? 0 : Math.PI;
    const T = new Array(22).fill(0);
    sfPose(f, T);
    for (let i = 0; i < 22; i++) f.p[i] = T[i];
    return f;
  }

  function sfNewWorld(mi, players, opt) {
    const m = SF_MAPS[mi % SF_MAPS.length];
    const solids = m.s.map(s => Object.assign({}, s, { ox: s.x, oy: s.y, fs: 0, ft: 0, fv: 0, dx: 0, dy: 0, sh: 0 }));
    if (!m.open) { solids.push(SB(-300, -800, 300, 1700, { ox: -300, oy: -800, fs: 0, dx: 0, dy: 0, wall: 1 }), SB(960, -800, 300, 1700, { ox: 960, oy: -800, fs: 0, dx: 0, dy: 0, wall: 1 })); }
    const w = {
      mi, map: m, t: 0, solids, lava: (m.lava || []).map(l => Object.assign({}, l)), spikes: m.sp || [], saws: (m.saw || []).map(s => Object.assign({ x: s.ax, y: s.ay, rot: 0 }, s)),
      fighters: [], weapons: [], crates: [], bullets: [], snakes: [], ev: [], evNet: [], dropT: 1.4, freeze: 0, shake: 0, rl: SF_H + 20, noIn: true, drops: opt && opt.drops != null ? opt.drops : 1, nid: 1, kills: []
    };
    const sps = m.sps.slice();
    for (let i = sps.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [sps[i], sps[j]] = [sps[j], sps[i]]; }
    players.forEach((pl, i) => w.fighters.push(sfNewF(pl, sps[i % sps.length])));
    return w;
  }

  const sfEv = (w, e) => { w.ev.push(e); w.evNet.push(e); };

  function sfInSolid(w, x, y) {
    for (const s of w.solids) if (s.fs !== 3 && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h) return s;
    return null;
  }

  function sfSolids(w, dt) {
    const t = w.t;
    for (const s of w.solids) {
      const px = s.x, py = s.y;
      if (s.m) { const m = s.m, u = (1 - Math.cos(TAU * (t / m.per + (m.ph || 0)))) / 2; s.x = m.ax + (m.bx - m.ax) * u; s.y = m.ay + (m.by - m.ay) * u; }
      else if (s.o) { const a = TAU * (t / s.o.per + s.o.ph); s.x = s.o.cx + Math.cos(a) * s.o.r - s.w / 2; s.y = s.o.cy + Math.sin(a) * s.o.r - s.h / 2; }
      else if (s.k) {
        const k = s.k, u = ((t / k.per + (k.ph || 0)) % 1 + 1) % 1;
        s.y = u < .5 ? k.y0 : u < .56 ? lerp(k.y0, k.y1, (u - .5) / .06) : u < .72 ? k.y1 : lerp(k.y1, k.y0, (u - .72) / .28);
        s.hot = u >= .5 && u < .72 ? 1 : 0;
      } else if (s.f) {
        if (s.fs === 1) { s.ft -= dt; s.sh = Math.sin(t * 80) * 1.6; if (s.ft <= 0) { s.fs = 2; s.fv = 0; s.sh = 0; sfEv(w, ['crumble', s.x + s.w / 2, s.y]); } }
        else if (s.fs === 2) { s.fv = Math.min(900, s.fv + 1500 * dt); s.y += s.fv * dt; if (s.y > SF_H + 120) { s.fs = 3; s.rt = 6; } }
        else if (s.fs === 3) { s.rt -= dt; if (s.rt <= 0 && !w.fighters.some(q => q.alive && q.x > s.ox - 18 && q.x < s.ox + s.w + 18 && q.y > s.oy - 60 && q.y < s.oy + s.h + 30)) { s.fs = 0; s.x = s.ox; s.y = s.oy; s.sh = 0; } }
      }
      s.dx = s.x - px; s.dy = s.y - py;
    }
    for (const a of w.saws) {
      const u = (1 - Math.cos(TAU * (t / a.per + (a.ph || 0)))) / 2;
      a.x = a.ax + (a.bx - a.ax) * u; a.y = a.ay + (a.by - a.ay) * u; a.rot += dt * 14;
    }
    const m = w.map, r = m.rise || { y: SF_H + 8, from: 70, sp: 12 };
    w.rl = t < r.from ? SF_H + 40 : Math.max(-100, (r.y || SF_H + 8) - (t - r.from) * r.sp);
    for (const l of w.lava) if (l.rise) l.y = Math.max(l.rise.min, l.rise.y0 - Math.max(0, t - l.rise.t0) * l.rise.sp);
  }

  function sfCtlMove(w, f, dt) {
    const px0 = f.x;
    f.x += f.vx * dt;
    f.wall = 0;
    for (const s of w.solids) {
      if (s.fs === 3) continue;
      if (f.x + SF_HW > s.x && f.x - SF_HW < s.x + s.w && f.y > s.y + .01 && f.y - SF_HH < s.y + s.h - .01) {
        if (px0 < s.x + s.w / 2) { f.x = s.x - SF_HW; if (f.vx > 0) f.vx = 0; }
        else { f.x = s.x + s.w + SF_HW; if (f.vx < 0) f.vx = 0; }
      }
    }
    const y0 = f.y;
    f.y += f.vy * dt;
    const was = f.gnd;
    f.gnd = false; f.gs = null;
    for (const s of w.solids) {
      if (s.fs === 3) continue;
      if (f.x + SF_HW > s.x && f.x - SF_HW < s.x + s.w && f.y > s.y && f.y - SF_HH < s.y + s.h) {
        if (f.vy >= 0 && y0 <= s.y + 2.5 + Math.max(0, s.dy)) {
          f.y = s.y; f.gnd = true; f.gs = s;
          if (f.vy > 260 && !was) { f.land = clamp(f.vy / 700, .2, 1); sfEv(w, ['land', f.x, f.y, f.vy]); }
          f.vy = 0;
        } else if (f.vy < 0) { f.y = s.y + s.h + SF_HH; f.vy = 0; }
      }
    }
    if (!f.gnd) {
      for (const dir of [-1, 1]) {
        for (const s of w.solids) {
          if (s.fs === 3) continue;
          if (f.x + SF_HW + (dir > 0 ? 1.5 : 0) > s.x && f.x - SF_HW - (dir < 0 ? 1.5 : 0) < s.x + s.w && f.y - 4 > s.y && f.y - SF_HH + 6 < s.y + s.h && ((dir > 0 && f.x < s.x) || (dir < 0 && f.x > s.x + s.w))) { f.wall = dir; break; }
        }
        if (f.wall) break;
      }
    }
  }

  function sfPush(w, f) {
    for (const s of w.solids) {
      if (s.fs === 3) continue;
      if (f.x + SF_HW > s.x + .5 && f.x - SF_HW < s.x + s.w - .5 && f.y > s.y + .5 && f.y - SF_HH < s.y + s.h - .5) {
        const pl = f.x + SF_HW - s.x, pr = s.x + s.w - (f.x - SF_HW), pu = f.y - s.y, pd = s.y + s.h - (f.y - SF_HH);
        const m = Math.min(pl, pr, pu, pd);
        if (m === pu) { f.y = s.y; f.vy = Math.min(f.vy, 0); }
        else if (m === pd) { f.y = s.y + s.h + SF_HH; f.vy = Math.max(f.vy, 0); }
        else if (m === pl) f.x = s.x - SF_HW;
        else f.x = s.x + s.w + SF_HW;
      }
    }
  }

  function sfCrushed(w, f) {
    let n = 0;
    for (const s of w.solids) {
      if (s.fs === 3 || s.wall) continue;
      if (f.x + SF_HW > s.x + 2 && f.x - SF_HW < s.x + s.w - 2 && f.y > s.y + 3 && f.y - SF_HH < s.y + s.h - 3) n++;
    }
    return n;
  }

  function sfKill(w, f, cause, kx, ky, ix, iy) {
    if (!f.alive) return;
    f.alive = false; f.hp = 0; f.mode = 'rag'; f.ragT = 999; f.stun = 0;
    if (f.wpn) { sfThrow(w, f, 0, 0, true); }
    const hx = f.p[4], hy = f.p[5];
    for (let i = 0; i < 11; i++) { f.v[i * 2] += (kx || 0) * (.5 + (i < 3 ? .5 : .2)); f.v[i * 2 + 1] += (ky || 0) * (.5 + (i < 3 ? .5 : .2)); }
    if (cause === 'saw' || cause === 'crush') sfEv(w, ['gore', hx, hy - 10, 26]);
    else if (cause === 'lava') sfEv(w, ['burn', hx, hy]);
    else if (cause === 'spike') sfEv(w, ['gore', hx, hy - 6, 16]);
    else if (cause !== 'void') sfEv(w, ['gore', ix == null ? hx : ix, iy == null ? hy - 10 : iy, 14]);
    sfEv(w, ['die', hx, hy, f.slot, cause]);
    w.shake = Math.max(w.shake, 7);
  }

  function sfToRag(w, f, t, vx, vy) {
    if (f.mode === 'rag') return;
    f.mode = 'rag'; f.ragT = t; f.blk = 0; f.atkT = 0; f.swing = 0; f.wallc = 0; f.spin = 0;
    for (let i = 0; i < 11; i++) { f.v[i * 2] = f.vx + (vx || 0) + rr(-30, 30); f.v[i * 2 + 1] = f.vy + (vy || 0) + rr(-30, 30); }
    sfEv(w, ['rag', f.p[4], f.p[5], f.slot]);
  }

  function sfRecover(w, f) {
    const hx = f.p[4], hy = f.p[5];
    f.mode = 'ctl'; f.getup = .3; f.stun = .1;
    f.vx = (f.v[4] + f.v[0]) * .3; f.vy = Math.min(0, f.v[5]) * .3;
    let best = null, by = 1e9;
    for (const s of w.solids) {
      if (s.fs === 3 || s.wall) continue;
      if (hx > s.x - 4 && hx < s.x + s.w + 4 && s.y >= hy - 30 && s.y - hy < 70 && s.y < by) { by = s.y; best = s; }
    }
    f.x = clamp(hx, 40, SF_W - 40);
    f.y = best ? best.y : hy + 24;
    f.gnd = !!best; f.gs = best;
    f.face = f.face || 1;
    sfPush(w, f);
  }

  function sfSpring(f, T, dt, rag) {
    const p = f.p, v = f.v, kg = f.getup > 0 ? .35 : 1;
    for (let i = 0; i < 11; i++) {
      const K = SF_K[i], k = K[0] * kg, c = K[1] * (f.getup > 0 ? .8 : 1);
      v[i * 2] += (k * (T[i * 2] - p[i * 2]) - c * v[i * 2]) * dt;
      v[i * 2 + 1] += (k * (T[i * 2 + 1] - p[i * 2 + 1]) - c * v[i * 2 + 1]) * dt;
      p[i * 2] += v[i * 2] * dt; p[i * 2 + 1] += v[i * 2 + 1] * dt;
    }
    sfBones(f, 2, .85, .3);
  }

  function sfBones(f, it, stiff, hw) {
    const p = f.p;
    for (let n = 0; n < it; n++) {
      for (let b = 0; b < SF_BONES.length; b++) {
        const bo = SF_BONES[b], i = bo[0] * 2, j = bo[1] * 2;
        let dx = p[j] - p[i], dy = p[j + 1] - p[i + 1];
        const d = Math.hypot(dx, dy) || .001;
        if (b === 10 && d >= bo[2]) continue;
        const k = b === 10 ? .25 : stiff, diff = (d - bo[2]) / d * .5 * k;
        dx *= diff; dy *= diff;
        const wi = bo[0] === 2 ? hw : 1, wj = bo[1] === 2 ? hw : 1, tw = wi + wj;
        p[i] += dx * 2 * wi / tw; p[i + 1] += dy * 2 * wi / tw; p[j] -= dx * 2 * wj / tw; p[j + 1] -= dy * 2 * wj / tw;
      }
    }
  }

  function sfRag(w, f, dt) {
    const p = f.p, v = f.v, ox = new Array(22);
    const damp = Math.pow(.62, dt);
    for (let i = 0; i < 11; i++) {
      v[i * 2 + 1] += 1500 * dt; v[i * 2] *= damp; v[i * 2 + 1] *= damp;
      ox[i * 2] = p[i * 2]; ox[i * 2 + 1] = p[i * 2 + 1];
      p[i * 2] += v[i * 2] * dt; p[i * 2 + 1] += v[i * 2 + 1] * dt;
    }
    for (let it = 0; it < 4; it++) {
      sfBones(f, 2, 1, 1);
      for (let i = 0; i < 11; i++) {
        const r = SF_PR[i];
        let x = p[i * 2], y = p[i * 2 + 1];
        for (const s of w.solids) {
          if (s.fs === 3) continue;
          if (x > s.x - r && x < s.x + s.w + r && y > s.y - r && y < s.y + s.h + r) {
            const pl = x + r - s.x, pr = s.x + s.w + r - x, pu = y + r - s.y, pd = s.y + s.h + r - y;
            const m = Math.min(pl, pr, pu, pd);
            if (m === pu) {
              p[i * 2 + 1] = s.y - r;
              p[i * 2] += (ox[i * 2] - p[i * 2]) * .012 + s.dx + (s.belt ? s.belt * dt * .6 : 0);
              if (s.sp) ox[i * 2 + 1] = p[i * 2 + 1] + 9;
            } else if (m === pd) p[i * 2 + 1] = s.y + s.h + r;
            else if (m === pl) p[i * 2] = s.x - r;
            else p[i * 2] = s.x + s.w + r;
            x = p[i * 2]; y = p[i * 2 + 1];
          }
        }
      }
    }
    if (!w.map.open) for (let i = 0; i < 11; i++) p[i * 2] = clamp(p[i * 2], 2, SF_W - 2);
    for (let i = 0; i < 22; i++) v[i] = clamp((p[i] - ox[i]) / dt, -1800, 1800);
  }

  function sfHurt(w, f, dmg, kx, ky, ix, iy, src, type, bone) {
    if (!f.alive) {
      if (f.mode === 'rag') for (let i = 0; i < 11; i++) { f.v[i * 2] += kx * .5; f.v[i * 2 + 1] += ky * .5; }
      return 0;
    }
    if (f.inv > 0) return 0;
    const melee = type === 'punch' || type === 'sword' || type === 'snake';
    let dirx = kx === 0 ? 0 : sgn(kx);
    if (f.blk > 0 && f.bm > 0 && f.mode === 'ctl' && dirx * f.face < 0) {
      dmg *= type === 'blast' ? .35 : .08; kx *= .3; ky *= .3;
      f.bm -= .22 + dmg / 120;
      sfEv(w, ['block', ix, iy, f.face]);
      if (f.bm <= 0) { f.bm = 0; f.stun = Math.max(f.stun, .7); f.blk = 0; sfEv(w, ['guard', f.p[4], f.p[5]]); }
    }
    if (bone === 0 && !melee && type !== 'blast') dmg *= 1.5;
    f.hp -= dmg;
    const km = Math.hypot(kx, ky);
    f.daze += dmg;
    if (f.hp <= 0) { sfKill(w, f, type, kx * 1.1, ky * 1.1, ix, iy); if (src != null && src !== f.slot) { const o = w.fighters.find(q => q.slot === src); if (o) o.kills++; } sfEv(w, ['hit', ix, iy, 1, type]); return dmg; }
    if (f.mode === 'ctl') {
      f.vx += kx; f.vy += ky; if (ky < 0) f.gnd = false;
      f.stun = Math.max(f.stun, Math.min(.4, .12 + dmg * .01));
      f.atkT = 0; f.swing = 0; f.spin = 0;
      for (let i = 0; i < 11; i++) { f.v[i * 2] += kx * (i === 0 ? .55 : .35); f.v[i * 2 + 1] += ky * (i === 0 ? .55 : .35); }
      if (km > 360 || f.daze > 34 || dmg >= 24) { sfToRag(w, f, clamp(.3 + km / 1100, .45, 1.5), kx * .6, ky * .6); f.daze = 0; }
    } else {
      for (let i = 0; i < 11; i++) { f.v[i * 2] += kx * .5; f.v[i * 2 + 1] += ky * .5; }
      f.ragT = Math.max(f.ragT, .35);
    }
    sfEv(w, ['hit', ix, iy, dmg >= 18 ? 2 : 0, type, kx, ky]);
    return dmg;
  }

  function sfThrow(w, f, vx, vy, drop) {
    if (!f.wpn) return;
    const e = { id: w.nid++, k: f.wpn.k, ammo: f.wpn.ammo, x: f.p[12], y: f.p[13] - 4, vx: f.vx + vx, vy: f.vy + vy, rot: f.wa, vr: rr(-12, 12), age: 0, th: drop ? 0 : f.slot, onG: false };
    if (drop) { e.vx = rr(-40, 40); e.vy = -120; }
    w.weapons.push(e);
    f.wpn = null; f.pick = .6; f.spin = 0;
    if (w.weapons.length > 6) w.weapons.shift();
  }

  function sfBoneHit(f, x, y, r) {
    const p = f.p;
    for (let b = 0; b < 10; b++) {
      const bo = SF_BONES[b], i = bo[0] * 2, j = bo[1] * 2;
      const ax = p[i], ay = p[i + 1], bx = p[j], by = p[j + 1], dx = bx - ax, dy = by - ay;
      const l2 = dx * dx + dy * dy || 1, t = clamp(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1);
      const cx = ax + dx * t, cy = ay + dy * t, rad = (t < .5 ? SF_PR[bo[0]] : SF_PR[bo[1]]) + r;
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < rad * rad) return b === 0 ? (t < .6 ? 0 : 1) : bo[1];
    }
    return -1;
  }

  function sfBullet(w, f, k, x, y, a, spd, dmg, kb, life, extra) {
    w.bullets.push(Object.assign({ id: w.nid++, k, x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, o: f.slot, dmg, kb, life, age: 0 }, extra || {}));
  }

  function sfShoot(w, f) {
    const wp = f.wpn, S = SF_WP[wp.k], a = f.wa;
    const dx = Math.cos(a), dy = Math.sin(a);
    let mx = f.p[12] + dx * S.len, my = f.p[13] + dy * S.len;
    if (sfInSolid(w, mx, my)) { mx = f.p[12]; my = f.p[13]; }
    f.fireCd = S.cd;
    wp.ammo--;
    const sp = S.spr, n = S.pel || 1;
    if (wp.k === 'snake') {
      w.snakes.push({ id: w.nid++, x: mx, y: my, vx: dx * 360 + f.vx * .3, vy: dy * 360 - 40, o: f.slot, air: 1, life: 6.5, dir: f.face, bite: 0, bites: 0, ph: 0 });
    } else if (wp.k === 'rocket') {
      sfBullet(w, f, 'rk', mx, my, a, 330, S.dmg, S.kb, 4, { sp: 330, a });
    } else {
      for (let i = 0; i < n; i++) {
        const aa = a + rr(-sp, sp);
        sfBullet(w, f, wp.k === 'sniper' ? 'sn' : 'b', mx, my, aa, S.spd * (n > 1 ? rr(.9, 1.05) : 1), S.dmg, S.kb, n > 1 ? .42 : 1.2, { px: mx, py: my });
      }
    }
    const rec = S.rec * (f.gnd ? .7 : 1);
    if (f.mode === 'ctl') { f.vx -= dx * rec; f.vy -= dy * rec * .35 + (wp.k === 'rocket' || wp.k === 'sniper' ? 20 : 0); f.rc = rec; }
    sfEv(w, ['shot', mx, my, a, wp.k]);
    if (wp.ammo <= 0) f.wpn.empty = .4;
  }

  function sfPunchHit(w, f, reach, hy0, hy1, dmg, kx, ky, type, tag) {
    const hits = f.atkHit || (f.atkHit = []);
    for (const o of w.fighters) {
      if (o === f || hits.includes(o.slot)) continue;
      if (!o.alive) continue;
      let best = -1, bd = 1e9, bx = 0, by = 0;
      for (const i of [0, 1, 2, 4, 6, 8, 10]) {
        const px = o.p[i * 2], py = o.p[i * 2 + 1], dx = (px - f.x) * f.face;
        if (dx > -4 && dx < reach && py > f.y - hy0 && py < f.y - hy1) { if (Math.abs(dx - reach / 2) < bd) { bd = Math.abs(dx - reach / 2); best = i; bx = px; by = py; } }
      }
      if (best >= 0) {
        hits.push(o.slot);
        sfHurt(w, o, dmg, kx * f.face, ky, bx, by, f.slot, type, best);
        f.vx += f.face * 40;
        w.freeze = Math.max(w.freeze, type === 'sword' ? .07 : .05);
        w.shake = Math.max(w.shake, type === 'sword' ? 5 : 3);
      }
    }
  }

  function sfGround(w, x, y0, maxd) {
    let best = null, by = 1e9;
    for (const s of w.solids) {
      if (s.fs === 3 || s.wall) continue;
      if (x > s.x && x < s.x + s.w && s.y >= y0 - 2 && s.y < by && s.y - y0 < maxd) { by = s.y; best = s; }
    }
    return best;
  }

  function sfHazardAt(w, x, y) {
    for (const l of w.lava) if (x > l.x - 2 && x < l.x + l.w + 2 && y >= l.y - 1) return 'lava';
    if (y >= w.rl) return 'lava';
    for (const s of w.spikes) if (x > s.x - 2 && x < s.x + s.w + 2 && y > s.y - 2 && y < s.y + s.h + 2) return 'spike';
    for (const a of w.saws) if (Math.hypot(x - a.x, y - a.y) < a.r + 6) return 'saw';
    return null;
  }

  function sfHazards(w, f) {
    if (!f.alive) return;
    const p = f.p;
    let cause = null;
    for (const i of [0, 1, 2, 4, 6, 8, 10]) {
      const x = p[i * 2], y = p[i * 2 + 1];
      if (i === 4 || i === 6) { if (y < w.rl - 1 && !w.lava.some(l => y > l.y + 6)) continue; }
      const c = sfHazardAt(w, x, y);
      if (c) { cause = c; break; }
    }
    if (!cause) {
      for (const a of w.saws) {
        for (let b = 0; b < 10; b++) {
          const bo = SF_BONES[b], i = bo[0] * 2, j = bo[1] * 2, ax = p[i], ay = p[i + 1], dx = p[j] - ax, dy = p[j + 1] - ay;
          const t = clamp(((a.x - ax) * dx + (a.y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          if (Math.hypot(ax + dx * t - a.x, ay + dy * t - a.y) < a.r + 3) { cause = 'saw'; break; }
        }
        if (cause) break;
      }
    }
    if (cause) { sfKill(w, f, cause, rr(-80, 80), cause === 'lava' ? -200 : -260, p[4], p[5]); return; }
    if (p[5] > 640 || p[4] < -90 || p[4] > SF_W + 90 || p[5] < -400) sfKill(w, f, 'void', 0, 0);
    else if (f.mode === 'ctl' && sfCrushed(w, f) > 0) sfKill(w, f, 'crush', rr(-60, 60), -120);
  }

  function sfExplode(w, x, y, owner) {
    const R = 100;
    sfEv(w, ['boom', x, y]);
    w.shake = Math.max(w.shake, 14); w.freeze = Math.max(w.freeze, .06);
    for (const f of w.fighters) {
      const hx = f.p[4], hy = f.p[5] - 14;
      const d = Math.hypot(hx - x, hy - y);
      if (d > R + 28) continue;
      const fac = clamp(1 - d / (R + 28), 0, 1);
      let ux = (hx - x) / (d || 1), uy = (hy - y) / (d || 1) - .35;
      const um = Math.hypot(ux, uy) || 1; ux /= um; uy /= um;
      const k = 520 + 820 * fac;
      const dmg = (owner === f.slot ? 40 : 66) * fac + 6;
      if (f.alive) {
        sfHurt(w, f, dmg, ux * k * .3, uy * k * .3, hx, hy, owner, 'blast', 2);
        if (f.alive && f.mode === 'ctl') sfToRag(w, f, .9 + fac * .6, ux * k, uy * k);
        else if (f.mode === 'rag') for (let i = 0; i < 11; i++) { f.v[i * 2] += ux * k; f.v[i * 2 + 1] += uy * k; }
        if (!f.alive) for (let i = 0; i < 11; i++) { f.v[i * 2] += ux * k * .8; f.v[i * 2 + 1] += uy * k * .8; }
      } else for (let i = 0; i < 11; i++) { f.v[i * 2] += ux * k; f.v[i * 2 + 1] += uy * k; }
    }
    for (const e of w.weapons) { const d = Math.hypot(e.x - x, e.y - y); if (d < R + 30) { const fc = 1 - d / (R + 30); e.vx += (e.x - x) / (d || 1) * 600 * fc; e.vy += (e.y - y) / (d || 1) * 600 * fc - 200; e.onG = false; } }
    for (const s of w.solids) {
      if (!s.f || s.fs !== 0) continue;
      if (x > s.x - R * .6 && x < s.x + s.w + R * .6 && y > s.y - R * .6 && y < s.y + s.h + R * .6) { s.fs = 1; s.ft = .05; }
    }
  }

  function sfBullets(w, dt) {
    for (let i = w.bullets.length - 1; i >= 0; i--) {
      const b = w.bullets[i];
      b.life -= dt; b.age += dt;
      if (b.k === 'rk') {
        b.sp = Math.min(780, b.sp + 520 * dt); b.vx = Math.cos(b.a) * b.sp; b.vy = Math.sin(b.a) * b.sp;
        if (b.age > .03) sfEv(w, ['smoke', b.x - Math.cos(b.a) * 8, b.y - Math.sin(b.a) * 8]);
      }
      let rm = b.life <= 0;
      if (rm && b.k === 'rk') sfExplode(w, b.x, b.y, b.o);
      if (!rm) {
        const dist = Math.hypot(b.vx, b.vy) * dt, n = Math.max(1, Math.ceil(dist / 4.5));
        const stx = b.vx * dt / n, sty = b.vy * dt / n;
        for (let s = 0; s < n && !rm; s++) {
          b.x += stx; b.y += sty;
          if (sfInSolid(w, b.x, b.y)) {
            b.x -= stx; b.y -= sty; rm = true;
            sfEv(w, ['spark', b.x, b.y, Math.atan2(-sty, -stx)]);
            if (b.k === 'rk') sfExplode(w, b.x, b.y, b.o);
            break;
          }
          if (b.x < -80 || b.x > SF_W + 80 || b.y > SF_H + 200 || b.y < -500) { rm = true; break; }
          for (const f of w.fighters) {
            if (f.slot === b.o && b.age < .25) continue;
            if (!f.alive && f.mode !== 'rag') continue;
            if (b.hit && b.hit.includes(f.slot)) continue;
            const bone = sfBoneHit(f, b.x, b.y, 1.5);
            if (bone < 0) continue;
            if (b.k === 'rk') { sfExplode(w, b.x, b.y, b.o); rm = true; break; }
            const m = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / m, uy = b.vy / m;
            sfHurt(w, f, b.dmg, ux * b.kb, uy * b.kb - b.kb * .15, b.x, b.y, b.o, 'bullet', bone);
            if (f.alive && b.k !== 'sn') { const j = bone * 2; f.v[j] += ux * b.kb * .8; f.v[j + 1] += uy * b.kb * .8; }
            if (b.k === 'sn') { (b.hit || (b.hit = [])).push(f.slot); w.freeze = Math.max(w.freeze, .05); w.shake = Math.max(w.shake, 6); }
            else { rm = true; break; }
          }
        }
      }
      if (rm) w.bullets.splice(i, 1);
    }
  }

  function sfSnakes(w, dt) {
    for (let i = w.snakes.length - 1; i >= 0; i--) {
      const sn = w.snakes[i];
      sn.life -= dt; sn.bite -= dt; sn.ph += dt * 9;
      if (sn.life <= 0 || sn.y > SF_H + 100) { w.snakes.splice(i, 1); continue; }
      let tgt = null, bd = 1e9;
      for (const f of w.fighters) { if (!f.alive || f.slot === sn.o) continue; const d = Math.hypot(f.p[4] - sn.x, f.p[5] - sn.y); if (d < bd) { bd = d; tgt = f; } }
      if (sn.air) {
        sn.vy += 1100 * dt; sn.x += sn.vx * dt; sn.y += sn.vy * dt;
        if (sfInSolid(w, sn.x, sn.y)) {
          const s = sfInSolid(w, sn.x, sn.y);
          if (sn.vy > 0 && sn.y - s.y < 14) { sn.y = s.y; sn.air = 0; sn.vy = 0; sn.vx = 0; }
          else { sn.x -= sn.vx * dt; sn.vx *= -.3; sn.y -= sn.vy * dt; sn.vy = Math.max(0, sn.vy); }
        }
        if (sn.x < 10 || sn.x > SF_W - 10) sn.vx *= -.5;
      } else {
        const dir = tgt ? sgn(tgt.p[4] - sn.x) : sn.dir;
        sn.dir = dir || sn.dir;
        sn.vy += 1100 * dt;
        sn.x += sn.dir * 105 * dt; sn.y += sn.vy * dt;
        const g = sfGround(w, sn.x, sn.y - 8, 20);
        if (g && sn.vy >= 0) { sn.y = g.y; sn.vy = 0; sn.gs = g; }
        else if (!g && sn.vy === 0) sn.vy = 1;
        const wl = sfInSolid(w, sn.x + sn.dir * 6, sn.y - 6);
        if (wl) { sn.x -= sn.dir * 105 * dt; if (tgt && tgt.p[5] < sn.y - 20) sn.vy = -380; else sn.dir = -sn.dir; }
        if (tgt && Math.abs(tgt.p[5] - sn.y) > 60 && tgt.p[5] < sn.y && Math.abs(tgt.p[4] - sn.x) < 30 && sn.vy === 0) sn.vy = -380;
      }
      if (tgt && sn.bite <= 0) {
        for (const f of w.fighters) {
          if (!f.alive || f.slot === sn.o) continue;
          if (Math.hypot(f.p[2] - sn.x, f.p[3] - sn.y) < 36 || Math.hypot(f.p[8] - sn.x, f.p[9] - sn.y) < 12 || Math.hypot(f.p[16] - sn.x, f.p[17] - sn.y) < 12 || Math.hypot(f.p[20] - sn.x, f.p[21] - sn.y) < 12) {
            sn.bite = .6; sn.bites++;
            sfHurt(w, f, 12, sgn(f.x - sn.x) * 140, -190, sn.x, sn.y - 6, sn.o, 'snake', 8);
            sfEv(w, ['bite', sn.x, sn.y]);
            if (sn.bites >= 3) sn.life = 0;
            break;
          }
        }
      }
    }
  }

  function sfWeaponsStep(w, dt) {
    for (let i = w.weapons.length - 1; i >= 0; i--) {
      const e = w.weapons[i];
      e.age += dt;
      if (!e.onG) {
        e.vy = Math.min(900, e.vy + 1400 * dt);
        e.x += e.vx * dt; const y0 = e.y; e.y += e.vy * dt; e.rot += e.vr * dt;
        for (const s of w.solids) {
          if (s.fs === 3) continue;
          if (e.x > s.x && e.x < s.x + s.w && e.y > s.y && e.y < s.y + s.h) {
            if (e.vy >= 0 && y0 <= s.y + 4 + Math.max(0, s.dy)) { e.y = s.y; e.vy *= -.25; e.vx *= .6; if (Math.abs(e.vy) < 40) { e.vy = 0; e.onG = true; e.th = 0; e.rot = 0; e.vr = 0; e.gs = s; } }
            else { e.x -= e.vx * dt; e.vx *= -.4; }
          }
        }
      } else {
        const s = e.gs;
        if (!s || s.fs === 3 || !(e.x > s.x && e.x < s.x + s.w)) e.onG = false;
        else { e.x += s.dx; e.y = s.y; }
      }
      if (e.y > SF_H + 80 || e.y > w.rl || w.lava.some(l => e.y > l.y && e.x > l.x && e.x < l.x + l.w)) { w.weapons.splice(i, 1); continue; }
      if (e.th && !e.onG) {
        for (const f of w.fighters) {
          if (f.slot === e.th && e.age < .25 || !f.alive || f.slot === e.th) continue;
          if (Math.hypot(f.p[2] - e.x, f.p[3] - e.y) < 16 && Math.hypot(e.vx, e.vy) > 250) {
            sfHurt(w, f, 7, sgn(e.vx) * 200, -120, e.x, e.y, e.th, 'punch', 1);
            e.vx *= -.2; e.th = 0;
          }
        }
      }
    }
    for (let i = w.crates.length - 1; i >= 0; i--) {
      const c = w.crates[i];
      if (c.st === 0) {
        c.vy = Math.min(190, c.vy + 260 * dt); c.y += c.vy * dt; c.sw = Math.sin(w.t * 3 + c.id) * .25;
        let land = null;
        for (const s of w.solids) { if (s.fs === 3) continue; if (c.x > s.x - 8 && c.x < s.x + s.w + 8 && c.y + 12 > s.y && c.y + 12 < s.y + 14 + Math.max(0, s.dy)) { land = s; break; } }
        if (land) { c.y = land.y - 12; c.st = 1; c.t = .35; sfEv(w, ['crate', c.x, land.y]); }
        else for (const f of w.fighters) {
          if (!f.alive || f.mode !== 'ctl') continue;
          if (Math.abs(f.p[2] - c.x) < 14 && c.y + 12 > f.p[1] - 8 && c.y < f.p[5] && c.vy > 60) { sfHurt(w, f, 7, 0, 120, c.x, c.y, -1, 'bullet', 0); c.st = 1; c.t = .1; sfEv(w, ['crate', c.x, c.y]); break; }
        }
        if (c.y > SF_H + 60 || c.y + 12 > w.rl) w.crates.splice(i, 1);
      } else {
        c.t -= dt;
        if (c.t <= 0) {
          w.weapons.push({ id: w.nid++, k: c.k, ammo: SF_WP[c.k].ammo, x: c.x, y: c.y + 4, vx: rr(-30, 30), vy: -260, rot: 0, vr: 0, age: 0, th: 0, onG: false });
          sfEv(w, ['open', c.x, c.y]);
          w.crates.splice(i, 1);
          if (w.weapons.length > 6) w.weapons.shift();
        }
      }
    }
    w.dropT -= dt;
    if (w.dropT <= 0 && w.drops > 0) {
      w.dropT = rr(5, 8) / w.drops;
      if (w.weapons.length + w.crates.length < 5) {
        const m = w.map, x0 = m.dx ? m.dx[0] : 70, x1 = m.dx ? m.dx[1] : 890;
        for (let tr = 0; tr < 8; tr++) {
          const x = rr(x0, x1);
          const g = sfGround(w, x, -100, 1000);
          if (!g || g.y < 120 && g.fs !== 0 && 0) continue;
          if (sfHazardAt(w, x, g.y - 4)) continue;
          let tot = 0; SF_WK.forEach(k => { tot += SF_WP[k].w; });
          let r = Math.random() * tot, kk = SF_WK[0];
          for (const k of SF_WK) { r -= SF_WP[k].w; if (r <= 0) { kk = k; break; } }
          w.crates.push({ id: w.nid++, x, y: -30, vy: 0, k: kk, st: 0, t: 0, sw: 0 });
          break;
        }
      }
    }
  }

  function sfFighter(w, f, dt) {
    f.t += dt;
    for (const k of ['stun', 'atkCd', 'fireCd', 'pick', 'getup', 'inv', 'win']) if (f[k] > 0) f[k] = Math.max(0, f[k] - dt);
    f.daze = Math.max(0, f.daze - 18 * dt);
    f.land = Math.max(0, f.land - dt * 5);
    f.rc *= Math.pow(.01, dt);
    if (f.swing > 0) f.swing = Math.max(0, f.swing - dt);
    if (f.wpn && f.wpn.empty) { f.wpn.empty -= dt; if (f.wpn.empty <= 0) { f.wpn = null; f.pick = .4; } }
    const T = f.tg || (f.tg = new Array(22).fill(0));
    if (!f.alive) { sfRag(w, f, dt); sfHazardsDead(w, f); return; }
    if (f.mode === 'rag') {
      f.ragT -= dt;
      sfRag(w, f, dt);
      const sp = Math.hypot(f.v[4], f.v[5]);
      if (f.ragT <= 0 && sp < 160) sfRecover(w, f);
      sfHazards(w, f);
      f.wa = Math.atan2(f.p[13] - f.p[11], f.p[12] - f.p[10]);
      return;
    }
    const i = w.noIn ? { l: 0, r: 0, u: 0, d: 0, j: 0, a: 0, b: 0, x: 0, ang: null } : f.in;
    const stunned = f.stun > 0;
    const S = f.wpn && SF_WP[f.wpn.k];
    const gun = S && !S.melee;
    const ap = i.a && !f.ah, xp = i.x && !f.xh;
    f.ah = i.a; f.xh = i.x;
    let mx = stunned ? 0 : (i.r - i.l);
    const wantBlock = i.b && !stunned && !(S && !S.melee && f.fireCd > 0 && 0);
    if (wantBlock && f.bm > 0 && f.atkT <= 0 && f.swing <= 0) { f.blk = 1; f.bm = Math.max(0, f.bm - dt / 2.2); if (f.bm <= 0) { f.blk = 0; f.stun = Math.max(f.stun, .5); sfEv(w, ['guard', f.p[4], f.p[5]]); } }
    else { f.blk = 0; f.bm = Math.min(1, f.bm + dt / 3); }
    let a = f.face > 0 ? 0 : Math.PI;
    if (i.ang != null) a = i.ang;
    else if (gun && i.a) { if (i.u) a = f.face > 0 ? -1.15 : -Math.PI + 1.15; else if (i.d) a = f.face > 0 ? .9 : Math.PI - .9; }
    f.aim = a;
    f.wa = angLerp(f.wa, a, 1 - Math.exp(-40 * dt));
    if (!stunned && f.atkT <= 0 && f.swing <= 0) {
      if ((gun || (S && S.melee && i.ang != null)) && f.wpn) f.face = Math.cos(a) >= 0 ? 1 : -1;
      else if (mx !== 0) f.face = mx;
      else if (i.ang != null && !f.wpn) f.face = Math.cos(a) >= 0 ? 1 : -1;
    }
    let spd = 205 * (f.blk > 0 ? .3 : 1) * (f.spin > .3 ? .5 : 1) * (f.atkT > 0 ? .55 : 1);
    const acc = f.gnd ? 2800 : 1500;
    const tv = mx * spd;
    if (mx !== 0 && (Math.sign(f.vx) !== mx || Math.abs(f.vx) < Math.abs(tv))) f.vx += clamp(tv - f.vx, -acc * dt, acc * dt);
    else if (mx === 0 || Math.abs(f.vx) > Math.abs(tv)) f.vx -= clamp(f.vx, -(f.gnd ? 2400 : 260) * dt, (f.gnd ? 2400 : 260) * dt);
    if (f.gnd && f.gs && f.gs.belt) f.vx += f.gs.belt * dt * 6, f.vx = clamp(f.vx, -spd - 120, spd + 120);
    if (f.gnd) { f.coy = .09; if (Math.abs(f.vx) > 10) f.ph += Math.abs(f.vx) * dt * .085 * (f.face * sgn(f.vx) < 0 ? 1 : 1); }
    else f.coy = Math.max(0, f.coy - dt);
    const jp = i.j && !f.jh && !stunned;
    f.jh = i.j;
    if (jp) f.jb = .13; else f.jb = Math.max(0, f.jb - dt);
    f.wallc = 0;
    if (!f.gnd && f.wall && mx === f.wall && f.vy > -50 && !stunned) { f.wallc = f.wall; }
    if (f.jb > 0 && !stunned) {
      if (f.gnd || f.coy > 0) {
        f.vy = -565; f.gnd = false; f.coy = 0; f.jb = 0; f.land = 0;
        if (f.gs && f.gs.f && f.gs.fs === 0) { f.gs.fs = 1; f.gs.ft = .6; }
        if (f.gs && f.gs.sp) f.vy = -980;
        sfEv(w, ['jump', f.x, f.y]);
      } else if (f.wall && !f.gnd) {
        f.vy = -545; f.vx = -f.wall * 290; f.face = -f.wall; f.jb = 0; f.wallc = 0; f.wall = 0;
        sfEv(w, ['wjump', f.x, f.y - 20]);
      }
    }
    if (!i.j && f.vy < -260 && !f.gnd) f.vy *= Math.pow(.0002, dt);
    f.vy = Math.min(920, f.vy + 1500 * dt * (f.wallc ? .2 : 1));
    if (f.wallc && f.vy > 75) f.vy = 75;
    if (f.gnd && f.gs && f.gs.f && f.gs.fs === 0 && !w.noIn) { f.gs.fs = 1; f.gs.ft = 1.3; }
    if (f.gnd && f.gs && f.gs.sp && !f.gs.sprung) { f.vy = -980; f.gs.sprung = 1; f.gnd = false; sfEv(w, ['spring', f.x, f.y]); }
    if (f.gs && f.gs.sp && f.gnd) f.gs.sprung = 0;
    if (f.gnd && f.gs) { f.x += f.gs.dx; f.y += f.gs.dy; }
    if (!stunned && xp && f.wpn) { sfThrow(w, f, Math.cos(a) * 380, Math.sin(a) * 380 - 140, false); }
    if (!stunned && f.blk <= 0) {
      if (!f.wpn) {
        if (i.a && f.atkCd <= 0) { f.atkT = .26; f.atkCd = .3; f.atkHand ^= 1; f.atkHit = []; f.vx += f.face * 90; sfEv(w, ['whoosh', f.x, f.y - 30]); }
      } else if (S.melee) {
        if (i.a && f.atkCd <= 0 && f.swing <= 0) { f.swing = .36; f.atkCd = S.cd; f.atkHit = []; f.vx += f.face * 120; sfEv(w, ['swing', f.x, f.y - 30, f.face]); }
      } else {
        if (S.spin) { if (i.a) f.spin = Math.min(1, f.spin + dt / S.spin); else f.spin = Math.max(0, f.spin - dt * 2); }
        const ready = f.fireCd <= 0 && f.wpn.ammo > 0 && !f.wpn.empty && (!S.spin || f.spin >= 1);
        if (ready && (S.auto ? i.a : ap)) sfShoot(w, f);
        else if (ap && f.wpn.ammo <= 0) sfEv(w, ['click', f.x, f.y]);
      }
    }
    if (f.atkT > 0) {
      f.atkT -= dt;
      if (f.atkT < .17 && f.atkT > .06) sfPunchHit(w, f, 30, 52, 6, 11, 255, -165, 'punch');
    }
    if (f.swing > 0) {
      if (f.swing < .28 && f.swing > .12) sfPunchHit(w, f, 62, 64, -4, 30, 470, -250, 'sword');
    }
    sfCtlMove(w, f, dt);
    sfPush(w, f);
    for (const o of w.fighters) {
      if (o === f || !o.alive || o.mode !== 'ctl') continue;
      const dx = f.x - o.x;
      if (Math.abs(dx) < 11 && Math.abs(f.y - o.y) < 40) { const pu = (11 - Math.abs(dx)) * .5 * (dx >= 0 ? 1 : -1); f.x += pu; o.x -= pu; }
    }
    sfPush(w, f);
    if (!w.map.open) f.x = clamp(f.x, SF_HW + 1, SF_W - SF_HW - 1);
    if (!f.wpn && f.pick <= 0) {
      for (let q = 0; q < w.weapons.length; q++) {
        const e = w.weapons[q];
        if (Math.abs(e.x - f.x) < 20 && e.y > f.y - 52 && e.y < f.y + 12 && !(e.th && e.age < .3)) { f.wpn = { k: e.k, ammo: e.ammo }; w.weapons.splice(q, 1); f.pick = .3; sfEv(w, ['pick', f.x, f.y - 30, e.k]); break; }
      }
    }
    sfPose(f, T);
    sfSpring(f, T, dt);
    sfHazards(w, f);
  }

  function sfHazardsDead(w, f) {
    const p = f.p;
    for (const i of [2, 5]) {
      const c = sfHazardAt(w, p[i * 2], p[i * 2 + 1]);
      if (c === 'lava' && !f.burned) { f.burned = 1; sfEv(w, ['burn', p[4], p[5]]); }
      if (c === 'saw' && !f.sawn) { f.sawn = 1; sfEv(w, ['gore', p[4], p[5], 14]); }
    }
    if (p[5] > 700) { for (let i = 0; i < 22; i++) f.v[i] = 0; }
  }

  function sfStep(w, dt) {
    if (w.freeze > 0) { w.freeze -= dt; return; }
    w.t += dt;
    w.shake = Math.max(0, w.shake - 30 * dt);
    sfSolids(w, dt);
    sfWeaponsStep(w, dt);
    for (const f of w.fighters) sfFighter(w, f, dt);
    sfBullets(w, dt);
    sfSnakes(w, dt);
  }

  function sfLos(w, x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 8);
    for (let i = 1; i < n; i++) if (sfInSolid(w, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
    return true;
  }

  function sfColumn(w, x, y) {
    const g = sfGround(w, x, y - 36, 230);
    if (!g) return null;
    if (sfHazardAt(w, x, g.y - 3) || sfHazardAt(w, x, g.y - 20)) return null;
    return g;
  }

  function sfBotJumpable(w, f, dir) {
    for (let d = 30; d <= 150; d += 12) {
      const g = sfGround(w, f.x + dir * d, f.y - 90, 330);
      if (!g || sfHazardAt(w, f.x + dir * d, g.y - 3) || sfInSolid(w, f.x + dir * d, g.y - 30)) continue;
      const dh = f.y - g.y;
      if (dh > 96) continue;
      const reach = 205 * (565 + Math.sqrt(565 * 565 - 3000 * dh)) / 1500 - 22;
      if (d <= reach) return d;
    }
    return 0;
  }

  function sfSafePath(w, f, mx, jump) {
    let x = f.x, y = f.y, vx = mx ? mx * 205 : f.gnd ? 0 : f.vx * .6, vy = jump && f.gnd ? -565 : f.gnd ? 0 : f.vy, gnd = f.gnd && !jump;
    for (let k = 0; k < 30; k++) {
      if (gnd) {
        x += vx * .025;
        const g = sfGround(w, x, y - 36, 48);
        if (g) y = g.y; else { gnd = false; vy = 0; }
      } else {
        const py = y;
        vy += 37.5; x += vx * .025; y += vy * .025;
        if (vy > 0) { const g = sfGround(w, x, py - 2, y - py + 6); if (g && y >= g.y) { y = g.y; gnd = true; } }
      }
      if (y > 600 || x < -60 || x > SF_W + 60 || sfHazardAt(w, x, y - 3) || sfHazardAt(w, x, y - 26) || sfHazardAt(w, x, y - 48)) return false;
      if (gnd && k > 9) return true;
    }
    return gnd || !!sfColumn(w, x, y);
  }
  function sfBotThink(w, f) {
    const b = f.bot, L = SF_BOT[clamp((f.lvl || 3) - 1, 0, 4)];
    b.err = rr(-L.err, L.err); b.ot = w.t; b.bf = 0;
    b.reflex = Math.random() < 1 - (1 - L.haz) * .3;
    const foes = w.fighters.filter(o => o !== f && o.alive);
    const x = f.x, y = f.y, hy = f.p[5];
    let tgt = null, bd = 1e9;
    for (const o of foes) {
      let d = Math.hypot(o.p[4] - x, o.p[5] - hy);
      if (f.lvl >= 4) d += o.hp * .8;
      if (d < bd) { bd = d; tgt = o; }
    }
    b.tgt = tgt ? tgt.slot : -1;
    b.mx = 0; b.fire = 0; b.blk = 0; b.jmp = 0;
    const S = f.wpn && SF_WP[f.wpn.k];
    let goalX = null, fetch = null;
    if (!f.wpn && w.weapons.length && Math.random() < L.wpn) {
      let wd = 1e9;
      for (const e of w.weapons) { const d = Math.abs(e.x - x) + Math.abs(e.y - y) * 1.6; if (d < wd) { wd = d; fetch = e; } }
      if (fetch && !(tgt && bd < 90 && Math.random() < .6)) goalX = fetch.x; else fetch = null;
    }
    if (!f.wpn && !fetch && w.crates.length && Math.random() < L.wpn * .6) {
      const c = w.crates.reduce((a, q) => !a || Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a, null);
      if (c && Math.abs(c.x - x) < 300) goalX = c.x;
    }
    if (!tgt) { b.goal = goalX; b.mx = goalX != null ? sgn(goalX - x) * (Math.abs(goalX - x) > 8 ? 1 : 0) : 0; return; }
    const tx = tgt.p[4], ty = tgt.p[5], dx = tx - x, dy = ty - hy, dist = Math.hypot(dx, dy);
    let want = 'melee', ideal = 24;
    if (S && !S.melee && f.wpn.ammo > 0) {
      want = 'range';
      ideal = { pistol: 250, uzi: 200, shotgun: 120, sniper: 420, minigun: 250, rocket: 280, snake: 200 }[f.wpn.k] || 220;
    } else if (S && S.melee) ideal = 46;
    if (goalX == null) {
      if (want === 'range') {
        if (dist > ideal + 50) goalX = tx;
        else if (dist < ideal - 70) goalX = x - sgn(dx) * 200;
        else goalX = x;
      } else goalX = tx - sgn(dx) * (ideal - 8);
    }
    if (Math.random() > L.aggr && want === 'melee' && dist > 120) goalX = x;
    let mx = Math.abs(goalX - x) > 7 ? sgn(goalX - x) : 0;
    const gx = mx;
    if (f.gnd && mx !== 0) {
      const lookD = [18, 34, 52, 72];
      let blocked = 0, gap = 0;
      for (const d of lookD) {
        if (sfInSolid(w, x + mx * d, y - 14) && !sfInSolid(w, x + mx * d, y - 70)) blocked = Math.max(blocked, d);
        else if (sfInSolid(w, x + mx * d, y - 14)) blocked = -d;
        if (!sfColumn(w, x + mx * d, y)) { gap = d; break; }
      }
      if (blocked > 0 && Math.random() < L.jmp) b.jmp = 1;
      else if (blocked < 0) { if (f.wall === mx && Math.random() < L.wall) b.jmp = 1; else if (Math.random() < L.wall) b.jmp = 1; else mx = 0; }
      if (gap) {
        const jd = sfBotJumpable(w, f, mx);
        if (jd && gap <= 34 && Math.random() < Math.min(1, L.jmp + .3)) b.jmp = 1;
        else if (jd && gap > 34) b.mx0 = 1;
        else if (Math.random() < 1 - (1 - L.haz) * .3) mx = 0;
      }
      for (const a of w.saws) {
        if (Math.abs(a.x - (x + mx * 40)) < 70 && Math.abs(a.y - (y - 20)) < 56 && L.haz > Math.random()) {
          if (a.y > y - 40 && Math.abs(a.x - x) < 80) b.jmp = 1; else mx = 0;
        }
      }
    }
    if (f.gnd && goalX != null && w.fighters.length) {
      const ty2 = fetch ? fetch.y : ty + 22;
      if (ty2 < y - 56 && Math.abs(goalX - x) < 400) {
        let bestS = null, bs = 1e9;
        for (const s of w.solids) {
          if (s.fs === 3 || s.wall) continue;
          if (s.y > y - 28 || s.y < y - 104) continue;
          const nx = clamp(x, s.x - 10, s.x + s.w + 10), dd = Math.abs(nx - x) + Math.abs(s.x + s.w / 2 - goalX) * .3;
          if (dd < bs && (sfColumn(w, s.x + s.w / 2, s.y - 40))) { bs = dd; bestS = s; }
        }
        if (bestS) {
          const nx = clamp(x, bestS.x + 4, bestS.x + bestS.w - 4);
          mx = Math.abs(nx - x) > 18 ? sgn(nx - x) : 0;
          if (Math.abs(nx - x) < 40 || (Math.abs(x - (bestS.x - 8)) < 30 || Math.abs(x - (bestS.x + bestS.w + 8)) < 30)) { if (f.y - bestS.y > 20) b.jmp = 1; }
          if (mx === 0 && f.y - bestS.y > 20) b.jmp = 1;
          b.up = bestS;
        } else if (dist > 80 && Math.random() < L.wall) { mx = sgn(dx); b.jmp = 1; }
      }
    }
    if (!f.gnd) {
      if (f.vy > 300 && mx !== 0 && !sfColumn(w, x + mx * 20, y) && sfColumn(w, x, y)) mx = 0;
      const fall = !sfColumn(w, x + f.vx * .25, y + 40);
      if (fall && f.vy > 150) { const ln = sfBotJumpable(w, f, sgn(dx) || 1); if (ln) mx = sgn(dx) || 1; else { const l2 = sfBotJumpable(w, f, -(sgn(dx) || 1)); if (l2) mx = -(sgn(dx) || 1); } }
      if (f.wall && L.wall > Math.random() && (hy > ty || fetch)) { mx = f.wall; b.jmp = f.vy > -100 ? 1 : 0; }
    }
    b.mx = mx;
    if (want === 'melee' && S && S.melee || want === 'melee') {
      const reach = S && S.melee ? 62 : 30;
      if (Math.abs(dx) * 1 < reach + 4 + (L.pw || 0) && Math.abs(dy) < 44 + (L.pw || 0) * .4 && foes.length) { b.fire = 1; f.face = sgn(dx) || f.face; }
      if (dist < 70 && tgt.atkT > 0 && Math.random() < (L.hard ? L.mb : L.blk)) { b.blk = 1; b.mx = 0; }
      if (dist < 50 && Math.random() < .25 * L.aggr) b.fire = 1;
    } else if (want === 'range') {
      const los = sfLos(w, f.p[4], f.p[3], tx, ty);
      const rangeOk = f.wpn.k === 'shotgun' ? dist < 230 : f.wpn.k === 'rocket' ? dist > 80 : true;
      if (los && rangeOk) b.fire = 1;
      if (f.wpn.k === 'minigun' && los) b.fire = 1;
      if (tgt.atkT > 0 && dist < 70 && Math.random() < L.blk * .6) { b.blk = 1; b.fire = 0; }
    }
    if (tgt.wpn && SF_WP[tgt.wpn.k] && !SF_WP[tgt.wpn.k].melee && L.blk > .5 && dist < 260 && Math.random() < L.blk * .25 && want !== 'range') { b.blk = 1; }
    if (b.fire && Math.random() > (.5 + L.aggr * .5) && want === 'melee') b.fire = 0;
    if (L.hard && f.bm > .25) {
      for (const q of w.bullets) {
        if (q.o === f.slot) continue;
        const rx = x - q.x, ry = y - 26 - q.y, s2 = q.vx * q.vx + q.vy * q.vy;
        if (s2 < 1) continue;
        const tt = (rx * q.vx + ry * q.vy) / s2;
        if (tt < 0 || tt > .5) continue;
        if (Math.abs(rx - q.vx * tt) < 18 && Math.abs(ry - q.vy * tt) < 36) { b.blk = 1; b.bf = -sgn(q.vx) || 1; b.fire = 0; b.mx = 0; break; }
      }
    }
    b.tx = tx; b.ty = ty; b.tvx = tgt.mode === 'ctl' ? tgt.vx : (tgt.v[4] || 0); b.tvy = tgt.mode === 'ctl' ? tgt.vy : (tgt.v[5] || 0);
    b.dist = dist;
  }

  function sfBotRun(w, f, dt) {
    if (!f.bot) f.bot = { t: rr(0, .3), tgt: -1, mx: 0, fire: 0, blk: 0, jmp: 0, jh: 0, aimA: 0, err: 0, lx: f.x, stuck: 0, up: null, goal: null };
    const b = f.bot, i = f.in, L = SF_BOT[clamp((f.lvl || 3) - 1, 0, 4)];
    if (!f.alive || f.mode !== 'ctl') { i.l = i.r = i.j = i.a = i.b = i.u = i.d = 0; i.ang = null; return; }
    b.t -= dt;
    if (L.hard) {
      if (b.t <= 0) {
        b.t = L.rt * rr(.7, 1.2);
        const H = b.h || (b.h = []);
        H.push({
          t: w.t,
          F: w.fighters.map(o => o === f ? null : { slot: o.slot, alive: o.alive, hp: o.hp, x: o.p[4], y: o.p[5], vx: o.mode === 'ctl' ? o.vx : (o.v[4] || 0), vy: o.mode === 'ctl' ? o.vy : (o.v[5] || 0), atkT: o.atkT, wpn: o.wpn ? { k: o.wpn.k, ammo: o.wpn.ammo } : null }),
          B: w.bullets.map(q => ({ o: q.o, x: q.x, y: q.y, vx: q.vx, vy: q.vy }))
        });
        while (H.length > 1 && H[1].t <= w.t - L.lag) H.shift();
        const O = H[0], age = w.t - O.t, rf = w.fighters, rb = w.bullets;
        w.fighters = rf.map((o, k) => {
          const g = O.F[k];
          return o === f || !g ? f : { slot: g.slot, alive: g.alive, hp: g.hp, p: [0, 0, 0, 0, g.x + g.vx * age, g.y + g.vy * age * .5], mode: 'ctl', vx: g.vx, vy: g.vy, v: [], atkT: Math.max(0, g.atkT - age), wpn: g.wpn };
        });
        w.bullets = O.B.map(q => ({ o: q.o, x: q.x + q.vx * age, y: q.y + q.vy * age, vx: q.vx, vy: q.vy }));
        sfBotThink(w, f);
        w.fighters = rf; w.bullets = rb;
        if (b.jmp && b.jh <= 0) { b.jh = .32; b.jgap = 0; }
      }
    } else if (b.t <= 0) { b.t = L.rt * rr(.6, 1.3); sfBotThink(w, f); if (b.jmp && b.jh <= 0) { b.jh = .32; b.jgap = 0; } }
    if (b.jh > 0) { b.jh -= dt; }
    if (f.gnd && b.mx && b.reflex && b.jh <= 0) {
      if (!sfColumn(w, f.x + b.mx * 15, f.y)) {
        const jd = sfBotJumpable(w, f, b.mx);
        if (jd && Math.random() < Math.min(1, L.jmp + .3)) b.jh = .34;
        else if (!jd) { b.mx = 0; f.vx *= .5; }
      }
    }
    if (b.reflex) {
      for (const a of w.saws) {
        const ax = a.x - f.x;
        if (Math.abs(ax) < 105 && a.y + a.r > f.y - SF_HH - 6 && a.y - a.r < f.y + 4) {
          const low = a.y > f.y - 44;
          if (!f.gnd) { if (b.jdir) b.mx = b.jdir; }
          else if (low && Math.abs(ax) > 38 && Math.abs(ax) < 100 && b.jh <= 0 && Math.random() < L.jmp * .08 + .02) { b.jh = .34; b.jdir = sgn(ax); b.mx = b.jdir; }
          else if (b.jh <= 0) { b.mx = -sgn(ax) || 1; b.jdir = 0; }
        }
      }
    }
    if (f.gnd && f.gs && f.gs.f && f.gs.fs === 1 && b.jh <= 0 && b.reflex) {
      const pd = sgn((b.tx != null ? b.tx : 480) - f.x) || 1;
      const dd = sfBotJumpable(w, f, pd) ? pd : sfBotJumpable(w, f, -pd) ? -pd : 0;
      if (dd) { b.mx = dd; b.air = dd; b.jh = .34; }
    }
    if (f.gnd) { if (b.jh <= 0) b.air = 0; } else if (b.air) b.mx = b.air;
    b.stuck += Math.abs(f.x - b.lx) < .6 * dt * 60 && b.mx ? dt : -b.stuck;
    b.lx = f.x;
    if (b.stuck > .7) { b.stuck = 0; if (sfColumn(w, f.x + b.mx * 30, f.y) || sfBotJumpable(w, f, b.mx)) b.jh = .3; b.t = 0; }
    i.l = b.mx < 0 ? 1 : 0; i.r = b.mx > 0 ? 1 : 0;
    i.j = b.jh > .08 ? 1 : 0;
    if (L.hard && L.safe) {
      const j0 = i.j && f.gnd ? 1 : 0, m0 = b.mx;
      if (!sfSafePath(w, f, m0, j0)) {
        const alt = f.gnd ? [[m0, 1 - j0], [0, 0], [-m0 || 1, 0], [-m0 || -1, 0], [-m0 || 1, 1], [0, 1]] : [[0, 0], [-m0 || 1, 0], [-m0 || -1, 0]];
        for (const c of alt) if (sfSafePath(w, f, c[0], c[1])) { i.l = c[0] < 0 ? 1 : 0; i.r = c[0] > 0 ? 1 : 0; if (f.gnd) i.j = c[1]; break; }
      }
    }
    i.b = b.blk ? 1 : 0;
    const S = f.wpn && SF_WP[f.wpn.k];
    if (S && !S.melee) {
      const tx = b.tx, ty = b.ty;
      if (tx != null) {
        const spd = S.spd || 600, t = clamp(b.dist / spd, 0, .8);
        const age = L.hard ? clamp(w.t - (b.ot || w.t), 0, .4) : 0;
        const px = tx + (b.tvx || 0) * (L.hard ? age + t : t * .6), py = ty - 8 + (b.tvy || 0) * (L.hard ? (age + t) * .6 : t * .5) + (f.wpn.k === 'rocket' || f.wpn.k === 'snake' ? -b.dist * .05 : 0);
        const want = Math.atan2(py - f.p[3], px - f.p[2]) + b.err;
        b.aimA = angLerp(b.aimA, want, 1 - Math.exp(-dt * (4 + L.haz * 12)));
        i.ang = b.aimA;
        const diff = Math.abs(((want - b.aimA + Math.PI) % TAU + TAU) % TAU - Math.PI);
        i.a = b.fire && diff < .22 + L.err ? 1 : 0;
        if (f.wpn.k === 'minigun' && b.fire) i.a = diff < .5 ? 1 : 0;
      } else { i.ang = null; i.a = 0; }
    } else {
      i.ang = L.hard && b.blk && b.bf ? (b.bf > 0 ? 0 : Math.PI) : null;
      i.a = b.fire ? 1 : 0;
      if (S && S.melee && b.fire && b.dist < 80) i.a = 1;
    }
    i.x = 0; i.u = 0; i.d = 0;
  }

  const sfBgCache = {};
  function sfBg(mi) {
    if (sfBgCache[mi]) return sfBgCache[mi];
    const m = SF_MAPS[mi], c = document.createElement('canvas');
    c.width = SF_W; c.height = SF_H;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, SF_H);
    gr.addColorStop(0, m.bg[0]); gr.addColorStop(1, m.bg[1]);
    g.fillStyle = gr; g.fillRect(0, 0, SF_W, SF_H);
    let sd = mi * 7919 + 13;
    const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    g.fillStyle = 'rgba(255,255,255,.16)';
    for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(rn() * SF_W, rn() * SF_H * .8, 40 + rn() * 110, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.06)';
    for (let i = 0; i < 5; i++) { const w = 80 + rn() * 220, h = 120 + rn() * 300; g.fillRect(rn() * (SF_W - w), SF_H - h, w, h); }
    g.fillStyle = 'rgba(255,255,255,.08)';
    for (let x = 0; x < SF_W; x += 48) g.fillRect(x, 0, 2, SF_H);
    for (let y = 0; y < SF_H; y += 48) g.fillRect(0, y, SF_W, 2);
    return sfBgCache[mi] = c;
  }

  function sfGun(g, k, t, spin) {
    const D = '#26262e', M = '#4a4a56', L = '#8b8b99';
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    if (k === 'pistol') { r(-3, -3, 12, 5, D); r(9, -2.5, 6, 3.5, M); r(-2, 1, 4, 7, D); }
    else if (k === 'uzi') { r(-4, -3.5, 15, 6, D); r(11, -2, 6, 3, M); r(-1, 2, 4, 9, M); r(5, 2, 3, 3, D); }
    else if (k === 'shotgun') { r(-8, -2, 10, 5, '#6b4423'); r(2, -3, 14, 5, D); r(14, -2.5, 12, 3.5, M); r(8, 1, 7, 3, '#6b4423'); }
    else if (k === 'sniper') { r(-9, -2, 11, 5, '#3c4a3c'); r(2, -3, 18, 4, D); r(20, -2.2, 18, 2.8, M); r(8, -7, 11, 3.5, M); r(6, -5, 2, 3, D); r(18, -5, 2, 3, D); }
    else if (k === 'minigun') { r(-6, -5, 10, 11, D); r(4, -4, 22, 8, M); g.fillStyle = L; for (let i = 0; i < 3; i++) { const yy = -3 + ((i * 3 + (spin || 0) * 9) % 8); g.fillRect(4, yy, 24, 1.6); } r(26, -4, 3, 8, D); r(-3, 5, 7, 7, '#6b4423'); }
    else if (k === 'sword') { r(-6, -1.6, 7, 3.2, '#6b4423'); r(0, -5.5, 3, 11, '#c9a227'); g.fillStyle = '#e5e7eb'; g.beginPath(); g.moveTo(3, -2.4); g.lineTo(38, -1.2); g.lineTo(44, 0); g.lineTo(38, 1.2); g.lineTo(3, 2.4); g.closePath(); g.fill(); r(4, -.4, 34, .9, '#9ca3af'); }
    else if (k === 'snake') { r(-5, -3, 12, 6, '#2f6b2f'); r(7, -3.5, 10, 7, '#3f9b3f'); g.fillStyle = '#7ee07e'; g.beginPath(); g.arc(19, 0, 4.5, 0, TAU); g.fill(); r(20, -2, 2.2, 1.6, '#111'); g.fillStyle = '#e11'; g.fillRect(23, -.4, 4, .9); r(-2, 2, 4, 6, '#26262e'); }
    else if (k === 'rocket') { r(-10, -5, 36, 10, '#5b6b3a'); r(-12, -6, 4, 12, D); r(26, -6, 4, 12, D); g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(30, -4); g.lineTo(38, 0); g.lineTo(30, 4); g.fill(); r(4, 4, 5, 7, D); r(8, -8, 8, 3, M); }
  }

  function sfDrawGun(g, k, x, y, a, fl, spin) {
    g.save(); g.translate(x, y); g.rotate(a);
    if (Math.cos(a) < 0) g.scale(1, -1);
    sfGun(g, k, fl, spin);
    g.restore();
  }

  function sfDrawFighter(g, f, S) {
    const p = f.p, col = SF_COL[f.slot % 4];
    if (f.inv > 0 && Math.floor(f.t * 14) % 2 === 0 && f.alive) return;
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    const segs = [[2, 1, 7], [1, 2, 7.5], [1, 3, 5.4], [3, 4, 5], [1, 5, 5.4], [5, 6, 5], [2, 7, 5.8], [7, 8, 5.4], [2, 9, 5.8], [9, 10, 5.4]];
    const order = f.face > 0 ? [2, 3, 4, 6, 7, 8, 0, 1, 5, 9] : [2, 5, 6, 8, 9, 7, 0, 1, 3, 4];
    const draw = (c, extra) => {
      g.strokeStyle = c;
      for (const k of order) {
        const s = segs[k];
        if (k === 1 && 0) continue;
        g.lineWidth = s[2] + extra;
        g.beginPath(); g.moveTo(p[s[0] * 2], p[s[0] * 2 + 1]); g.lineTo(p[s[1] * 2], p[s[1] * 2 + 1]); g.stroke();
      }
      g.lineWidth = extra * 2 + .1;
      g.fillStyle = c;
      g.beginPath(); g.arc(p[0], p[1], 8 + extra, 0, TAU); g.fill();
    };
    const dead = !f.alive;
    draw(dead ? '#2b1010' : col.d, 2.2);
    draw(col.c, 0);
    if (!dead) {
      g.fillStyle = 'rgba(255,255,255,.28)';
      g.beginPath(); g.arc(p[0] - 2.4, p[1] - 2.6, 2.6, 0, TAU); g.fill();
    }
    if (f.wpn) {
      const sp = SF_WP[f.wpn.k];
      if (f.alive || f.mode === 'rag') sfDrawGun(g, f.wpn.k, p[12], p[13], f.wa, f.t, f.spin ? f.t * 9 : 0);
    }
    if (f.blk > 0 && f.alive) {
      g.globalAlpha = .55; g.strokeStyle = '#fff'; g.lineWidth = 3;
      g.beginPath(); const cx = p[2], cy = p[3] + 3;
      g.arc(cx, cy, 24, f.face > 0 ? -1.1 : Math.PI - 1.1 + 0, f.face > 0 ? 1.1 : Math.PI + 1.1, false);
      g.stroke();
      g.globalAlpha = .18; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 24, 0, TAU); g.fill();
    }
    g.restore();
  }

  function sfDrawBelt(g, s, t) {
    g.save(); g.beginPath(); g.rect(s.x, s.y, s.w, s.h); g.clip();
    g.strokeStyle = '#f5c518'; g.lineWidth = 2;
    const off = ((t * s.belt * .5) % 16 + 16) % 16;
    for (let x = s.x - 16 + off; x < s.x + s.w + 16; x += 16) { g.beginPath(); g.moveTo(x, s.y + 1); g.lineTo(x + 5 * sgn(s.belt), s.y + s.h / 2); g.lineTo(x, s.y + s.h - 1); g.stroke(); }
    g.restore();
  }

  function sfDrawWorld(g, S, fx, opt) {
    const t = S.t, m = S.map;
    g.save();
    g.drawImage(sfBg(S.mi), 0, 0);
    if (S.shake > 0.3 && !(opt && opt.noShake)) g.translate(rr(-S.shake, S.shake) * .5, rr(-S.shake, S.shake) * .5);
    if (fx.decal) g.drawImage(fx.decal, 0, 0, SF_W, SF_H);
    const lv = (x, y, w, h) => {
      const gr = g.createLinearGradient(0, y, 0, y + Math.min(h, 80));
      gr.addColorStop(0, '#ffd23f'); gr.addColorStop(.25, '#ff8a1f'); gr.addColorStop(1, '#c2290d');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(x, y + 8);
      for (let px = 0; px <= w; px += 12) g.lineTo(x + px, y + 3 + Math.sin(t * 2.4 + (x + px) * .06) * 3 + Math.sin(t * 5 + (x + px) * .17) * 1.5);
      g.lineTo(x + w, y + h + 40); g.lineTo(x, y + h + 40); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,240,150,.45)';
      for (let i = 0; i < w / 60; i++) { const bx = x + ((i * 61 + t * 14) % w), by = y + 14 + (i * 13) % 20; g.beginPath(); g.arc(bx, by, 3 + (i % 3), 0, TAU); g.fill(); }
    };
    for (const l of S.lava) lv(l.x, l.y, l.w, l.h);
    if (S.rl < SF_H + 30) lv(0, S.rl, SF_W, SF_H - S.rl + 60);
    for (const s of S.solids) {
      if (s.fs === 3 || s.wall) continue;
      const sx = s.x + (s.sh || 0), sy = s.y;
      if (s.k) {
        g.strokeStyle = '#2d2a38'; g.lineWidth = 10; g.beginPath(); g.moveTo(s.x + s.w / 2, -40); g.lineTo(s.x + s.w / 2, s.y); g.stroke();
      }
      g.fillStyle = s.f ? '#2a2535' : '#15131c';
      g.fillRect(sx, sy, s.w, s.h);
      g.fillStyle = s.sp ? '#e0b01c' : s.f ? '#4a4258' : '#2e2a3a';
      g.fillRect(sx, sy, s.w, Math.min(5, s.h));
      if (s.sp) { g.fillStyle = '#111'; for (let x = sx + 4; x < sx + s.w - 6; x += 10) g.fillRect(x, sy + 1, 5, 3); }
      if (s.k) { g.save(); g.beginPath(); g.rect(sx, sy + s.h - 14, s.w, 14); g.clip(); g.fillStyle = '#f5c518'; g.fillRect(sx, sy + s.h - 14, s.w, 14); g.fillStyle = '#111'; for (let x = sx - 14; x < sx + s.w + 14; x += 18) { g.beginPath(); g.moveTo(x, sy + s.h); g.lineTo(x + 9, sy + s.h); g.lineTo(x + 23, sy + s.h - 14); g.lineTo(x + 14, sy + s.h - 14); g.fill(); } g.restore(); }
      if (s.belt) sfDrawBelt(g, s, t);
      if (s.m || s.o) { g.fillStyle = '#f5c518'; g.fillRect(sx + 4, sy + s.h - 3, 6, 2); g.fillRect(sx + s.w - 10, sy + s.h - 3, 6, 2); }
    }
    for (const sp of S.spikes) {
      g.fillStyle = '#cfd3dc'; g.strokeStyle = '#4b4f5c'; g.lineWidth = 1.2;
      const n = Math.max(1, Math.round(sp.w / 14)), w = sp.w / n;
      for (let i = 0; i < n; i++) {
        g.beginPath();
        if (sp.d === 'd') { g.moveTo(sp.x + i * w, sp.y); g.lineTo(sp.x + (i + 1) * w, sp.y); g.lineTo(sp.x + (i + .5) * w, sp.y + sp.h); }
        else { g.moveTo(sp.x + i * w, sp.y + sp.h); g.lineTo(sp.x + (i + 1) * w, sp.y + sp.h); g.lineTo(sp.x + (i + .5) * w, sp.y); }
        g.closePath(); g.fill(); g.stroke();
      }
    }
    for (const a of S.saws) {
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(a.ax, a.ay); g.lineTo(a.bx, a.by); g.stroke();
      g.save(); g.translate(a.x, a.y); g.rotate(a.rot);
      g.fillStyle = '#dfe3ea'; g.strokeStyle = '#4b4f5c'; g.lineWidth = 1.5;
      g.beginPath();
      const n = 14;
      for (let i = 0; i < n * 2; i++) { const r = i % 2 ? a.r - 6 : a.r + 2, an = i / (n * 2) * TAU; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
      g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#9aa0ad'; g.beginPath(); g.arc(0, 0, a.r * .5, 0, TAU); g.fill();
      g.fillStyle = '#3b3f4a'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill();
      g.restore();
    }
    for (const c of S.crates) {
      g.save(); g.translate(c.x, c.y);
      if (c.st === 0) {
        g.rotate(c.sw || 0);
        g.strokeStyle = '#555'; g.lineWidth = 1;
        g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(-26, -34); g.quadraticCurveTo(0, -62, 26, -34); g.closePath(); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-9, -34); g.quadraticCurveTo(0, -60, 9, -34); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(-26, -34); g.lineTo(-10, -10); g.moveTo(26, -34); g.lineTo(10, -10); g.moveTo(0, -34); g.lineTo(0, -10); g.stroke();
      }
      const sh = c.st === 1 ? Math.sin(c.t * 90) * 1.5 : 0;
      g.translate(sh, 0);
      g.fillStyle = '#c98b3f'; g.fillRect(-12, -12, 24, 24);
      g.strokeStyle = '#7a4e17'; g.lineWidth = 2; g.strokeRect(-12, -12, 24, 24);
      g.beginPath(); g.moveTo(-12, -12); g.lineTo(12, 12); g.moveTo(12, -12); g.lineTo(-12, 12); g.stroke();
      g.restore();
    }
    for (const e of S.weapons) {
      const bob = Math.sin(t * 4 + e.id) * 2;
      if (e.onG) {
        g.save(); g.globalAlpha = .5 + .3 * Math.sin(t * 5 + e.id);
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.ellipse(e.x, e.y - 2, 26, 7, 0, 0, TAU); g.stroke();
        g.restore();
      }
      g.save(); g.translate(e.x, e.y - (e.onG ? 8 + bob : 0));
      if (e.onG) { g.scale(.95, .95); sfDrawGun(g, e.k, -8, 0, 0, 0, 0); }
      else { g.rotate(e.rot); sfGun(g, e.k, 0, 0); }
      g.restore();
    }
    for (const f of S.fighters) if (!f.alive) sfDrawFighter(g, f, S);
    for (const f of S.fighters) if (f.alive) sfDrawFighter(g, f, S);
    for (const sn of S.snakes) {
      g.save(); g.strokeStyle = '#3aa63a'; g.lineWidth = 4.5; g.lineCap = 'round';
      g.beginPath();
      for (let i = 0; i <= 8; i++) { const px = sn.x - sn.dir * i * 2.8, py = sn.y - 4 + (sn.air ? i * 1 : Math.sin(sn.ph + i * .9) * 2.6 * (i / 8 + .3)); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
      g.stroke();
      g.fillStyle = '#2e8a2e'; g.beginPath(); g.arc(sn.x + sn.dir * 1.5, sn.y - 4, 3.6, 0, TAU); g.fill();
      g.fillStyle = '#fff'; g.fillRect(sn.x + sn.dir * 2.5 - 1, sn.y - 6, 1.6, 1.6);
      g.restore();
    }
    for (const b of S.bullets) {
      g.save();
      if (b.k === 'rk') {
        const a = Math.atan2(b.vy, b.vx); g.translate(b.x, b.y); g.rotate(a);
        g.fillStyle = '#c0392b'; g.fillRect(-9, -3, 14, 6); g.fillStyle = '#e5e7eb'; g.beginPath(); g.moveTo(5, -3); g.lineTo(11, 0); g.lineTo(5, 3); g.fill();
        g.fillStyle = '#ffb21f'; g.beginPath(); g.moveTo(-9, -2.5); g.lineTo(-18 - Math.random() * 6, 0); g.lineTo(-9, 2.5); g.fill();
      } else {
        const m2 = Math.hypot(b.vx, b.vy) || 1, len = b.k === 'sn' ? 34 : 9;
        g.strokeStyle = b.k === 'sn' ? '#fff7b0' : '#ffe27a'; g.lineWidth = b.k === 'sn' ? 2.4 : 2.2; g.lineCap = 'round';
        g.beginPath(); g.moveTo(b.x - b.vx / m2 * len, b.y - b.vy / m2 * len); g.lineTo(b.x, b.y); g.stroke();
      }
      g.restore();
    }
    sfDrawFx(g, fx);
    for (const f of S.fighters) {
      if (!f.alive) continue;
      const x = f.p[0], y = f.p[1] - 20;
      if (f.hp < 100 || S.showHp) {
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x - 15, y, 30, 4);
        g.fillStyle = f.hp > 50 ? '#3fd163' : f.hp > 25 ? '#f5c518' : '#ef4444';
        g.fillRect(x - 15, y, 30 * clamp(f.hp / 100, 0, 1), 4);
        if (f.blk > 0 || f.bm < .99) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x - 15, y + 5, 30 * f.bm, 2); }
      }
      if (S.names) {
        g.font = '700 11px system-ui,sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(0,0,0,.65)';
        g.fillText(f.name, x, y - 4);
      }
      if (f.wpn && SF_WP[f.wpn.k].ammo && f.wpn.ammo <= 3 && f.wpn.k !== 'minigun') { g.fillStyle = '#111'; g.font = '800 10px system-ui'; g.fillText('x' + f.wpn.ammo, x, y + 16); }
    }
    g.restore();
  }

  function sfFxNew() { return { parts: [], decal: null, dctx: null, flash: [] }; }
  function sfFxReset(fx) {
    fx.parts.length = 0;
    if (!fx.decal) { fx.decal = document.createElement('canvas'); fx.decal.width = SF_W; fx.decal.height = SF_H; fx.dctx = fx.decal.getContext('2d'); }
    fx.dctx.clearRect(0, 0, SF_W, SF_H);
  }
  function sfPart(fx, o) { if (fx.parts.length < 700) fx.parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: .5, max: .5, r: 2, c: '#fff', k: 'c', d: 1 }, o)); }

  function sfFxStep(fx, w, dt) {
    const P = fx.parts;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= Math.pow(p.d, dt * 60); p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.k === 'blood' && w) {
        for (const s of w.solids) {
          if (s.fs === 3 || s.wall) continue;
          if (p.x > s.x && p.x < s.x + s.w && p.y > s.y && p.y < s.y + s.h) {
            if (fx.dctx) { fx.dctx.fillStyle = p.c; fx.dctx.globalAlpha = .7; fx.dctx.beginPath(); fx.dctx.arc(p.x, p.y, p.r * rr(.8, 1.6), 0, TAU); fx.dctx.fill(); fx.dctx.globalAlpha = 1; }
            p.life = 0; break;
          }
        }
      } else if (p.k === 'shell' && w) {
        for (const s of w.solids) { if (s.fs !== 3 && p.x > s.x && p.x < s.x + s.w && p.y > s.y && p.y < s.y + 6 && p.vy > 0) { p.vy *= -.4; p.vx *= .6; p.y = s.y - 1; } }
      }
    }
  }

  function sfDrawFx(g, fx) {
    for (const p of fx.parts) {
      const a = clamp(p.life / p.max, 0, 1);
      g.save();
      if (p.k === 'spark') { g.globalAlpha = a; g.strokeStyle = p.c; g.lineWidth = 1.6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .02, p.y - p.vy * .02); g.stroke(); }
      else if (p.k === 'blood') { g.globalAlpha = Math.min(1, a * 2); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill(); }
      else if (p.k === 'smoke') { g.globalAlpha = a * .5; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (2 - a), 0, TAU); g.fill(); }
      else if (p.k === 'fire') { g.globalAlpha = a; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * a + 1, 0, TAU); g.fill(); }
      else if (p.k === 'shell') { g.globalAlpha = Math.min(1, a * 3); g.translate(p.x, p.y); g.rotate(p.life * 20); g.fillStyle = '#d4a017'; g.fillRect(-2, -1, 4, 2); }
      else if (p.k === 'flash') { g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = '#fff3a0'; g.beginPath(); g.moveTo(0, -4 * p.r); g.lineTo(14 * p.r, 0); g.lineTo(0, 4 * p.r); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 4 * p.r, 0, TAU); g.fill(); }
      else if (p.k === 'ring') { g.globalAlpha = a * .8; g.strokeStyle = p.c; g.lineWidth = 4 * a + 1; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - a) * 1 + 6, 0, TAU); g.stroke(); }
      else if (p.k === 'glow') { g.globalAlpha = a * .7; const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (1.4 - a * .4)); gr.addColorStop(0, p.c); gr.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 1.4, 0, TAU); g.fill(); }
      else if (p.k === 'text') { g.globalAlpha = Math.min(1, a * 2); g.font = '900 14px system-ui,sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(p.t, p.x, p.y); g.fillStyle = p.c; g.fillText(p.t, p.x, p.y); }
      else if (p.k === 'dust') { g.globalAlpha = a * .5; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (1.6 - a * .6), 0, TAU); g.fill(); }
      g.restore();
    }
  }

  const SF_FONT = "system-ui,'Segoe UI',Roboto,sans-serif";
  const SF_PH = ['menu', 'count', 'play', 'end', 'score', 'over'];
  const SF_KM = {
    l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], u: ['KeyW', 'ArrowUp'], d: ['KeyS', 'ArrowDown'],
    j: ['Space', 'KeyW', 'ArrowUp'], a: ['KeyJ', 'KeyZ', 'Enter', 'KeyF'], b: ['KeyK', 'ShiftLeft', 'ShiftRight', 'KeyX', 'KeyQ'], x: ['KeyL', 'KeyC', 'KeyG', 'KeyE']
  };
  const SF_BITS = ['l', 'r', 'u', 'd', 'j', 'a', 'b', 'x'];
  const SF_BOTNAMES = ['Rex', 'Pip', 'Moe', 'Zed', 'Kit', 'Bud'];
  const SF_LVL = SF_BOT.map(b => b.n);
  const SF_VERB = { lava: 'burned up', saw: 'was sliced', spike: 'was impaled', crush: 'was crushed', void: 'fell out', bullet: 'was shot', blast: 'was blown up', punch: 'was punched', sword: 'was slashed', snake: 'was bitten' };

  function sfText(g, s, x, y, size, col, align, stroke, wt) {
    g.font = `${wt || 900} ${size}px ${SF_FONT}`; g.textAlign = align || 'center'; g.textBaseline = 'middle';
    if (stroke) { g.lineWidth = Math.max(3, size * .16); g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); }
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function sfRound(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function sfIconFighter(slot, x, y, o) {
    const f = sfNewF({ slot, name: '', kind: 'bot' }, [x, y]);
    f.inv = 0; f.face = o && o.face || 1;
    if (o && o.wpn) { f.wpn = { k: o.wpn, ammo: 5 }; f.wa = o.a || 0; }
    if (o && o.ph != null) f.ph = o.ph;
    if (o && o.vx) f.vx = o.vx;
    const T = new Array(22).fill(0);
    if (o && o.air) { f.gnd = false; f.vy = o.air; }
    if (o && o.blk) f.blk = 1;
    if (o && o.atk) { f.atkT = .13; f.wpn = null; }
    sfPose(f, T);
    for (let i = 0; i < 22; i++) f.p[i] = T[i];
    return f;
  }

  function sfThumb(c, mi) {
    const w = sfNewWorld(mi, [], {}), g = c.getContext('2d'), k = c.width / SF_W;
    g.setTransform(k, 0, 0, k, 0, 0);
    sfDrawWorld(g, w, { parts: [], decal: null }, { noShake: true });
  }

  function sfMount(root, api) {
    const touchDev = isTouchDev();
    if (touchDev) root.classList.add('touch');
    api.on(window, 'pointerdown', e => { if (e.pointerType === 'touch') root.classList.add('touch'); });
    const saved = Object.assign({ bots: 3, lvl: 3, wins: 3, map: -1, drops: 1, sd: 1, mode: 'bots' }, api.load() || {});
    if (saved.mode !== 'online') saved.mode = 'bots';
    const wrap = document.createElement('div');
    wrap.className = 'sf-wrap';
    root.append(wrap);
    const C = api.canvas(SF_W, SF_H, wrap);
    const cv = C.canvas, g = C.ctx;
    cv.style.width = '100%';
    const ui = document.createElement('div');
    ui.className = 'sf-ui';
    wrap.append(ui);
    const mb = document.createElement('button');
    mb.className = 'sf-mb'; mb.type = 'button'; mb.hidden = true; mb.setAttribute('aria-label', 'Menu');
    mb.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg>';
    wrap.append(mb);
    const aud = makeAudio(api);
    const keys = makeKeys(api, SF_KM);
    const th = { l: 0, r: 0, u: 0, d: 0, j: 0, a: 0, b: 0, x: 0 };
    const tAim = { x: 0, y: 0, m: 0 };
    const mouse = { x: 480, y: 270, t: -1e9, l: 0, r: 0 };
    const G = {
      role: null, ph: 'menu', w: null, fx: sfFxNew(), acc: 0, pt: 0, slow: 1, players: [], scores: [], wins: 3, rn: 0, mi: 0, lastMi: -1, winner: -1, me: 0,
      feed: [], rin: {}, pids: [], paused: false, buf: [], off: 0, offSet: false, seq: 0, lastSend: 0, lastIn: -1, lastAng: 0, inSeq: 0, hooked: false, names: [], kinds: [],
      focus: [480, 270], endT: 0, overShown: false, stk: 0, t0: 0, hostId: null, size: 4, bots: false, tstat: '', mode: saved.mode, demoT: 0, submitted: false, ovh: null, pend: null, score0: 0
    };
    sfFxReset(G.fx);
    let tbEl = null;

    const snd = {
      hit: (big, type) => { if (type === 'bullet') { aud.noise(.06, .4, 3000, 600); aud.tone(220, 90, .08, 'triangle', .3); } else if (type === 'sword') { aud.tone(900, 300, .12, 'sawtooth', .2); aud.noise(.12, .4, 2500, 300); } else { aud.noise(.08, .5, 1800, 300); aud.tone(150, 60, .1, 'sine', .5); } if (big) aud.tone(90, 40, .22, 'sine', .6); },
      shot: k => {
        if (k === 'pistol') { aud.noise(.09, .55, 4000, 500); aud.tone(260, 60, .1, 'square', .2); }
        else if (k === 'uzi') { if (aud.gate('uzi', 45)) { aud.noise(.05, .4, 5000, 900); aud.tone(300, 90, .05, 'square', .12); } }
        else if (k === 'shotgun') { aud.noise(.28, .8, 3000, 200); aud.tone(120, 40, .25, 'sawtooth', .4); }
        else if (k === 'sniper') { aud.noise(.5, .8, 5000, 150); aud.tone(160, 30, .4, 'sawtooth', .45); aud.tone(1800, 400, .1, 'square', .2); }
        else if (k === 'minigun') { if (aud.gate('mg', 38)) { aud.noise(.04, .35, 4500, 800); aud.tone(200, 100, .04, 'square', .1); } }
        else if (k === 'rocket') { aud.noise(.4, .5, 1200, 200); aud.tone(90, 50, .3, 'sawtooth', .3); }
        else if (k === 'snake') { aud.tone(700, 300, .2, 'sine', .2); aud.noise(.3, .15, 6000, 3000, 0, 2, 'highpass'); }
      },
      boom: () => { aud.noise(1.1, .9, 1800, 60); aud.tone(95, 30, .7, 'sine', .7); aud.noise(.25, .35, 6000, 900, 0, .8, 'bandpass'); },
      die: () => { aud.tone(300, 60, .35, 'sawtooth', .25); aud.noise(.3, .3, 1200, 200); },
      burn: () => { aud.noise(.8, .25, 3000, 400); aud.tone(500, 200, .3, 'sawtooth', .1); },
      gore: () => { if (aud.gate('gore', 60)) aud.noise(.15, .3, 900, 150); },
      pick: () => { aud.tone(1200, 1200, .04, 'square', .08); aud.tone(1800, 1800, .06, 'square', .06, .05); },
      jump: () => { if (aud.gate('jump', 60)) aud.tone(260, 520, .08, 'sine', .08); },
      land: () => { if (aud.gate('land', 60)) { aud.tone(120, 50, .08, 'sine', .2); aud.noise(.06, .12, 900, 200); } },
      block: () => { aud.tone(1500, 900, .06, 'square', .15); aud.noise(.05, .25, 5000, 2000); },
      guard: () => aud.tone(300, 100, .3, 'sawtooth', .25),
      crumble: () => { if (aud.gate('crumble', 80)) aud.noise(.4, .4, 900, 150); },
      crate: () => { aud.tone(140, 70, .1, 'sine', .3); aud.noise(.1, .2, 1500, 300); },
      open: () => aud.tone(500, 900, .1, 'triangle', .12),
      click: () => { if (aud.gate('click', 120)) aud.tone(900, 900, .02, 'square', .06); },
      spring: () => aud.tone(200, 700, .2, 'sine', .2),
      bite: () => aud.tone(800, 400, .05, 'square', .12),
      rag: () => { if (aud.gate('rag', 90)) aud.noise(.1, .15, 700, 150); },
      whoosh: () => { if (aud.gate('wh', 60)) aud.noise(.1, .14, 600, 1800, 0, 1, 'bandpass'); },
      swing: () => aud.noise(.18, .3, 800, 3000, 0, 1.5, 'bandpass'),
      beep: n => aud.tone(n ? 880 : 520, n ? 880 : 520, n ? .28 : .12, 'square', .1),
      win: () => { [523, 659, 784, 1047].forEach((f, i) => aud.tone(f, f, .22, 'triangle', .2, i * .11)); },
      lose: () => { [392, 330, 262].forEach((f, i) => aud.tone(f, f * .96, .26, 'triangle', .18, i * .16)); },
      tick: () => aud.tone(660, 990, .1, 'triangle', .16)
    };

    function nearest(x, y) {
      const W = G.w; if (!W) return 0;
      let b = 0, bd = 1e12;
      for (const f of W.fighters) { const d = (f.p[4] - x) ** 2 + (f.p[5] - y) ** 2 + (f.p[0] - x) ** 2 * .5; if (d < bd) { bd = d; b = f.slot; } }
      return b;
    }
    function blood(x, y, n, col, spd, up) {
      for (let i = 0; i < n; i++) {
        const a = rr(0, TAU), s = rr(.2, 1) * spd;
        sfPart(G.fx, { k: 'blood', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g: 1400, life: rr(.5, 1.1), max: 1, r: rr(1.3, 3.2), c: col, d: .985 });
      }
    }
    function fxEvent(e) {
      const fx = G.fx, k = e[0], live = G.ph !== 'menu';
      const S = (n) => { if (live) snd[n] && snd[n](e[3], e[4]); };
      switch (k) {
        case 'hit': {
          const x = e[1], y = e[2], big = e[3], type = e[4], col = SF_COL[nearest(x, y)].c;
          if (live) snd.hit(big, type);
          if (type === 'bullet') for (let i = 0; i < 5; i++) { const a = rr(0, TAU); sfPart(fx, { k: 'spark', x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: .18, max: .18, c: '#ffd23f' }); }
          blood(x, y, big ? 18 : 9, col, big ? 330 : 210, 60);
          sfPart(fx, { k: 'ring', x, y, life: .22, max: .22, r: big ? 36 : 22, c: '#fff' });
          break;
        }
        case 'shot': {
          const x = e[1], y = e[2], a = e[3], wk = e[4];
          if (live) snd.shot(wk);
          if (wk !== 'snake') {
            sfPart(fx, { k: 'flash', x, y, a, life: .06, max: .06, r: wk === 'shotgun' || wk === 'rocket' || wk === 'sniper' ? 1.8 : 1 });
            sfPart(fx, { k: 'smoke', x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 20, life: .5, max: .5, r: 5, c: '#999', d: .96 });
            if (wk !== 'rocket') sfPart(fx, { k: 'shell', x: x - Math.cos(a) * 14, y: y - Math.sin(a) * 14, vx: -Math.cos(a) * 60 + rr(-40, 40), vy: -rr(120, 220), g: 1500, life: .8, max: .8 });
          }
          break;
        }
        case 'boom': {
          const x = e[1], y = e[2];
          if (live) snd.boom();
          sfPart(fx, { k: 'glow', x, y, life: .5, max: .5, r: 120, c: '#fff1a8' });
          sfPart(fx, { k: 'ring', x, y, life: .45, max: .45, r: 130, c: '#ffb21f' });
          for (let i = 0; i < 34; i++) { const a = rr(0, TAU), s = rr(40, 420); sfPart(fx, { k: 'fire', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rr(.3, .8), max: .8, r: rr(4, 12), c: pick(['#ff7a1a', '#ffb21f', '#ffd23f', '#e8421a']), d: .93 }); }
          for (let i = 0; i < 16; i++) { const a = rr(0, TAU), s = rr(20, 160); sfPart(fx, { k: 'smoke', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: rr(.8, 1.6), max: 1.6, r: rr(10, 20), c: '#777', d: .95 }); }
          break;
        }
        case 'gore': { const x = e[1], y = e[2], col = SF_COL[nearest(x, y)].c; if (live) snd.gore(); blood(x, y, e[3], col, 420, 160); break; }
        case 'burn': {
          const x = e[1], y = e[2];
          if (live) snd.burn();
          for (let i = 0; i < 22; i++) sfPart(fx, { k: 'fire', x: x + rr(-14, 14), y, vx: rr(-60, 60), vy: -rr(80, 320), g: 200, life: rr(.4, .9), max: .9, r: rr(4, 10), c: pick(['#ff7a1a', '#ffb21f', '#ffd23f']), d: .97 });
          for (let i = 0; i < 8; i++) sfPart(fx, { k: 'smoke', x: x + rr(-10, 10), y, vx: rr(-30, 30), vy: -rr(40, 120), life: rr(.8, 1.4), max: 1.4, r: rr(8, 14), c: '#555', d: .97 });
          break;
        }
        case 'die': {
          const slot = e[3], cause = e[4], W = G.w;
          if (live) snd.die();
          const nm = W && W.fighters[slot] ? W.fighters[slot].name : '';
          if (live && nm) { G.feed.push({ t: performance.now(), s: `${nm} ${SF_VERB[cause] || 'died'}`, c: SF_COL[slot].c }); if (G.feed.length > 4) G.feed.shift(); }
          break;
        }
        case 'pick': if (live) snd.pick(); sfPart(fx, { k: 'text', x: e[1], y: e[2] - 16, vy: -50, life: 1, max: 1, c: '#fff', t: SF_WP[e[3]].n.toUpperCase() }); break;
        case 'jump': case 'wjump': if (live) snd.jump(); for (let i = 0; i < 4; i++) sfPart(fx, { k: 'dust', x: e[1] + rr(-6, 6), y: e[2], vx: rr(-50, 50), vy: -rr(5, 40), life: .35, max: .35, r: rr(3, 6), c: '#d9d2c3', d: .95 }); break;
        case 'land': if (live) snd.land(); for (let i = 0; i < 6; i++) sfPart(fx, { k: 'dust', x: e[1] + rr(-8, 8), y: e[2], vx: rr(-90, 90), vy: -rr(5, 40), life: .4, max: .4, r: rr(3, 7), c: '#d9d2c3', d: .94 }); break;
        case 'block': {
          if (live) snd.block();
          for (let i = 0; i < 6; i++) { const a = rr(-1.4, 1.4) + (e[3] > 0 ? 0 : Math.PI); sfPart(fx, { k: 'spark', x: e[1], y: e[2], vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, life: .2, max: .2, c: '#fff' }); }
          break;
        }
        case 'guard': if (live) snd.guard(); sfPart(fx, { k: 'ring', x: e[1], y: e[2], life: .4, max: .4, r: 50, c: '#fff' }); break;
        case 'crumble': if (live) snd.crumble(); for (let i = 0; i < 10; i++) sfPart(fx, { k: 'dust', x: e[1] + rr(-40, 40), y: e[2] + rr(0, 10), vx: rr(-60, 60), vy: rr(0, 60), life: .6, max: .6, r: rr(3, 7), c: '#b9b1a2', d: .96 }); break;
        case 'crate': if (live) snd.crate(); for (let i = 0; i < 6; i++) sfPart(fx, { k: 'dust', x: e[1] + rr(-10, 10), y: e[2], vx: rr(-100, 100), vy: -rr(5, 60), life: .4, max: .4, r: rr(3, 6), c: '#d9d2c3', d: .94 }); break;
        case 'open': if (live) snd.open(); for (let i = 0; i < 12; i++) { const a = rr(0, TAU); sfPart(fx, { k: 'spark', x: e[1], y: e[2], vx: Math.cos(a) * 220, vy: Math.sin(a) * 220 - 80, life: .35, max: .35, c: '#ffe27a' }); } break;
        case 'smoke': sfPart(fx, { k: 'smoke', x: e[1], y: e[2], vx: rr(-15, 15), vy: rr(-15, 15), life: .6, max: .6, r: rr(4, 8), c: '#888', d: .95 }); break;
        case 'spark': for (let i = 0; i < 4; i++) { const a = e[3] + rr(-.9, .9); sfPart(fx, { k: 'spark', x: e[1], y: e[2], vx: Math.cos(a) * rr(100, 320), vy: Math.sin(a) * rr(100, 320), g: 600, life: .22, max: .22, c: '#ffd23f' }); } break;
        case 'bite': if (live) snd.bite(); blood(e[1], e[2], 5, '#3aa63a', 200, 60); break;
        case 'whoosh': if (live) snd.whoosh(); break;
        case 'swing': if (live) snd.swing(); break;
        case 'click': if (live) snd.click(); break;
        case 'spring': if (live) snd.spring(); break;
        case 'rag': if (live) snd.rag(); break;
      }
    }

    function readLocal(f) {
      const i = f.in, h = keys.h;
      i.l = h('l') || th.l ? 1 : 0; i.r = h('r') || th.r ? 1 : 0; i.u = h('u') || th.u ? 1 : 0; i.d = h('d') || th.d ? 1 : 0;
      i.j = h('j') || th.j ? 1 : 0;
      i.a = h('a') || th.a || mouse.l ? 1 : 0; i.b = h('b') || th.b || mouse.r ? 1 : 0; i.x = h('x') || th.x ? 1 : 0;
      i.ang = null;
      const S = f.wpn && SF_WP[f.wpn.k];
      if (tAim.m > .25) { i.ang = Math.atan2(tAim.y, tAim.x); if (tAim.m > .6) i.a = 1; }
      else if (S && performance.now() - mouse.t < 3000 && !root.classList.contains('touch')) i.ang = Math.atan2(mouse.y - f.p[3], mouse.x - f.p[2]);
      if (i.ang != null && S && S.melee && !tAim.m) i.ang = null;
    }
    function localBits(f) {
      readLocal(f);
      let b = 0; SF_BITS.forEach((k, n) => { if (f.in[k]) b |= 1 << n; });
      return b;
    }
    function applyNet(f) {
      const r = G.rin[f.slot];
      if (!r) return;
      const m = r.bits | r.stick; r.stick = 0;
      SF_BITS.forEach((k, n) => { f.in[k] = m >> n & 1; });
      f.in.ang = r.ang;
    }

    function stepOnce() {
      const w = G.w;
      for (const f of w.fighters) {
        const p = G.players[f.slot];
        if (G.ph === 'menu' || !p || p.kind === 'bot') sfBotRun(w, f, SF_DT);
        else if (p.kind === 'me') readLocal(f);
        else applyNet(f);
      }
      sfStep(w, SF_DT);
    }

    function pickMap() {
      if (saved.map >= 0 && saved.map < SF_MAPS.length) return saved.map;
      let mi;
      do mi = ri(0, SF_MAPS.length - 1); while (mi === G.lastMi && SF_MAPS.length > 1);
      return mi;
    }
    function makeWorld(mi, sd) {
      const w = sfNewWorld(mi, G.players.map(p => ({ slot: p.slot, name: p.name, kind: p.kind === 'bot' ? 'bot' : 'human', lvl: p.lvl })), { drops: saved.drops });
      if (!sd && !w.map.rise) w.map = Object.assign({}, w.map, { rise: { y: SF_H + 8, from: 1e9, sp: 0 } });
      w.dropT = 4.2; w.noIn = true; w.names = false;
      return w;
    }
    function startRound() {
      const mi = G.pend != null ? G.pend : pickMap();
      G.pend = null;
      G.lastMi = G.mi = mi;
      G.w = makeWorld(mi, saved.sd); G.dyn = null;
      sfFxReset(G.fx);
      G.ph = 'count'; G.pt = 2.7; G.acc = 0; G.slow = 1; G.winner = -1; G.rn++; G.feed = []; G.endT = 0; G.focus = [480, 270];
      G.t0 = performance.now();
      if (G.role === 'host') { api.net.send({ t: 'map', mi, rn: G.rn, sd: saved.sd }); saveResume(); }
      scoreText();
    }
    function scoreText() {
      if (G.role || G.players.length) api.score(G.scores[G.me || 0] || 0);
    }
    function endRound() {
      const w = G.w, al = w.fighters.filter(f => f.alive);
      G.winner = al.length === 1 ? al[0].slot : -1;
      if (G.winner >= 0) { G.scores[G.winner]++; G.focus = [al[0].p[4], al[0].p[5] - 20]; }
      else { const f = w.fighters.reduce((a, b) => (a.p[5] < b.p[5] ? a : b)); G.focus = [f.p[4], f.p[5]]; }
      G.ph = 'end'; G.pt = 2.6; G.slow = .3; G.endT = 0;
      scoreText();
      if (G.winner >= 0 && G.players[G.winner].kind === 'me') snd.win(); else if (G.players.some(p => p.kind === 'me')) snd.lose();
      if (G.role === 'host') saveResume();
    }
    function matchOver() {
      G.ph = 'over'; G.pt = 0;
      const best = Math.max(...G.scores), win = G.scores.indexOf(best);
      G.winner = win;
      if (!G.role && !G.submitted) {
        G.submitted = true;
        const won = win === 0;
        api.submit(G.scores[0] * 100 + (won ? 100 * saved.lvl + 100 * (G.players.length - 1) : 0));
      }
      if (G.role === 'host') clearResume();
      showOver();
    }
    function phase(dt) {
      const w = G.w;
      if (G.ph === 'count') {
        const pre = Math.ceil(G.pt);
        G.pt -= dt;
        const now = Math.ceil(G.pt);
        if (now !== pre && G.pt > 0) snd.beep(0);
        if (G.pt <= 0) { G.ph = 'play'; w.noIn = false; G.pt = 0; snd.beep(1); G.t0 = performance.now(); }
      } else if (G.ph === 'play') {
        const al = w.fighters.reduce((n, f) => n + (f.alive ? 1 : 0), 0);
        if (al <= 1 || w.t > 200) endRound();
      } else if (G.ph === 'end') {
        G.pt -= dt; G.endT += dt;
        G.slow = G.pt > 1.7 ? .3 : lerp(.3, 1, clamp((1.7 - G.pt) / 1.2, 0, 1));
        if (G.pt <= 0) {
          G.slow = 1;
          const done = Math.max(...G.scores) >= G.wins;
          G.ph = 'score'; G.pt = done ? 2.6 : 3.4; G.endT = 0;
          if (G.winner >= 0) snd.tick();
        }
      } else if (G.ph === 'score') {
        G.pt -= dt; G.endT += dt;
        if (G.pt <= 0) { if (Math.max(...G.scores) >= G.wins) matchOver(); else startRound(); }
      } else if (G.ph === 'menu') {
        const al = w.fighters.reduce((n, f) => n + (f.alive ? 1 : 0), 0);
        if (al <= 1 || w.t > 60) { G.demoT += dt; if (G.demoT > 1.6) startDemo(); }
      }
    }

    function startDemo() {
      G.demoT = 0; G.players = [0, 1, 2, 3].map(i => ({ slot: i, name: 'Bot', kind: 'bot', lvl: 3 }));
      G.lastMi = G.mi = pickMapDemo();
      const w = sfNewWorld(G.mi, G.players.map(p => ({ slot: p.slot, name: p.name, kind: 'bot', lvl: 3 })), { drops: 1 });
      w.noIn = false; w.dropT = 2; G.w = w; G.dyn = null; sfFxReset(G.fx); G.scores = [0, 0, 0, 0];
    }
    function pickMapDemo() {
      const ok = [0, 2, 3, 5, 6, 10, 11, 8];
      let mi;
      do mi = pick(ok); while (mi === G.lastMi);
      return mi;
    }

    function hostFrame(dt) {
      const w = G.w;
      if (!w) return;
      if (G.paused) return;
      let sdt = dt * (G.ph === 'end' ? G.slow : 1);
      if (G.ph === 'score' || G.ph === 'over') sdt = dt;
      G.acc += sdt;
      let n = 0;
      while (G.acc >= SF_DT && n < 8) { G.acc -= SF_DT; n++; stepOnce(); }
      if (n === 8) G.acc = 0;
      phase(dt);
      for (const e of w.ev) fxEvent(e);
      w.ev.length = 0;
      if (G.role !== 'host') w.evNet.length = 0;
      sfFxStep(G.fx, w, dt * (G.ph === 'end' ? G.slow : 1));
    }

    const PHI = { menu: 0, count: 1, play: 2, end: 3, score: 4, over: 5 };
    function snapshot(now) {
      const w = G.w, dyn = G.dyn || (G.dyn = w.solids.map((s, i) => (s.m || s.o || s.k || s.f ? i : -1)).filter(i => i >= 0));
      const F = w.fighters.map(f => {
        const o = f.p.map(q1);
        o.push(f.face, Math.round(f.hp), (f.alive ? 1 : 0) | (f.mode === 'rag' ? 2 : 0) | (f.blk > 0 ? 4 : 0) | (f.spin > .3 ? 8 : 0) | (f.inv > 0 ? 16 : 0), q2(f.bm), f.wpn ? SF_WK.indexOf(f.wpn.k) : -1, f.wpn ? f.wpn.ammo : 0, q2(f.wa), q2(f.spin), q2(f.t));
        return o;
      });
      const m = {
        t: 's', q: ++G.seq, ht: Math.round(now), ph: PHI[G.ph], pt: q2(G.pt), sc: G.scores, wn: G.winner, rn: G.rn, tm: q2(w.t), sk: q1(w.shake), rl: q1(w.rl), fz: w.freeze > 0 ? 1 : 0,
        F, So: dyn.map(i => { const s = w.solids[i]; return [q1(s.x), q1(s.y), q1(s.sh), s.fs, s.hot ? 1 : 0]; }),
        Sw: w.saws.map(a => [q1(a.x), q1(a.y)]),
        Wp: w.weapons.map(e => [e.id, SF_WK.indexOf(e.k), q1(e.x), q1(e.y), q2(e.rot), e.onG ? 1 : 0, e.ammo]),
        Cr: w.crates.map(c => [c.id, q1(c.x), q1(c.y), c.st, q2(c.sw || 0)]),
        Bu: w.bullets.map(b => [b.k, q1(b.x), q1(b.y), Math.round(b.vx), Math.round(b.vy)]),
        Sn: w.snakes.map(s => [q1(s.x), q1(s.y), s.dir, s.air ? 1 : 0, q1(s.ph)]),
        E: w.evNet.map(e => e.map(v => typeof v === 'number' ? q1(v) : v))
      };
      return m;
    }
    function hostSend(now) {
      if (G.role !== 'host' || !G.w || !api.net.connected) return;
      if (now - G.lastSend < 32) return;
      G.lastSend = now;
      const m = snapshot(now), ev = m.E.length > 0;
      G.w.evNet.length = 0;
      api.net.send(m, !ev);
    }

    function lerpArr(a, b, u, n) {
      const o = new Array(n);
      for (let i = 0; i < n; i++) o[i] = a[i] + (b[i] - a[i]) * u;
      return o;
    }
    function guestApply(A, C, u) {
      const W = G.w;
      if (!W) return;
      const dyn = G.dyn || (G.dyn = W.solids.map((s, i) => (s.m || s.o || s.k || s.f ? i : -1)).filter(i => i >= 0));
      W.t = A.tm + (C.tm - A.tm) * u; W.shake = A.sk + (C.sk - A.sk) * u; W.rl = A.rl + (C.rl - A.rl) * u;
      G.scores = A.sc; G.winner = A.wn; G.rn = A.rn; G.ph = SF_PH[A.ph]; G.pt = A.pt;
      W.fighters.forEach((f, i) => {
        const a = A.F[i], c = C.F[i] || a;
        if (!a) return;
        for (let k = 0; k < 22; k++) f.p[k] = a[k] + (c[k] - a[k]) * u;
        const s = u > .5 ? c : a;
        f.face = s[22]; f.hp = s[23]; const fl = s[24];
        f.alive = !!(fl & 1); f.mode = fl & 2 ? 'rag' : 'ctl'; f.blk = fl & 4 ? 1 : 0; f.inv = fl & 16 ? 1 : 0; f.bm = s[25];
        f.wpn = s[26] >= 0 ? { k: SF_WK[s[26]], ammo: s[27] } : null;
        f.wa = angLerp(a[28], c[28], u); f.spin = fl & 8 ? 1 : 0; f.t = a[30] + (c[30] - a[30]) * u;
      });
      dyn.forEach((si, i) => {
        const s = W.solids[si], a = A.So[i], c = C.So[i] || a;
        if (!a) return;
        s.x = a[0] + (c[0] - a[0]) * u; s.y = a[1] + (c[1] - a[1]) * u; s.sh = c[2]; s.fs = c[3]; s.hot = c[4];
      });
      W.saws.forEach((s, i) => { const a = A.Sw[i], c = C.Sw[i] || a; if (a) { s.x = a[0] + (c[0] - a[0]) * u; s.y = a[1] + (c[1] - a[1]) * u; s.rot = W.t * 14; } });
      const dt = Math.max(0, (C.ht - A.ht) * u / 1000);
      const cm = new Map(C.Wp.map(e => [e[0], e]));
      W.weapons = A.Wp.map(e => { const c = cm.get(e[0]) || e; return { id: e[0], k: SF_WK[e[1]], x: e[2] + (c[2] - e[2]) * u, y: e[3] + (c[3] - e[3]) * u, rot: e[4] + (c[4] - e[4]) * u, onG: !!e[5], ammo: e[6] }; });
      const cc = new Map(C.Cr.map(e => [e[0], e]));
      W.crates = A.Cr.map(e => { const c = cc.get(e[0]) || e; return { id: e[0], x: e[1] + (c[1] - e[1]) * u, y: e[2] + (c[2] - e[2]) * u, st: e[3], sw: e[4], t: W.t }; });
      W.bullets = A.Bu.map(b => ({ k: b[0], x: b[1] + b[3] * dt, y: b[2] + b[4] * dt, vx: b[3], vy: b[4] }));
      W.snakes = A.Sn.map(s => ({ x: s[0], y: s[1], dir: s[2], air: s[3], ph: s[4] }));
    }
    function guestFrame(dt, now) {
      const B = G.buf, W = G.w;
      if (!W || !B.length) return;
      const tr = now - G.off - 110;
      while (B.length > 2 && B[1].ht <= tr) B.shift();
      const A = B[0], C = B[1] || B[0];
      const u = C.ht > A.ht ? clamp((tr - A.ht) / (C.ht - A.ht), 0, 1) : 0;
      for (const s of B) if (!s.done && s.ht <= tr) { s.done = 1; for (const e of s.E) fxEvent(e); }
      const prev = G.ph;
      guestApply(A, C, u);
      if (G.ph !== prev) {
        if (G.ph === 'play') snd.beep(1);
        if (G.ph === 'end') { const w = A.F; let wi = A.wn; if (wi >= 0 && G.players[wi]) { G.focus = [W.fighters[wi].p[4], W.fighters[wi].p[5] - 20]; if (wi === G.me) snd.win(); else snd.lose(); } else G.focus = [480, 270]; scoreText(); G.endT = 0; }
        if (G.ph === 'score') { G.endT = 0; snd.tick(); }
        if (G.ph === 'over' && !G.overShown) { G.overShown = true; showOver(); }
      }
      if (G.ph === 'count') { const c = Math.ceil(G.pt); if (c !== G.lastCount && G.pt > 0) snd.beep(0); G.lastCount = c; }
      G.endT += dt;
      sfFxStep(G.fx, W, dt);
    }
    function guestSend(now) {
      const W = G.w;
      if (!W || !api.net.connected || !G.pids) return;
      const f = W.fighters[G.me];
      if (!f) return;
      const bits = localBits(f), ang = f.in.ang == null ? null : q2(f.in.ang);
      const change = bits !== G.lastIn;
      const angCh = ang !== G.lastAng && (ang == null || G.lastAng == null || Math.abs(ang - G.lastAng) > .03);
      if (change) { G.lastIn = bits; G.lastAng = ang; G.lastSend = now; api.net.send({ t: 'i', s: ++G.inSeq, b: bits, a: ang }); }
      else if ((angCh && now - G.lastSend > 30) || now - G.lastSend > 60) { G.lastAng = ang; G.lastSend = now; api.net.send({ t: 'i', s: ++G.inSeq, b: bits, a: ang }, true); }
    }

    function hudChips(W) {
      const n = G.players.length, wins = G.wins;
      for (let i = 0; i < n; i++) {
        const p = G.players[i], col = SF_COL[i], x = 480 + (i - (n - 1) / 2) * 212, y = 21, f = W.fighters[i];
        g.save();
        g.globalAlpha = f && !f.alive && G.ph === 'play' ? .5 : .95;
        sfRound(g, x - 100, y - 15, 200, 30, 15); g.fillStyle = 'rgba(255,255,255,.78)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.16)'; g.stroke();
        g.fillStyle = col.d; g.beginPath(); g.arc(x - 82, y, 10, 0, TAU); g.fill(); g.fillStyle = col.c; g.beginPath(); g.arc(x - 82, y, 7.6, 0, TAU); g.fill();
        sfText(g, p.name.slice(0, 9), x - 66, y + 1, 13, '#222', 'left');
        if (wins <= 8) {
          const sp = wins > 5 ? 11 : 13;
          for (let k = 0; k < wins; k++) {
            const px = x + 88 - (wins - 1 - k) * sp;
            g.beginPath(); g.arc(px, y, 4.3, 0, TAU);
            if (k < G.scores[i]) { g.fillStyle = col.c; g.fill(); g.lineWidth = 1.6; g.strokeStyle = col.d; g.stroke(); } else { g.fillStyle = 'rgba(0,0,0,.14)'; g.fill(); }
          }
        } else sfText(g, G.scores[i] + '/' + wins, x + 88, y + 1, 13, '#222', 'right');
        g.restore();
        if (f && f.wpn && f.alive) {
          const S = SF_WP[f.wpn.k];
          g.save(); g.globalAlpha = .9;
          sfText(g, S.n + (S.ammo ? ' ' + f.wpn.ammo : ''), x, y + 27, 11, '#fff', 'center', 'rgba(0,0,0,.55)', 800);
          g.restore();
        }
      }
    }
    function hudCenter(W) {
      const mapName = W.map.n;
      if (G.ph === 'count') {
        const c = Math.ceil(G.pt), fr = G.pt - Math.floor(G.pt);
        g.save();
        const sc = 1 + (1 - fr) * .0 + Math.pow(fr, 3) * .5;
        g.translate(480, 220); g.scale(sc, sc);
        g.globalAlpha = clamp(fr * 3, 0, 1) * .3 + .7;
        sfText(g, c > 0 ? String(c) : '', 0, 0, 120, '#fff', 'center', 'rgba(0,0,0,.55)');
        g.restore();
        sfText(g, `ROUND ${G.rn}`, 480, 118, 22, '#fff', 'center', 'rgba(0,0,0,.5)');
        sfText(g, mapName.toUpperCase(), 480, 146, 34, '#fff', 'center', 'rgba(0,0,0,.5)');
        const me = W.fighters[G.me];
        if (me && G.players[G.me] && G.players[G.me].kind === 'me') {
          const bob = Math.sin(performance.now() / 160) * 3;
          g.fillStyle = SF_COL[G.me].c; g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2;
          const x = me.p[0], y = me.p[1] - 26 + bob;
          g.beginPath(); g.moveTo(x - 9, y - 12); g.lineTo(x + 9, y - 12); g.lineTo(x, y); g.closePath(); g.fill(); g.stroke();
          sfText(g, 'YOU', x, y - 21, 12, '#fff', 'center', 'rgba(0,0,0,.6)');
        }
      } else if (G.ph === 'play' && G.pt <= 0) {
        const t = (performance.now() - G.t0) / 1000;
        if (t < 1) { g.save(); g.globalAlpha = 1 - t; const sc = 1 + t * .35; g.translate(480, 220); g.scale(sc, sc); sfText(g, 'FIGHT!', 0, 0, 96, '#ffd23f', 'center', 'rgba(0,0,0,.6)'); g.restore(); }
        const rs = W.map.rise || { from: 70 };
        if (W.rl < SF_H - 10) {
          const warn = Math.sin(performance.now() / 150) * .5 + .5;
          sfText(g, 'LAVA RISING', 480, 64, 18, `rgba(255,${Math.round(110 + warn * 100)},40,1)`, 'center', 'rgba(0,0,0,.55)');
        } else if (rs.from < 1e8 && W.t > rs.from - 7 && W.t < rs.from) sfText(g, 'LAVA RISES SOON', 480, 64, 18, '#ffb21f', 'center', 'rgba(0,0,0,.55)');
      } else if (G.ph === 'end') {
        const a = clamp(G.endT / .3, 0, 1);
        g.save(); g.globalAlpha = a;
        const wn = G.winner >= 0 ? G.players[G.winner].name : '', txt = G.winner >= 0 ? (wn === 'You' ? 'YOU WIN THE ROUND' : `${wn.toUpperCase()} WINS THE ROUND`) : 'DRAW';
        sfText(g, txt, 480, 96, 40, G.winner >= 0 ? SF_COL[G.winner].c : '#fff', 'center', 'rgba(0,0,0,.65)');
        g.restore();
      } else if (G.ph === 'score') {
        const n = G.players.length, h = 74 + n * 44, y0 = 270 - h / 2, last = Math.max(...G.scores) >= G.wins;
        g.save();
        g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 0, SF_W, SF_H);
        const a = clamp(G.endT / .25, 0, 1);
        g.globalAlpha = a; g.translate(0, (1 - a) * 18);
        sfRound(g, 250, y0, 460, h, 22); g.fillStyle = 'rgba(255,255,255,.96)'; g.fill();
        sfText(g, last ? 'MATCH POINT' : `ROUND ${G.rn} COMPLETE`, 480, y0 + 30, 22, '#222');
        for (let i = 0; i < n; i++) {
          const col = SF_COL[i], y = y0 + 74 + i * 44, win = i === G.winner;
          if (win) { sfRound(g, 266, y - 19, 428, 38, 19); g.fillStyle = 'rgba(0,0,0,.07)'; g.fill(); }
          g.fillStyle = col.d; g.beginPath(); g.arc(296, y, 14, 0, TAU); g.fill(); g.fillStyle = col.c; g.beginPath(); g.arc(296, y, 11, 0, TAU); g.fill();
          sfText(g, G.players[i].name, 322, y + 1, 18, '#222', 'left');
          if (G.wins <= 8) {
            for (let k = 0; k < G.wins; k++) {
              const px = 668 - (G.wins - 1 - k) * 28, filled = k < G.scores[i], fresh = win && k === G.scores[i] - 1;
              let r = 9;
              if (fresh) r = 9 + Math.max(0, Math.sin(clamp(G.endT / .6, 0, 1) * Math.PI)) * 6;
              g.beginPath(); g.arc(px, y, r, 0, TAU);
              if (filled) { g.fillStyle = col.c; g.fill(); g.lineWidth = 2.5; g.strokeStyle = col.d; g.stroke(); } else { g.fillStyle = 'rgba(0,0,0,.12)'; g.fill(); }
            }
          } else sfText(g, G.scores[i] + ' / ' + G.wins, 668, y + 1, 20, '#222', 'right');
        }
        g.restore();
      }
    }
    function hudFeed() {
      const now = performance.now();
      G.feed = G.feed.filter(q => now - q.t < 4200);
      let y = SF_H - 16;
      for (let i = G.feed.length - 1; i >= 0; i--) {
        const q = G.feed[i], a = clamp((4200 - (now - q.t)) / 600, 0, 1);
        g.save(); g.globalAlpha = a;
        sfText(g, q.s, 14, y, 14, q.c, 'left', 'rgba(0,0,0,.7)');
        g.restore();
        y -= 20;
      }
    }

    function render(dt) {
      const W = G.w;
      g.clearRect(0, 0, SF_W, SF_H);
      if (!W) { g.fillStyle = '#fde68a'; g.fillRect(0, 0, SF_W, SF_H); return; }
      g.save();
      if (G.ph === 'end' || G.ph === 'score') {
        const z = 1 + .28 * (G.ph === 'end' ? clamp(G.endT / .9, 0, 1) : 1), cx = G.focus[0], cy = G.focus[1];
        if (z > 1.001) {
          const ox = clamp(480 - cx * z, SF_W - SF_W * z, 0), oy = clamp(270 - cy * z, SF_H - SF_H * z, 0);
          g.translate(ox, oy); g.scale(z, z);
        }
      }
      sfDrawWorld(g, W, G.fx, null);
      g.restore();
      if (G.ph !== 'menu') { hudChips(W); hudCenter(W); hudFeed(); }
    }

    function saveResume() {
      if (G.role !== 'host') return;
      try {
        sessionStorage.setItem('gameplay:sf:' + api.net.code, JSON.stringify({ at: Date.now(), code: api.net.code, sc: G.scores, wins: G.wins, rn: G.rn, names: G.players.map(p => p.name), kinds: G.players.map(p => p.kind === 'bot' ? 0 : 1), lastMi: G.lastMi, set: { lvl: saved.lvl, drops: saved.drops, sd: saved.sd, map: saved.map } }));
      } catch (e) {}
    }
    function clearResume() { try { sessionStorage.removeItem('gameplay:sf:' + api.net.code); } catch (e) {} }
    function loadResume() {
      try {
        const x = JSON.parse(sessionStorage.getItem('gameplay:sf:' + api.net.code) || 'null');
        if (x && x.code === api.net.code && Date.now() - x.at < 432e5 && Math.max(...x.sc) < x.wins) return x;
      } catch (e) {}
      return null;
    }

    function setUi(html, cls) { ui.className = 'sf-ui ' + (cls || ''); ui.innerHTML = html; ui.hidden = false; }
    function hideUi() { ui.hidden = true; ui.innerHTML = ''; ui.onclick = null; }

    function figCanvas(c, list) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = +c.dataset.w, h = +c.dataset.h;
      c.width = w * dpr; c.height = h * dpr;
      const q = c.getContext('2d');
      q.setTransform(dpr, 0, 0, dpr, 0, 0);
      const k = (h - 6) / 62;
      q.scale(k, k);
      list.forEach((o, i) => sfDrawFighter(q, sfIconFighter(o.s, (i + .5) * (w / k / list.length), h / k - 4, o), null));
    }

    function menuHtml() {
      const seg = (k, arr) => `<div class="sf-seg" data-k="${k}">${arr.map(a => `<button data-v="${a[0]}">${a[1]}</button>`).join('')}</div>`;
      return `<div class="sf-card"><canvas class="sf-logo-c" data-w="320" data-h="64"></canvas><div class="sf-logo">STICK FIGHT</div><div class="sf-sub">Last stick standing wins the round.</div>
<div class="sf-modes"><button class="sf-mode" data-m="bots"><canvas data-w="132" data-h="62"></canvas><b>vs Bots</b><small>1 to 3 bots</small></button><button class="sf-mode" data-m="online"><canvas data-w="132" data-h="62"></canvas><b>Online</b><small>2 to 4 players</small></button></div>
<div class="sf-opts"><div class="sf-row"><span>Bots</span>${seg('bots', [[1, '1'], [2, '2'], [3, '3']])}<span class="sf-gap">Skill</span>${seg('lvl', SF_LVL.map((n, i) => [i + 1, n]))}</div>
<div class="sf-row"><span>First to</span>${seg('wins', [[3, '3'], [5, '5'], [7, '7'], [10, '10']])}<span class="sf-gap">Weapons</span>${seg('drops', [[0, 'None'], [1, 'Normal'], [2, 'Many']])}<span class="sf-gap">Sudden death</span>${seg('sd', [[1, 'On'], [0, 'Off']])}</div></div>
<div class="sf-maps-h">Arena</div><div class="sf-maps"><button class="sf-map" data-map="-1"><span class="sf-rnd">?</span><em>Random</em></button>${SF_MAPS.map((m, i) => `<button class="sf-map" data-map="${i}"><canvas width="128" height="72"></canvas><em>${esc(m.n)}</em></button>`).join('')}</div>
<div class="sf-help">${touchDev ? 'Left stick moves, right stick aims and attacks' : 'A / D move, W or Space jump, J or click punch and fire, K or right click block, L throw, mouse aims'}</div></div>`;
    }
    let thumbDone = false;
    function showMenu() {
      G.ph = 'menu'; G.role = null; G.paused = false; mb.hidden = true; G.demoT = 0; G.overShown = false; G.buf = []; G.dyn = null;
      api.hideOverlay();
      if (tbEl) tbEl.hidden = true;
      startDemo();
      setUi(menuHtml(), 'menu');
      const figs = ui.querySelectorAll('canvas[data-w]');
      figCanvas(figs[0], [{ s: 0, wpn: 'pistol', a: -.2 }, { s: 1, ph: 1.3, vx: 150 }, { s: 2, atk: 1, face: -1 }, { s: 3, wpn: 'sword', face: -1, a: Math.PI + .3 }]);
      figCanvas(figs[1], [{ s: 0, wpn: 'shotgun' }, { s: 1, face: -1, blk: 1 }]);
      figCanvas(figs[2], [{ s: 2, atk: 1 }, { s: 3, face: -1, ph: 1, vx: 120 }, { s: 1, wpn: 'uzi', face: -1, a: Math.PI }]);
      const cs = ui.querySelectorAll('.sf-map canvas');
      cs.forEach((c, i) => sfThumb(c, i));
      const sync = () => {
        ui.querySelectorAll('.sf-seg').forEach(s => s.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(saved[s.dataset.k]) === b.dataset.v)));
        ui.querySelectorAll('.sf-map').forEach(b => b.classList.toggle('on', +b.dataset.map === saved.map));
        ui.querySelectorAll('.sf-mode').forEach(b => b.classList.toggle('on', b.dataset.m === saved.mode));
      };
      sync();
      ui.onclick = e => {
        const sb = e.target.closest('.sf-seg button');
        if (sb) { saved[sb.parentNode.dataset.k] = +sb.dataset.v; api.save(saved); sync(); api.sfx('tap'); return; }
        const mp = e.target.closest('.sf-map');
        if (mp) { saved.map = +mp.dataset.map; api.save(saved); sync(); api.sfx('tap'); return; }
        const md = e.target.closest('.sf-mode');
        if (md) { api.sfx('tap'); saved.mode = md.dataset.m; api.save(saved); if (md.dataset.m === 'online') goOnline(); else startSolo(); }
      };
    }
    function showOver() {
      mb.hidden = true;
      const sc = G.scores, best = Math.max(...sc), win = sc.indexOf(best), me = G.me;
      const n = G.players.length;
      const mine = G.players[me] && G.players[me].kind === 'me';
      const stats = G.players.map((p, i) => [`${SF_COL[i].n} · ${esc(p.name)}`, sc[i]]);
      const title = win === me && mine ? 'You win the match!' : `${esc(G.players[win].name)} wins the match`;
      if (G.role === 'guest') {
        api.overlay({ kicker: 'Match over', title, text: 'Waiting for the host to start a rematch.', stats, button: null, secondary: 'Leave', onSecondary: leave });
        return;
      }
      if (G.role === 'host') {
        api.overlay({ kicker: 'Match over', title, stats, button: 'Rematch', onAction: () => hostRematch(), secondary: 'Lobby', onSecondary: () => goOnline() });
        return;
      }
      api.overlay({ kicker: win === 0 ? 'Victory' : 'Match over', title, stats, button: 'Play again', onAction: () => startSolo(), secondary: 'Menu', onSecondary: showMenu });
    }
    function leave() {
      if (G.role) { try { api.net.close(); } catch (e) {} }
      G.role = null; showMenu();
    }

    function beginMatchUi() {
      hideUi(); mb.hidden = false; api.hideOverlay(); G.overShown = false; G.submitted = false;
      if (tbEl) tbEl.hidden = false;
      keys.clear();
    }
    function startSolo() {
      G.role = null;
      const nb = clamp(saved.bots, 1, 3);
      G.players = [{ slot: 0, name: 'You', kind: 'me' }];
      const bn = SF_BOTNAMES.slice().sort(() => Math.random() - .5);
      for (let i = 0; i < nb; i++) G.players.push({ slot: i + 1, name: bn[i], kind: 'bot', lvl: saved.lvl });
      G.scores = G.players.map(() => 0); G.wins = saved.wins; G.rn = 0; G.me = 0; G.lastMi = -1;
      beginMatchUi();
      startRound();
    }

    async function goOnline() {
      if (!G.hooked) hookNet();
      api.hideOverlay();
      G.ph = 'lobby'; G.role = null; hideUi(); mb.hidden = true; if (tbEl) tbEl.hidden = true; G.buf = []; G.overShown = false;
      const wasNew = api.net.invite === 'NEW';
      const r = await api.net.room({ title: 'Stick Fight', sizes: [2, 3, 4], defaultSize: 4, min: 2, max: 4, bots: true });
      if (!api.alive) return;
      if (!r) { showMenu(); return; }
      G.role = r.role;
      if (r.role === 'host') {
        G.hostPlayers = r.players.slice(0, 4); G.size = Math.min(4, +r.size || G.hostPlayers.length); G.bots = !!r.bots;
        const sv = G.firstRoom !== false && wasNew ? loadResume() : null;
        G.firstRoom = false;
        if (sv) offerResume(sv); else hostStart(null);
      } else {
        G.ph = 'wait'; G.me = -1;
        setUi('<div class="sf-card sf-pan"><p class="sf-k">Online</p><h3>Connected</h3><p class="sf-t">Waiting for the host to start the match.</p><div class="sf-btns"><button class="g-btn ghost" data-b="leave">Leave</button></div></div>', 'panel');
        ui.onclick = e => { if (e.target.closest('[data-b="leave"]')) leave(); };
      }
    }
    function offerResume(sv) {
      G.ph = 'wait';
      const sc = sv.sc.join(' - ');
      setUi(`<div class="sf-card sf-pan"><p class="sf-k">Online</p><h3>Game in progress</h3><p class="sf-t">Saved match at round ${sv.rn}, score ${sc}.</p><div class="sf-btns"><button class="g-btn" data-b="go">Resume game</button><button class="g-btn ghost" data-b="new">New game</button><button class="g-btn ghost" data-b="leave">Leave</button></div></div>`, 'panel');
      ui.onclick = e => {
        const b = e.target.closest('[data-b]'); if (!b) return;
        api.sfx('tap');
        if (b.dataset.b === 'go') hostStart(sv); else if (b.dataset.b === 'new') { clearResume(); hostStart(null); } else leave();
      };
    }
    function hostStart(sv) {
      const hp = G.hostPlayers, size = G.size;
      const total = G.bots ? Math.max(size, hp.length) : hp.length;
      const players = [];
      if (sv) {
        const used = new Set();
        sv.names.forEach((nm, i) => {
          if (i === 0) { players.push({ slot: 0, name: hp[0].name, kind: 'me', id: hp[0].id }); return; }
          if (sv.kinds[i]) {
            const gi = hp.findIndex((q, k) => k > 0 && !used.has(k) && q.name === nm);
            if (gi >= 0) { used.add(gi); players.push({ slot: i, name: hp[gi].name, kind: 'net', id: hp[gi].id }); return; }
            players.push({ slot: i, name: nm.slice(0, 10) + ' bot', kind: 'bot', lvl: sv.set.lvl });
          } else players.push({ slot: i, name: nm, kind: 'bot', lvl: sv.set.lvl });
        });
        hp.forEach((q, k) => { if (k > 0 && !used.has(k) && players.length < 4) { const sl = players.findIndex(p => p.kind === 'bot'); if (sl >= 0) players[sl] = { slot: sl, name: q.name, kind: 'net', id: q.id }; } });
        Object.assign(saved, { lvl: sv.set.lvl, drops: sv.set.drops, sd: sv.set.sd, map: sv.set.map });
        G.wins = sv.wins; G.scores = sv.sc.slice(); G.rn = sv.rn - 1; G.lastMi = sv.lastMi;
      } else {
        hp.forEach((q, i) => players.push({ slot: i, name: q.name, kind: i === 0 ? 'me' : 'net', id: q.id }));
        const bn = SF_BOTNAMES.slice().sort(() => Math.random() - .5);
        for (let i = hp.length; i < total; i++) players.push({ slot: i, name: bn[i], kind: 'bot', lvl: saved.lvl });
        G.wins = saved.wins; G.scores = players.map(() => 0); G.rn = 0; G.lastMi = -1;
      }
      G.players = players; G.me = 0; G.pids = players.map(p => p.id || null); G.rin = {};
      players.forEach(p => { if (p.kind === 'net') G.rin[p.slot] = { bits: 0, stick: 0, ang: null, s: 0 }; });
      beginMatchUi();
      sendCfg(null);
      startRound();
    }
    function cfgMsg(slot) {
      return { t: 'cfg', me: slot, names: G.players.map(p => p.name), kinds: G.players.map(p => p.kind === 'bot' ? 0 : 1), wins: G.wins, sc: G.scores };
    }
    function sendCfg(only) {
      G.players.forEach(p => { if (p.kind === 'net' && (!only || only === p.id)) api.net.sendTo(p.id, cfgMsg(p.slot)); });
    }
    function hostRematch() {
      api.hideOverlay();
      G.scores = G.players.map(() => 0); G.rn = 0; G.lastMi = -1; G.submitted = false;
      beginMatchUi();
      sendCfg(null);
      startRound();
    }

    function hookNet() {
      G.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || !G.role) return;
        if (G.role === 'host') {
          if (d.t === 'i') {
            const p = G.players.find(q => q.kind === 'net' && q.id === from);
            if (!p) return;
            const r = G.rin[p.slot] || (G.rin[p.slot] = { bits: 0, stick: 0, ang: null, s: 0 });
            if (!(d.s > r.s)) return;
            r.s = d.s;
            const nb = d.b | 0;
            r.stick |= nb & ~r.bits;
            r.bits = nb; r.ang = typeof d.a === 'number' ? d.a : null;
          }
        } else {
          if (d.t === 'cfg') {
            G.me = d.me | 0; G.wins = d.wins; G.scores = d.sc.slice(); G.names = d.names; G.kinds = d.kinds;
            G.players = d.names.map((nm, i) => ({ slot: i, name: nm, kind: i === G.me ? 'me' : d.kinds[i] ? 'net' : 'bot' }));
            G.overShown = false; G.buf = []; G.offSet = false; G.dyn = null; G.w = null; G.lastIn = -1; G.inSeq = 0;
            api.hideOverlay(); hideUi(); mb.hidden = false; if (tbEl) tbEl.hidden = false; G.ph = 'count'; keys.clear();
          } else if (d.t === 'map') {
            if (!G.players.length) return;
            G.w = makeWorld(d.mi, d.sd); G.dyn = null; G.buf = []; sfFxReset(G.fx); G.feed = []; G.rn = d.rn; G.mi = d.mi; G.t0 = performance.now(); G.focus = [480, 270];
          } else if (d.t === 'names') {
            d.names.forEach((nm, i) => { if (G.players[i]) { G.players[i].name = nm; if (G.w && G.w.fighters[i]) G.w.fighters[i].name = nm; } });
          } else if (d.t === 's') {
            if (!G.w) return;
            const now = performance.now(), o = now - d.ht;
            G.off = G.offSet ? Math.min(o, G.off + 1.5) : o; G.offSet = true;
            const B = G.buf;
            let j = B.length;
            while (j > 0 && B[j - 1].q > d.q) j--;
            if (j > 0 && B[j - 1].q === d.q) return;
            B.splice(j, 0, d);
            if (B.length > 40) B.shift();
          }
        }
      });
      api.net.on('leave', pl => {
        if (G.role !== 'host' || !pl) return;
        const p = G.players.find(q => q.kind === 'net' && q.id === pl.id);
        if (!p) return;
        p.kind = 'bot'; p.lvl = saved.lvl; p.name = p.name.slice(0, 8) + ' bot'; delete G.rin[p.slot];
        const f = G.w && G.w.fighters[p.slot];
        if (f) { f.bot = null; f.lvl = saved.lvl; f.name = p.name; }
        api.net.send({ t: 'names', names: G.players.map(q => q.name) });
        api.toast(pl.name + ' left. A bot takes over.');
        saveResume();
      });
      api.net.on('rejoin', pl => {
        if (G.role !== 'host' || !pl || !G.players.length) return;
        const p = G.players.find(q => q.kind === 'net' && q.id === pl.id);
        if (!p) return;
        api.net.sendTo(pl.id, cfgMsg(p.slot));
        if (G.w) api.net.sendTo(pl.id, { t: 'map', mi: G.mi, rn: G.rn, sd: saved.sd });
        if (G.ph === 'over') api.net.sendTo(pl.id, { t: 'names', names: G.players.map(q => q.name) });
      });
      api.net.on('lobby', () => { if (G.role === 'guest') goOnline(); });
      api.net.on('close', why => {
        if (!G.role) return;
        G.role = null; G.ph = 'left'; mb.hidden = true; if (tbEl) tbEl.hidden = true;
        api.hideOverlay();
        setUi(`<div class="sf-card sf-pan"><p class="sf-k">Online</p><h3>${why === 'kicked' ? 'You were removed' : why === 'host-left' ? 'The host left' : 'Connection lost'}</h3><p class="sf-t">${why === 'host-left' ? 'The host ended the online match.' : why === 'kicked' ? 'The host removed you from the match.' : 'The connection to the host was lost.'}</p><div class="sf-btns"><button class="g-btn" data-b="on">Online lobby</button><button class="g-btn ghost" data-b="menu">Menu</button></div></div>`, 'panel');
        ui.onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; api.sfx('tap'); if (b.dataset.b === 'on') goOnline(); else showMenu(); };
        api.sfx('lose');
      });
    }

    function pausePanel() {
      if (G.ph === 'menu' || G.ph === 'lobby' || G.ph === 'wait' || G.ph === 'left') return;
      if (G.role) {
        setUi('<div class="sf-card sf-pan"><p class="sf-k">Online match</p><h3>Menu</h3><div class="sf-btns"><button class="g-btn" data-b="res">Resume</button><button class="g-btn ghost" data-b="leave">Leave match</button></div></div>', 'panel');
      } else {
        G.paused = true;
        setUi('<div class="sf-card sf-pan"><p class="sf-k">Paused</p><h3>Menu</h3><div class="sf-btns"><button class="g-btn" data-b="res">Resume</button><button class="g-btn ghost" data-b="rs">Restart match</button><button class="g-btn ghost" data-b="leave">Quit to menu</button></div></div>', 'panel');
      }
      ui.onclick = e => {
        const b = e.target.closest('[data-b]'); if (!b) return;
        api.sfx('tap');
        if (b.dataset.b === 'res') { hideUi(); G.paused = false; keys.clear(); }
        else if (b.dataset.b === 'rs') { G.paused = false; startSolo(); }
        else { G.paused = false; leave(); }
      };
    }
    api.on(mb, 'click', pausePanel);

    api.on(window, 'keydown', e => {
      if (e.target && e.target.closest && e.target.closest('input,textarea')) return;
      if (G.ph === 'menu' && e.code === 'Enter' && !ui.hidden) { e.preventDefault(); api.sfx('tap'); if (saved.mode === 'online') goOnline(); else startSolo(); return; }
      if (G.ph !== 'menu' && !G.paused && ['count', 'play', 'end', 'score'].includes(G.ph) && ui.hidden && (SF_KM.l.concat(SF_KM.r, SF_KM.u, SF_KM.d, SF_KM.j, SF_KM.a, SF_KM.b, SF_KM.x)).includes(e.code)) e.preventDefault();
    });
    api.on(cv, 'pointermove', e => { if (e.pointerType === 'touch') return; const p = C.toLocal(e); mouse.x = p.x; mouse.y = p.y; mouse.t = performance.now(); });
    api.on(cv, 'pointerdown', e => {
      if (e.pointerType === 'touch') return;
      const p = C.toLocal(e); mouse.x = p.x; mouse.y = p.y; mouse.t = performance.now();
      if (e.button === 0) mouse.l = 1; else if (e.button === 2) mouse.r = 1;
    });
    api.on(window, 'pointerup', e => { if (e.button === 0) mouse.l = 0; else if (e.button === 2) mouse.r = 0; });
    api.on(window, 'blur', () => { mouse.l = mouse.r = 0; });
    api.on(cv, 'contextmenu', e => e.preventDefault());

    (function buildTouch() {
      const bar = touchBar(root, {
        l: [{ k: 'j', l: 'JUMP', n: 'Jump', c: 'big' }],
        r: [{ k: 'b', l: 'BLOCK', n: 'Block' }, { k: 'x', l: 'DROP', n: 'Throw weapon' }]
      }, th);
      const lg = bar.querySelector('.tb-l'), rg = bar.querySelector('.tb-r');
      const mk = () => { const s = document.createElement('div'); s.className = 'tb-stick'; s.innerHTML = '<i></i>'; return s; };
      const ms = mk(), as = mk();
      lg.prepend(ms); rg.append(as);
      bumpStick(ms, (dx, dy) => { th.l = dx < -.3 ? 1 : 0; th.r = dx > .3 ? 1 : 0; th.u = dy < -.55 ? 1 : 0; th.d = dy > .55 ? 1 : 0; });
      bumpStick(as, (dx, dy) => { tAim.x = dx; tAim.y = dy; tAim.m = Math.hypot(dx, dy); });
      bar.hidden = true;
      tbEl = bar;
    })();

    api.loop((dt, now) => {
      if (G.role === 'guest') {
        guestFrame(dt, now);
        if (G.ph === 'count' || G.ph === 'play') guestSend(now);
      } else {
        hostFrame(dt);
        hostSend(now);
      }
      render(dt);
    });

    const bgEnd = bgHost(api, root, () => G.role === 'host' && !!G.w, (d, now) => { hostFrame(d); hostSend(now); });
    root.__sf = { G, saved, snapshot, fxEvent };
    if (api.net.invite) { showMenu(); hideUi(); goOnline(); } else showMenu();
    return { destroy() { bgEnd(); aud.close(); } };
  }

  Ameplay.register({
    id: 'stick-fight',
    title: 'Stick Fight',
    category: 'Action',
    tint: '#f7c61b',
    blurb: 'Stickmen brawl with guns, swords and rockets. Last one standing wins the round.',
    help: '<kbd>A</kbd><kbd>D</kbd> move · <kbd>W</kbd> or <kbd>Space</kbd> jump (also off walls) · <kbd>J</kbd> or click punch and fire · <kbd>K</kbd> or right click block · <kbd>L</kbd> throw weapon · mouse aims · touch: sticks and buttons · online: 2 to 4 players',
    better: 'high',
    format: v => v + ' pts',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="12" r="6" fill="currentColor"/><path d="M30 18v20M30 38l-9 16M30 38l10 16M30 24l-12 8M30 24l16-4"/><path d="M46 20l12-4" stroke-width="3"/></svg>',
    css: `.gm-stick-fight{gap:0}
.gm-stick-fight .sf-wrap{position:relative;width:min(100%,960px,calc((100dvh - var(--goff,250px)) * 1.7778));margin:0 auto;touch-action:none;-webkit-user-select:none;user-select:none;border-radius:var(--r);overflow:hidden;background:#fde68a;box-shadow:0 0 0 1px var(--line)}
.gm-stick-fight .sf-wrap canvas.g-canvas{display:block;width:100%;touch-action:none;margin:0}
.gm-stick-fight .sf-ui{position:absolute;inset:0;display:flex;padding:10px;overflow:auto;background:rgba(255,255,255,.62);touch-action:pan-y}
.gm-stick-fight .sf-ui.panel{background:rgba(255,255,255,.8)}
.gm-stick-fight .sf-ui[hidden],.gm-stick-fight .sf-mb[hidden],.gm-stick-fight .tb[hidden]{display:none!important}
.gm-stick-fight .sf-card{width:100%;max-width:760px;margin:auto;text-align:center;color:#25232e;font-family:var(--sans)}
.gm-stick-fight .sf-logo-c{width:210px;height:42px;display:block;margin:0 auto}
.gm-stick-fight .sf-logo{font:900 italic clamp(28px,6vw,46px)/1 var(--sans);letter-spacing:.03em;color:#16141c;text-shadow:3px 3px 0 rgba(0,0,0,.12)}
.gm-stick-fight .sf-sub{font-weight:800;color:#6d6b78;margin:3px 0 10px;font-size:13px}
.gm-stick-fight .sf-modes{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-width:440px;margin:0 auto}
.gm-stick-fight .sf-mode{display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 6px 7px;border:2px solid #d7d5df;border-radius:14px;background:#fff;cursor:pointer;font-family:var(--sans);color:#25232e;box-shadow:0 3px 0 #d7d5df;transition:transform .12s,border-color .12s}
.gm-stick-fight .sf-mode:hover,.gm-stick-fight .sf-mode.on{border-color:#16141c}
.gm-stick-fight .sf-mode:hover{transform:translateY(-2px)}
.gm-stick-fight .sf-mode canvas{width:100px;height:47px}
.gm-stick-fight .sf-mode b{font-size:15px;font-weight:900}
.gm-stick-fight .sf-mode small{font-size:11px;font-weight:800;color:#8a8896;line-height:1.2}
.gm-stick-fight .sf-opts{display:flex;flex-direction:column;gap:5px;margin-top:10px;align-items:center}
.gm-stick-fight .sf-row{display:flex;flex-wrap:wrap;gap:5px 6px;align-items:center;justify-content:center}
.gm-stick-fight .sf-row>span{font-size:10.5px;font-weight:900;color:#7d7b88;text-transform:uppercase;letter-spacing:.06em}
.gm-stick-fight .sf-row>span.sf-gap{margin-left:8px}
.gm-stick-fight .sf-seg{display:inline-flex;background:rgba(0,0,0,.08);border-radius:999px;padding:2px}
.gm-stick-fight .sf-seg button{border:0;background:none;font:800 12px var(--sans);color:#55535f;padding:5px 10px;border-radius:999px;cursor:pointer;min-height:30px}
.gm-stick-fight .sf-seg button.on{background:#16141c;color:#fff}
.gm-stick-fight .sf-maps-h{font-size:10.5px;font-weight:900;color:#7d7b88;text-transform:uppercase;letter-spacing:.06em;margin:9px 0 3px}
.gm-stick-fight .sf-maps{display:flex;gap:7px;overflow-x:auto;padding:4px 4px 8px;scrollbar-width:thin}
.gm-stick-fight .sf-map{flex:0 0 104px;border:2px solid #d7d5df;border-radius:10px;background:#fff;padding:3px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font-family:var(--sans);color:#25232e}
.gm-stick-fight .sf-map.on{border-color:#16141c;box-shadow:0 0 0 2px #f7c61b}
.gm-stick-fight .sf-map canvas{width:100%;aspect-ratio:16/9;border-radius:6px;display:block}
.gm-stick-fight .sf-map em{font:800 10.5px var(--sans);font-style:normal;white-space:nowrap}
.gm-stick-fight .sf-rnd{width:100%;aspect-ratio:16/9;border-radius:6px;display:grid;place-items:center;background:linear-gradient(135deg,#f7c61b,#3c86f4,#ee4a47,#37c25a);font:900 30px var(--sans);color:#fff;text-shadow:0 2px 0 rgba(0,0,0,.3)}
.gm-stick-fight .sf-help{font-size:11px;font-weight:700;color:#7d7b88;margin-top:2px}
.gm-stick-fight .sf-pan h3{font:900 28px/1.1 var(--sans);margin:4px 0 8px}
.gm-stick-fight .sf-k{font-size:12px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#7d7b88;margin:0}
.gm-stick-fight .sf-t{font-weight:700;color:#55535f;margin:0 0 12px}
.gm-stick-fight .sf-btns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.gm-stick-fight .sf-mb{position:absolute;right:8px;bottom:8px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(0,0,0,.14);color:#16141c;display:grid;place-items:center;cursor:pointer}
.gm-stick-fight .sf-mb:hover{background:rgba(0,0,0,.26)}
@media (max-width:600px){.gm-stick-fight .sf-ui.menu{position:relative;inset:auto}.gm-stick-fight .sf-wrap:has(.sf-ui.menu:not([hidden])) canvas.g-canvas{display:none}.gm-stick-fight .sf-map{flex-basis:76px}.gm-stick-fight .sf-ui{padding:5px;background:rgba(255,255,255,.9)}.gm-stick-fight .sf-logo-c{width:140px;height:28px}.gm-stick-fight .sf-sub{margin:0 0 4px;font-size:11px}.gm-stick-fight .sf-modes{gap:5px}.gm-stick-fight .sf-mode{flex-direction:row;gap:6px;padding:4px 8px;border-radius:10px;justify-content:center}.gm-stick-fight .sf-mode canvas{display:none}.gm-stick-fight .sf-mode b{font-size:13px}.gm-stick-fight .sf-mode small{display:none}.gm-stick-fight .sf-opts{gap:3px;margin-top:5px}.gm-stick-fight .sf-seg button{padding:3px 7px;min-height:24px;font-size:11px}.gm-stick-fight .sf-row>span{font-size:9.5px}.gm-stick-fight .sf-maps-h{margin:4px 0 1px}.gm-stick-fight .sf-help{display:none}.gm-stick-fight .sf-pan h3{font-size:20px;margin:2px 0 4px}.gm-stick-fight .sf-t{margin:0 0 6px;font-size:12px}}
${TOUCH_CSS('stick-fight')}`,
    mount(root, api) { return sfMount(root, api); }
  });

  Ameplay.covers['stick-fight'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sfc-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#fbbf24"/></linearGradient></defs><rect width="400" height="300" fill="url(#sfc-bg)"/><g fill="#fff" opacity=".35"><circle cx="70" cy="60" r="36"/><circle cx="330" cy="90" r="46"/></g><rect x="0" y="236" width="400" height="64" fill="#15131c"/><rect x="0" y="236" width="400" height="6" fill="#4a4258"/><rect x="130" y="160" width="140" height="12" fill="#15131c"/><rect x="130" y="160" width="140" height="4" fill="#4a4258"/><g stroke-linecap="round" stroke-linejoin="round" fill="none"><g stroke="#98201e" stroke-width="12"><path d="M90 168v-34M90 150l-18 16M90 150l22-8M90 168l-12 28M90 168l16 28"/><circle cx="90" cy="118" r="14" fill="#98201e"/></g><g stroke="#ee4a47" stroke-width="7.5"><path d="M90 168v-34M90 150l-18 16M90 150l22-8M90 168l-12 28M90 168l16 28"/><circle cx="90" cy="118" r="11" fill="#ee4a47"/></g><g stroke="#1a478f" stroke-width="12"><path d="M310 168v-34M310 150l18 16M310 150l-22 8M310 168l12 28M310 168l-16 28"/><circle cx="310" cy="118" r="14" fill="#1a478f"/></g><g stroke="#3c86f4" stroke-width="7.5"><path d="M310 168v-34M310 150l18 16M310 150l-22 8M310 168l12 28M310 168l-16 28"/><circle cx="310" cy="118" r="11" fill="#3c86f4"/></g><g stroke="#9a7600" stroke-width="12"><path d="M200 130v-34M200 112l-20-12M200 112l20-12M200 130l-14 28M200 130l14 28"/><circle cx="200" cy="80" r="14" fill="#9a7600"/></g><g stroke="#f7c61b" stroke-width="7.5"><path d="M200 130v-34M200 112l-20-12M200 112l20-12M200 130l-14 28M200 130l14 28"/><circle cx="200" cy="80" r="11" fill="#f7c61b"/></g></g><g fill="#26262e"><rect x="108" y="138" width="26" height="8" rx="2"/><rect x="108" y="146" width="7" height="12" rx="2"/><rect x="262" y="140" width="26" height="8" rx="2" transform="rotate(8 262 140)"/></g><g stroke="#ffe27a" stroke-width="3" stroke-linecap="round"><path d="M142 140h50"/><path d="M262 144l-44-4"/></g><circle cx="145" cy="141" r="9" fill="#fff3a0"/><circle cx="145" cy="141" r="4" fill="#fff"/></svg>`;

})();
