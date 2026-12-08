(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mulberry = s => () => {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => {
    const p = hexRgb(a), q = hexRgb(b);
    return '#' + [0, 1, 2].map(i => Math.round(lerp(p[i], q[i], t)).toString(16).padStart(2, '0')).join('');
  };
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  function makeAudio(api) {
    let ac = null, master = null, nb = null;
    const get = () => {
      if (api.muted) return null;
      if (!ac) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return null;
        try { ac = new A(); } catch (e) { return null; }
        master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination);
        nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    };
    const tone = (f0, f1, dur, type = 'square', vol = .1, delay = 0) => {
      if (!get()) return;
      const t = ac.currentTime + delay + .004, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .008);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .03);
    };
    const noise = (dur, vol = .12, f0 = 3000, f1 = 600, type = 'bandpass', delay = 0) => {
      if (!get()) return;
      const t = ac.currentTime + delay + .004, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = nb; f.type = type; f.Q.value = 1.1;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .01);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .4); s.stop(t + dur + .03);
    };
    return { tone, noise, get, ctx: () => ac, out: () => master };
  }

  function pointers(api, view, h) {
    const c = view.canvas, act = new Map();
    c.style.touchAction = 'none';
    api.on(c, 'pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button > 0) return;
      try { c.setPointerCapture(e.pointerId); } catch (x) {}
      const p = view.toLocal(e); p.id = e.pointerId; p.sx = p.x; p.sy = p.y; p.t = performance.now(); p.type = e.pointerType;
      act.set(e.pointerId, p);
      if (h.down) h.down(p, e);
      e.preventDefault();
    });
    api.on(c, 'pointermove', e => {
      const q = view.toLocal(e), a = act.get(e.pointerId);
      if (a) { a.x = q.x; a.y = q.y; }
      if (h.move) h.move(a || q, e);
    });
    const up = e => {
      const a = act.get(e.pointerId);
      if (!a) return;
      act.delete(e.pointerId);
      const q = view.toLocal(e); a.x = q.x; a.y = q.y;
      if (h.up) h.up(a, e);
    };
    api.on(c, 'pointerup', up);
    api.on(c, 'pointercancel', up);
    api.on(c, 'contextmenu', e => e.preventDefault());
    return act;
  }

  function hits() {
    let cur = [], nxt = [];
    return {
      begin() { cur = nxt; nxt = []; },
      add(x, y, w, h, fn) { nxt.push({ x, y, w, h, fn }); },
      hit(px, py) {
        for (let i = cur.length - 1; i >= 0; i--) {
          const b = cur[i];
          if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) { b.fn(); return true; }
        }
        return false;
      },
      over(px, py) {
        for (let i = cur.length - 1; i >= 0; i--) { const b = cur[i]; if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) return b; }
        return null;
      }
    };
  }

  function store(api, def) {
    const d = Object.assign({}, def);
    const s = api.load();
    if (s && typeof s === 'object' && !Array.isArray(s)) {
      Object.assign(d, s);
      for (const k of Object.keys(def)) {
        const a = def[k], b = s[k];
        if (typeof a === 'number') d[k] = typeof b === 'number' && isFinite(b) ? Math.max(0, b) : a;
        else if (Array.isArray(a)) { const l = Array.isArray(b) ? b.filter(v => Number.isInteger(v) && v >= 0) : []; d[k] = l.length ? l : a.slice(); }
        else if (a && typeof a === 'object') {
          const o = b && typeof b === 'object' && !Array.isArray(b) ? b : {};
          d[k] = Object.assign({}, a);
          for (const q of Object.keys(o)) if (typeof o[q] === 'number' && isFinite(o[q])) d[k][q] = o[q];
        }
      }
    }
    for (const k of Object.keys(def)) if (Array.isArray(d[k]) && d[k] === def[k]) d[k] = def[k].slice();
    return { d, idx(k, list, own) { if (!Number.isInteger(d[k]) || !list[d[k]] || (own && d[own].indexOf(d[k]) < 0)) d[k] = 0; if (own && d[own].indexOf(0) < 0) d[own].push(0); }, save() { api.save(d); } };
  }

  function pauseKey() {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
  }

  function uiKit(x, ui, hover, click) {
    const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
    const text = (t, px, py, size, col, al = 'left', w = 800) => {
      x.font = `${w} ${size}px ${FONT}`; x.textAlign = al; x.textBaseline = 'middle';
      x.fillStyle = 'rgba(0,0,0,.22)'; x.fillText(t, px + 2, py + 3);
      x.fillStyle = col; x.fillText(t, px, py);
    };
    const btn = (bx, by, bw, bh, label, fn, o = {}) => {
      const ov = hover.x >= bx && hover.x <= bx + bw && hover.y >= by && hover.y <= by + bh;
      x.fillStyle = o.dk || '#c9742a'; x.beginPath(); x.roundRect(bx, by + 5, bw, bh, bh / 2.4); x.fill();
      x.fillStyle = o.col || (ov ? '#ffb347' : '#ff9a2e'); x.beginPath(); x.roundRect(bx, by + (ov ? 2 : 0), bw, bh, bh / 2.4); x.fill();
      x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.roundRect(bx + 6, by + 5 + (ov ? 2 : 0), bw - 12, bh * .3, bh * .15); x.fill();
      text(label, bx + bw / 2, by + bh / 2 + (ov ? 2 : 0), o.fs || bh * .46, '#fff', 'center');
      ui.add(bx, by, bw, bh + 5, () => { click(); fn(); });
    };
    const coin = (px, py, r) => {
      x.fillStyle = '#e0a800'; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
      x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(px, py, r * .75, 0, TAU); x.fill();
      x.fillStyle = '#e0a800'; x.fillRect(px - r * .1, py - r * .4, r * .2, r * .8);
    };
    return { FONT, text, btn, coin };
  }

  const EC_CARS = [
    { n: 'Red Bug', col: '#ff5a4d', col2: '#c93a34', price: 0, power: 470, vmax: 600, R: 18, k: 62, kind: 'bug', depth: 12, desc: 'Reliable and gentle on the egg' },
    { n: 'Sunny Cab', col: '#ffd23f', col2: '#d9a300', price: 250, power: 520, vmax: 650, R: 19, k: 66, kind: 'cab', depth: 13, desc: 'A touch more punch' },
    { n: 'Mint Jeep', col: '#5fd6a3', col2: '#27a174', price: 600, power: 560, vmax: 640, R: 23, k: 72, kind: 'jeep', depth: 13, desc: 'Big wheels soak up bumps' },
    { n: 'Sky Pickup', col: '#58b8ff', col2: '#2b82d6', price: 1200, power: 600, vmax: 700, R: 22, k: 70, kind: 'pickup', depth: 15, desc: 'Deep nest keeps the egg safe' },
    { n: 'Candy Racer', col: '#ff7ac8', col2: '#d6449c', price: 2200, power: 720, vmax: 860, R: 18, k: 66, kind: 'racer', depth: 14, desc: 'Fast, but hold on tight' },
    { n: 'Monster', col: '#8d5cff', col2: '#5a30c9', price: 4000, power: 700, vmax: 760, R: 31, k: 84, kind: 'monster', depth: 15, desc: 'Crushes every hill' }
  ];
  const EC_BIOMES = [
    { sky1: '#aee0ff', sky2: '#fff3d6', far: '#c4ecd0', mid: '#98dba8', grass: '#7bd45a', grass2: '#58b244', dirt: '#c98f5a', dirt2: '#a86f3e', cloud: '#ffffff' },
    { sky1: '#ffcf9c', sky2: '#fff0d0', far: '#f8d8a4', mid: '#efbb74', grass: '#f4d176', grass2: '#dfae48', dirt: '#d9a05b', dirt2: '#b57a3a', cloud: '#fff8ea' },
    { sky1: '#bcdcff', sky2: '#f4fbff', far: '#e4f0ff', mid: '#c9ddf3', grass: '#ffffff', grass2: '#cfe0f2', dirt: '#9bb4d4', dirt2: '#7a96c0', cloud: '#ffffff' },
    { sky1: '#ffb0cc', sky2: '#ffe8f1', far: '#ffc0d6', mid: '#ff9fc1', grass: '#ff8fb8', grass2: '#e2679a', dirt: '#b86a8f', dirt2: '#94506f', cloud: '#fff0f6' }
  ];
  const ecBiome = m => {
    const seg = 450, i = Math.floor(m / seg), f = m / seg - i, t = clamp((f - .85) / .15, 0, 1), a = EC_BIOMES[i % 4], b = EC_BIOMES[(i + 1) % 4], o = {};
    for (const k in a) o[k] = t > 0 ? mix(a[k], b[k], t * t * (3 - 2 * t)) : a[k];
    o.i = i % 4;
    return o;
  };

  function ecTerrain(seed) {
    const rng = mulberry(seed), N = [{ x: -1400, y: 0 }, { x: -400, y: 0 }, { x: 500, y: 0 }, { x: 900, y: 0 }];
    let y = 0, x = 900, prev = 1;
    const T = {
      N, g: 0, s: 0, i: 1,
      gen(toX) {
        while (x < toX) {
          const p = clamp(x / 50000, 0, 1), r = rng();
          if (r < .1 + .22 * p && x > 1800) {
            const n = 2 + Math.floor(rng() * 3);
            for (let k = 0; k < n; k++) { x += 55 + rng() * 40; y += (k % 2 ? -1 : 1) * (9 + 20 * p * rng()); N.push({ x, y }); }
            x += 70; N.push({ x, y: y = y - (n % 2 ? 0 : 0) });
          } else {
            const L = 190 + rng() * 240 - 60 * p;
            let dy = L * (.1 + .34 * p) * (.35 + .65 * rng());
            const dir = rng() < .68 ? -prev : prev;
            dy *= dir;
            if (y > 240) dy = -Math.abs(dy);
            if (y < -240) dy = Math.abs(dy);
            if (x < 1500) dy *= .5;
            prev = Math.sign(dy) || 1;
            x += L; y += dy; N.push({ x, y });
          }
        }
      },
      at(px) {
        const n = N;
        if (px < n[0].x) px = n[0].x;
        let i = T.i;
        while (i > 0 && n[i].x > px) i--;
        while (i < n.length - 2 && n[i + 1].x < px) i++;
        T.i = i;
        const a = n[i], b = n[i + 1], L = b.x - a.x, t = (px - a.x) / L;
        T.g = a.y + (b.y - a.y) * (1 - Math.cos(Math.PI * t)) / 2;
        T.s = (b.y - a.y) * Math.PI / 2 * Math.sin(Math.PI * t) / L;
        return T.g;
      }
    };
    T.gen(5000);
    return T;
  }

  function ecRoof(depth) {
    const d = depth;
    return [[-58, -4], [-38, -7], [-31, -26], [-29, -26 - d], [-22, -26 - d * .45], [-11, -26 - d * .08], [0, -26], [11, -26 - d * .08], [22, -26 - d * .45], [29, -26 - d], [31, -26], [36, -7], [58, -4]];
  }

  function ecDrawCar(x, car, wheelPos, wr, comp, spin) {
    const c = car;
    x.save();
    const body = c.col, dk = c.col2;
    const kind = c.kind;
    const lift = kind === 'monster' ? 0 : 0;
    x.lineJoin = 'round';
    if (kind === 'pickup') {
      x.fillStyle = dk; x.beginPath(); x.roundRect(-60, -10, 56, 28, 5); x.fill();
      x.fillStyle = '#00000022'; x.fillRect(-56, -6, 48, 5);
    }
    x.fillStyle = body;
    x.beginPath(); x.roundRect(-58, -8 + lift, 116, 28, 9); x.fill();
    x.fillStyle = dk; x.beginPath(); x.roundRect(-58, 10 + lift, 116, 10, [0, 0, 9, 9]); x.fill();
    const top = kind === 'racer' ? -20 : -26;
    x.fillStyle = body;
    x.beginPath();
    if (kind === 'pickup') { x.moveTo(-6, -8); x.lineTo(-2, top); x.lineTo(24, top); x.lineTo(38, -8); }
    else if (kind === 'racer') { x.moveTo(-30, -8); x.lineTo(-18, top); x.lineTo(14, top); x.lineTo(34, -8); }
    else if (kind === 'jeep' || kind === 'monster') { x.moveTo(-40, -8); x.lineTo(-38, top); x.lineTo(24, top); x.lineTo(34, -8); }
    else { x.moveTo(-38, -8); x.lineTo(-30, top); x.lineTo(20, top); x.lineTo(36, -8); }
    x.closePath(); x.fill();
    x.fillStyle = '#d6f1ff';
    x.beginPath();
    if (kind === 'pickup') { x.moveTo(0, -10); x.lineTo(3, top + 4); x.lineTo(21, top + 4); x.lineTo(31, -10); }
    else if (kind === 'racer') { x.moveTo(-22, -10); x.lineTo(-14, top + 3); x.lineTo(10, top + 3); x.lineTo(26, -10); }
    else { x.moveTo(-31, -10); x.lineTo(-26, top + 4); x.lineTo(16, top + 4); x.lineTo(29, -10); }
    x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(-18, -10); x.lineTo(-12, top + 4); x.lineTo(-4, top + 4); x.lineTo(-10, -10); x.fill();
    if (kind === 'cab') { x.fillStyle = '#222'; x.fillRect(-8, top - 4, 20, 6); x.fillStyle = '#ffd23f'; x.fillRect(-6, top - 3, 16, 4); }
    if (kind === 'racer') { x.fillStyle = dk; x.fillRect(-58, -14, 6, 10); x.fillRect(-62, -16, 18, 4); }
    x.fillStyle = '#fff6b0'; x.beginPath(); x.roundRect(50, -3, 10, 8, 3); x.fill();
    x.fillStyle = '#ff4040'; x.beginPath(); x.roundRect(-60, -3, 6, 8, 2); x.fill();
    x.fillStyle = '#3a3a48'; x.fillRect(-60, 14 + lift, 120, 5);
    const roof = ecRoof(c.depth);
    x.beginPath();
    x.moveTo(roof[2][0] - 3, roof[2][1] + 4);
    for (let i = 2; i < roof.length - 2; i++) x.lineTo(roof[i][0], roof[i][1]);
    for (let i = roof.length - 3; i >= 2; i--) x.lineTo(roof[i][0], roof[i][1] + 5);
    x.closePath();
    x.fillStyle = dk; x.fill();
    x.strokeStyle = body; x.lineWidth = 2; x.beginPath();
    for (let i = 2; i < roof.length - 2; i++) i === 2 ? x.moveTo(roof[i][0], roof[i][1]) : x.lineTo(roof[i][0], roof[i][1]);
    x.stroke();
    for (let i = 0; i < 2; i++) {
      const wp = wheelPos[i];
      x.save(); x.translate(wp[0], wp[1]);
      if (kind === 'monster') { x.strokeStyle = dk; x.lineWidth = 7; x.beginPath(); x.moveTo(0, -wr); x.lineTo(0, -24); x.stroke(); }
      x.fillStyle = '#2b2b33'; x.beginPath(); x.arc(0, 0, wr, 0, TAU); x.fill();
      x.rotate(spin[i]);
      x.fillStyle = '#d7d7e4'; x.beginPath(); x.arc(0, 0, wr * .58, 0, TAU); x.fill();
      x.strokeStyle = '#8a8aa0'; x.lineWidth = 2;
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * wr * .56, Math.sin(a) * wr * .56); x.stroke(); }
      x.fillStyle = '#6b6b80'; x.beginPath(); x.arc(0, 0, wr * .16, 0, TAU); x.fill();
      x.restore();
    }
    x.restore();
  }

  function ecDrawEgg(x, px, py, ang, sc, cracked) {
    x.save(); x.translate(px, py); x.rotate(ang); x.scale(sc, sc);
    const g = x.createRadialGradient(-4, -6, 2, 0, 0, 18);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#fff3da'); g.addColorStop(1, '#f0d9aa');
    x.fillStyle = g; x.strokeStyle = '#d9bf8a'; x.lineWidth = 1.6;
    x.beginPath(); x.moveTo(0, -17);
    x.bezierCurveTo(10, -17, 14, -2, 13, 4); x.bezierCurveTo(12, 12, 6, 16, 0, 16);
    x.bezierCurveTo(-6, 16, -12, 12, -13, 4); x.bezierCurveTo(-14, -2, -10, -17, 0, -17);
    x.closePath(); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-5, -7, 2.6, 4.6, .4, 0, TAU); x.fill();
    x.fillStyle = '#3a2a1a'; x.beginPath(); x.arc(-4.5, 1, 1.6, 0, TAU); x.arc(4.5, 1, 1.6, 0, TAU); x.fill();
    x.strokeStyle = '#3a2a1a'; x.lineWidth = 1.3; x.beginPath(); x.arc(0, 5.5, 3, .2, Math.PI - .2); x.stroke();
    if (cracked) { x.strokeStyle = '#8a6a3a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-8, -12); x.lineTo(-2, -6); x.lineTo(-6, 0); x.lineTo(2, 6); x.stroke(); }
    x.restore();
  }

  function mountEggy(root, api) {
    const W = 960, H = 540, SC = 1.15;
    const view = api.canvas(W, H), cv = view.canvas, x = view.ctx;
    const au = makeAudio(api), ui = hits();
    const sv = store(api, { coins: 0, own: [0], car: 0, best: 0, plays: 0, dist: 0 });
    const d = sv.d;
    sv.idx('car', EC_CARS, 'own');
    const G = 1000, M = 1, I = 1650, DT = 1 / 240;
    let pacc = 0;
    let mode = 'menu', tm = 0, hover = { x: -1, y: -1 }, garage = 0;
    let terr, car, egg, wheels, cam, st, parts, coins, P, roof, keys = { gas: false, brake: false }, shake = 0;
    let eng = null, lastM = -1;

    const snd = {
      coin: () => { au.tone(1046, 1046, .06, 'square', .04); au.tone(1568, 1568, .16, 'square', .04, .06); },
      crack: () => { au.noise(.25, .3, 3500, 400, 'bandpass'); au.tone(300, 80, .2, 'triangle', .14); },
      tock: v => au.tone(220 + v, 120, .05, 'triangle', clamp(v / 900, .02, .08)),
      ui: () => au.tone(660, 880, .06, 'square', .05),
      land: v => au.noise(.12, clamp(v / 1500, .03, .12), 600, 150, 'lowpass')
    };

    function engine(on, spd, th) {
      if (api.muted) { if (eng && eng.g) eng.g.gain.value = 0; return; }
      const ctx = au.get && au.get();
      if (!ctx) return;
      if (!eng) {
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0;
        o.connect(f); o2.connect(f); f.connect(g); g.connect(au.out());
        o.start(); o2.start();
        eng = { o, o2, f, g };
      }
      const t = ctx.currentTime;
      eng.o.frequency.setTargetAtTime(48 + spd * .07 + th * 26, t, .05);
      eng.o2.frequency.setTargetAtTime(24 + spd * .035 + th * 13, t, .05);
      eng.f.frequency.setTargetAtTime(260 + th * 400 + spd * .2, t, .08);
      eng.g.gain.setTargetAtTime(on ? .045 + th * .03 : 0, t, .08);
    }

    function reset(newTerrain) {
      P = EC_CARS[d.car];
      terr = ecTerrain(Math.floor(Math.random() * 1e9));
      roof = ecRoof(P.depth);
      terr.at(0);
      const hh = P.R + 44 - 8;
      car = { x: 0, y: terr.g - hh - 6, a: 0, vx: 0, vy: 0, w: 0 };
      egg = { x: 0, y: car.y - 26 - 14, vx: 0, vy: 0, w: 0, a: 0, r: 13.5, me: .1, Ie: .5 * .1 * 13.5 * 13.5 };
      wheels = [{ rot: 0, comp: 8, on: false }, { rot: 0, comp: 8, on: false }];
      cam = { x: 0, y: car.y - 40 };
      st = { th: 0, br: 0, dist: 0, coins: 0, over: false, overT: 0, crack: false, air: 0, flip: 0, started: false, maxX: 0, rec: false, reason: '' };
      parts = [];
      coins = [];
      genCoins(0, 5000);
      coinX = 5000;
      lastM = -1;
    }
    let coinX = 0, crng = mulberry(77);
    function genCoins(a, b) {
      let px = Math.max(a, 700);
      while (px < b) {
        px += 260 + crng() * 500;
        const n = 3 + Math.floor(crng() * 4), arc = crng() < .5;
        for (let i = 0; i < n; i++) {
          const cx = px + i * 44;
          terr.gen(cx + 200);
          const gy = terr.at(cx);
          coins.push({ x: cx, y: gy - 62 - (arc ? Math.sin(i / (n - 1) * Math.PI) * 50 : 0), on: true });
        }
        px += n * 44;
      }
    }

    function stepPhysics(h) {
      const ca = Math.cos(car.a), sa = Math.sin(car.a);
      let Fx = 0, Fy = M * G, tq = 0, grounded = 0;
      const P_ = P, L = 24, trav = 16;
      st.th += ((keys.gas ? 1 : 0) - st.th) * Math.min(1, h * 7);
      st.br += ((keys.brake ? 1 : 0) - st.br) * Math.min(1, h * 12);
      for (let i = 0; i < 2; i++) {
        const lx = i ? 44 : -44, ly = 10;
        const hubx = car.x + lx * ca - ly * sa, huby = car.y + lx * sa + ly * ca;
        const wx = hubx - sa * L, wy = huby + ca * L;
        terr.at(wx);
        const inv = 1 / Math.sqrt(1 + terr.s * terr.s), dist = (terr.g - wy) * inv, pen = P_.R - dist;
        const wh = wheels[i];
        if (pen > 0) {
          grounded++;
          const nx = terr.s * inv, ny = -inv, tx = inv, ty = terr.s * inv;
          const rx = hubx - car.x, ry = huby - car.y;
          const vhx = car.vx - car.w * ry, vhy = car.vy + car.w * rx;
          const vn = vhx * nx + vhy * ny, vt = vhx * tx + vhy * ty;
          const comp = Math.min(pen, trav);
          let Fn = P_.k * comp - 6.5 * vn;
          if (pen > trav) Fn += 900 * (pen - trav);
          if (Fn < 0) Fn = 0;
          let Ft = -vt * .09;
          const per = P_.power * .5;
          if (st.th > .01) Ft += st.th * per * clamp(1 - vt / P_.vmax, 0, 1.2);
          if (st.br > .01) {
            if (vt > 25) Ft -= Math.min(st.br * 1.4 * per, vt * .5 / h * .5);
            else Ft -= st.br * per * .75 * clamp(1 + vt / 260, 0, 1);
          }
          const lim = 1.25 * Fn;
          Ft = clamp(Ft, -lim, lim);
          const fx = Fn * nx + Ft * tx, fy = Fn * ny + Ft * ty;
          Fx += fx; Fy += fy; tq += rx * fy - ry * fx;
          wh.comp += (comp - wh.comp) * Math.min(1, h * 40);
          wh.rot += (vt / P_.R) * h;
          wh.on = true;
        } else {
          wh.on = false;
          wh.comp += (0 - wh.comp) * Math.min(1, h * 10);
          wh.rot += (st.th * 12 - st.br * 0) * h;
        }
      }
      const pts = [[-56, 16], [56, 16], [-30, -28], [30, -28], [0, -30], [-58, -4], [58, -4]];
      for (let k = 0; k < pts.length; k++) {
        const lx = pts[k][0], ly = pts[k][1];
        const px = car.x + lx * ca - ly * sa, py = car.y + lx * sa + ly * ca;
        terr.at(px);
        const inv = 1 / Math.sqrt(1 + terr.s * terr.s), dist = (terr.g - py) * inv;
        if (dist < 2) {
          const pen = 2 - dist, nx = terr.s * inv, ny = -inv;
          const rx = px - car.x, ry = py - car.y;
          const vx = car.vx - car.w * ry, vy = car.vy + car.w * rx;
          const vn = vx * nx + vy * ny, vt = vx * inv + vy * terr.s * inv;
          let Fn = 2400 * pen - 30 * vn;
          if (Fn < 0) Fn = 0;
          const Ft = clamp(-vt * 8, -Fn * .9, Fn * .9);
          const fx = Fn * nx + Ft * inv, fy = Fn * ny + Ft * terr.s * inv;
          Fx += fx; Fy += fy; tq += rx * fy - ry * fx;
          if (k < 5 && Math.abs(vn) > 250) snd.land(Math.abs(vn));
        }
      }
      if (!grounded) {
        tq += ((st.br ? 1 : 0) * 0 + (keys.brake ? 1 : 0) - (keys.gas ? 1 : 0)) * 6200;
        car.w *= 1 - .6 * h;
        st.air += h;
      } else {
        if (st.air > .5) shake = Math.max(shake, .06);
        st.air = 0;
        car.w *= 1 - .25 * h;
      }
      car.vx += Fx / M * h; car.vy += Fy / M * h; car.w += tq / I * h;
      car.x += car.vx * h; car.y += car.vy * h; car.a += car.w * h;
      if (car.x < -300) { car.x = -300; car.vx = Math.max(0, car.vx); }
      if (car.a > Math.PI) car.a -= TAU; else if (car.a < -Math.PI) car.a += TAU;

      if (st.crack) return;
      egg.vy += G * h;
      egg.x += egg.vx * h; egg.y += egg.vy * h; egg.a += egg.w * h;
      egg.w *= 1 - .8 * h;
      const ca2 = Math.cos(car.a), sa2 = Math.sin(car.a);
      const wp = roof.map(q => [car.x + q[0] * ca2 - q[1] * sa2, car.y + q[0] * sa2 + q[1] * ca2]);
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < wp.length - 1; i++) {
          const A = wp[i], B = wp[i + 1], abx = B[0] - A[0], aby = B[1] - A[1];
          const t = clamp(((egg.x - A[0]) * abx + (egg.y - A[1]) * aby) / (abx * abx + aby * aby), 0, 1);
          const px = A[0] + abx * t, py = A[1] + aby * t, dx = egg.x - px, dy = egg.y - py, dd = Math.hypot(dx, dy);
          if (dd >= egg.r || dd < 1e-6) continue;
          const nx = dx / dd, ny = dy / dd, pen = egg.r - dd;
          const rpx = px - car.x, rpy = py - car.y, rex = -nx * egg.r, rey = -ny * egg.r;
          const vex = egg.vx - egg.w * rey, vey = egg.vy + egg.w * rex, vcx = car.vx - car.w * rpy, vcy = car.vy + car.w * rpx;
          const rvx = vex - vcx, rvy = vey - vcy, vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const cn = rpx * ny - rpy * nx, kn = 1 / egg.me + 1 / M + cn * cn / I;
            const jn = -(1 + (vn < -120 ? .25 : 0)) * vn / kn;
            let jx = jn * nx, jy = jn * ny;
            egg.vx += jx / egg.me; egg.vy += jy / egg.me;
            car.vx -= jx / M; car.vy -= jy / M; car.w -= (rpx * jy - rpy * jx) / I;
            if (it === 0 && vn < -140) snd.tock(-vn * .3);
            const tx = -ny, ty = nx;
            const vex2 = egg.vx - egg.w * rey, vey2 = egg.vy + egg.w * rex, vcx2 = car.vx - car.w * rpy, vcy2 = car.vy + car.w * rpx;
            const vt = (vex2 - vcx2) * tx + (vey2 - vcy2) * ty;
            const ct = rpx * ty - rpy * tx, cet = rex * ty - rey * tx, kt = 1 / egg.me + 1 / M + ct * ct / I + cet * cet / egg.Ie;
            const jt = clamp(-vt / kt, -.55 * jn, .55 * jn);
            jx = jt * tx; jy = jt * ty;
            egg.vx += jx / egg.me; egg.vy += jy / egg.me; egg.w += (rex * jy - rey * jx) / egg.Ie;
            car.vx -= jx / M; car.vy -= jy / M; car.w -= (rpx * jy - rpy * jx) / I;
          }
          egg.x += nx * pen * .6; egg.y += ny * pen * .6;
        }
      }
      terr.at(egg.x);
      const inv = 1 / Math.sqrt(1 + terr.s * terr.s);
      if ((terr.g - egg.y) * inv < egg.r * .9) crackEgg('EGG CRACKED');
      if (Math.hypot(egg.x - car.x, egg.y - car.y) > 260) crackEgg('EGG LOST');
    }

    function crackEgg(reason) {
      if (st.crack) return;
      st.crack = true; st.reason = reason; st.overT = 0; snd.crack(); shake = .35;
      for (let i = 0; i < 18; i++) parts.push({ x: egg.x, y: egg.y, vx: rnd(-180, 180) + car.vx * .3, vy: rnd(-300, -60), l: rnd(.8, 1.6), m: 1.6, c: pick(['#fff3da', '#ffffff', '#f0d9aa', '#ffc21a']), s: rnd(3, 7), g: 900 });
      terr.at(egg.x);
      egg.vx = egg.vy = 0;
      d.coins += st.coins;
      const m = Math.floor(st.dist);
      if (m > d.best) { d.best = m; st.rec = true; }
      api.submit(m);
      d.dist += m;
      sv.save();
    }

    function update(dt) {
      tm += dt;
      if (shake > 0) shake = Math.max(0, shake - dt);
      const run = mode === 'play' || mode === 'over' || mode === 'menu';
      if (run) {
        pacc = Math.min(pacc + dt, .06);
        while (pacc >= DT) { pacc -= DT; stepPhysics(DT); }
      }
      if (mode === 'play' || mode === 'over') {
        st.dist = Math.max(st.dist, car.x / 50);
        const m = Math.floor(st.dist);
        if (m !== lastM) { lastM = m; api.score(m); }
        if (!st.crack && Math.abs(car.a) > 2.2) { st.flip += dt; if (st.flip > 1.4) crackEgg('FLIPPED'); } else st.flip = 0;
        if (st.crack) st.overT += dt;
        if (st.crack && st.overT > 1.1 && mode === 'play') { mode = 'over'; }
        for (const c of coins) if (c.on && Math.abs(c.x - car.x) < 60 && Math.hypot(c.x - car.x, c.y - car.y) < 46) {
          c.on = false; st.coins++; snd.coin();
          for (let i = 0; i < 6; i++) parts.push({ x: c.x, y: c.y, vx: rnd(-90, 90), vy: rnd(-120, 20), l: .4, m: .4, c: '#ffd23f', s: 3, g: 300 });
        }
        if (car.x + 3000 > coinX) { terr.gen(car.x + 6000); genCoins(coinX, car.x + 5000); coinX = car.x + 5000; coins = coins.filter(c => c.x > car.x - 1500); }
        if (terr.N.length > 200) { const k = terr.N.findIndex(n => n.x > car.x - 3000); if (k > 4) { terr.N.splice(0, k - 2); terr.i = 1; } }
        if (!st.crack && mode === 'play') {
          for (let i = 0; i < 2; i++) if (wheels[i].on && st.th > .3 && Math.random() < .5 && car.vx > 20) {
            const lx = i ? 44 : -44, ca = Math.cos(car.a), sa = Math.sin(car.a);
            parts.push({ x: car.x + lx * ca - 36 * sa - 12, y: car.y + lx * sa + 36 * ca + P.R - 6, vx: -car.vx * .15 + rnd(-30, 10), vy: rnd(-70, -10), l: .5, m: .5, c: ecBiome(st.dist).dirt, s: rnd(3, 6), g: 120 });
          }
        }
        engine(!st.crack && mode === 'play', Math.abs(car.vx), st.th);
      } else engine(false, 0, 0);
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 600) * dt; p.l -= dt; });
      parts = parts.filter(p => p.l > 0);
      const tx = mode === 'menu' ? car.x + 250 : car.x + clamp(car.vx * .35, -50, 300) + 90, ty = car.y - 30;
      cam.x += (tx - cam.x) * Math.min(1, dt * 5);
      cam.y += (ty - cam.y) * Math.min(1, dt * 3.5);
    }

    function drawWorld() {
      const m = mode === 'menu' ? 0 : st.dist, B = ecBiome(m);
      const gs = x.createLinearGradient(0, 0, 0, H);
      gs.addColorStop(0, B.sky1); gs.addColorStop(1, B.sky2);
      x.fillStyle = gs; x.fillRect(0, 0, W, H);
      const cxw = cam.x, cyw = cam.y;
      x.fillStyle = B.cloud;
      for (let i = 0; i < 7; i++) {
        const px = ((i * 313 - cxw * .05 - tm * 8) % (W + 300) + W + 300) % (W + 300) - 150, py = 50 + (i * 71) % 150;
        x.globalAlpha = .85;
        x.beginPath(); x.arc(px, py, 26, 0, TAU); x.arc(px + 28, py + 6, 20, 0, TAU); x.arc(px - 28, py + 8, 18, 0, TAU); x.arc(px + 4, py + 10, 24, 0, TAU); x.fill();
      }
      x.globalAlpha = 1;
      const hill = (col, par, amp, base, fr, ph) => {
        x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
        for (let sx = 0; sx <= W; sx += 16) {
          const wx = sx + cxw * par;
          x.lineTo(sx, base - cyw * par * .3 + Math.sin(wx * fr + ph) * amp + Math.sin(wx * fr * 2.3 + ph * 2) * amp * .4);
        }
        x.lineTo(W, H); x.closePath(); x.fill();
      };
      hill(B.far, .12, 40, 330, .004, 1);
      hill(B.mid, .28, 32, 380, .006, 3);
      x.save();
      let ox = 0, oy = 0;
      if (shake > 0) { ox = rnd(-1, 1) * shake * 16; oy = rnd(-1, 1) * shake * 16; }
      x.translate(W / 2 + ox, H * .62 + oy); x.scale(SC, SC); x.translate(-cxw, -cyw);
      const x0 = cxw - W / 2 / SC - 40, x1 = cxw + W / 2 / SC + 40;
      terr.gen(x1 + 800);
      x.beginPath();
      const step = 12, bot = cyw + H;
      x.moveTo(x0, bot);
      for (let px = Math.floor(x0 / step) * step; px <= x1; px += step) x.lineTo(px, terr.at(px));
      x.lineTo(x1, bot); x.closePath();
      const dg = x.createLinearGradient(0, cyw - 100, 0, cyw + H);
      dg.addColorStop(0, B.dirt); dg.addColorStop(1, B.dirt2);
      x.fillStyle = dg; x.fill();
      x.strokeStyle = B.dirt2; x.globalAlpha = .35; x.lineWidth = 1;
      for (let px = Math.floor(x0 / 90) * 90; px <= x1; px += 90) {
        const gy = terr.at(px), hsh = Math.sin(px * 12.9898) * 43758.5453 % 1;
        x.fillStyle = B.dirt2; x.beginPath(); x.arc(px + 20, gy + 40 + Math.abs(hsh) * 80, 6 + Math.abs(hsh) * 8, 0, TAU); x.fill();
      }
      x.globalAlpha = 1;
      x.lineJoin = 'round'; x.lineCap = 'round';
      x.beginPath();
      for (let px = Math.floor(x0 / step) * step; px <= x1; px += step) { const gy = terr.at(px); px <= x0 + step ? x.moveTo(px, gy) : x.lineTo(px, gy); }
      x.strokeStyle = B.grass2; x.lineWidth = 22; x.stroke();
      x.strokeStyle = B.grass; x.lineWidth = 14; x.save(); x.translate(0, -3); x.stroke(); x.restore();
      for (let px = Math.floor(x0 / 120) * 120; px <= x1; px += 120) {
        const hv = Math.abs(Math.sin(px * 78.233) * 43758.5453 % 1), gy = terr.at(px), s = terr.s;
        if (px < 1000 && px > -200 && hv < .5) continue;
        x.save(); x.translate(px + hv * 60, gy - 4); x.rotate(Math.atan(s));
        if (B.i === 0) {
          x.fillStyle = '#8a5a34'; x.fillRect(-3, -26, 6, 28);
          x.fillStyle = hv > .6 ? '#4caf50' : '#66c25a'; x.beginPath(); x.arc(0, -34, 16 + hv * 6, 0, TAU); x.arc(-10, -26, 11, 0, TAU); x.arc(10, -26, 11, 0, TAU); x.fill();
        } else if (B.i === 1) {
          x.fillStyle = '#5da05a'; x.fillRect(-4, -34, 8, 36); x.fillRect(-14, -24, 6, 4); x.fillRect(-14, -30, 4, 10); x.fillRect(8, -28, 6, 4); x.fillRect(10, -34, 4, 10);
        } else if (B.i === 2) {
          x.fillStyle = '#7a5a3a'; x.fillRect(-2, -8, 4, 10);
          x.fillStyle = '#3f8f6a'; x.beginPath(); x.moveTo(-14, -6); x.lineTo(0, -34); x.lineTo(14, -6); x.fill(); x.beginPath(); x.moveTo(-11, -22); x.lineTo(0, -46); x.lineTo(11, -22); x.fill();
          x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-6, -33); x.lineTo(0, -46); x.lineTo(6, -33); x.fill();
        } else {
          x.fillStyle = '#fff'; x.fillRect(-2, -30, 4, 32);
          x.fillStyle = ['#ff5a9d', '#ffd23f', '#5ad1ff'][Math.floor(hv * 3)]; x.beginPath(); x.arc(0, -36, 12, 0, TAU); x.fill();
          x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(0, -36, 6, 0, TAU); x.stroke();
        }
        x.restore();
      }
      for (const c of coins) {
        if (!c.on || c.x < x0 || c.x > x1) continue;
        const sc = Math.abs(Math.cos(tm * 4 + c.x * .02));
        x.fillStyle = '#e0a800'; x.beginPath(); x.ellipse(c.x, c.y, 12 * sc + 1, 13, 0, 0, TAU); x.fill();
        x.fillStyle = '#ffd23f'; x.beginPath(); x.ellipse(c.x, c.y, 9 * sc + .5, 10, 0, 0, TAU); x.fill();
      }
      for (const p of parts) {
        x.globalAlpha = clamp(p.l / p.m, 0, 1); x.fillStyle = p.c; x.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      x.globalAlpha = 1;
      const ca = Math.cos(car.a), sa = Math.sin(car.a);
      const wp = [0, 1].map(i => { const lx = i ? 44 : -44, ly = 10 + 24 - wheels[i].comp; return [lx - sa * 0, ly]; });
      x.save(); x.translate(car.x, car.y); x.rotate(car.a);
      ecDrawCar(x, P, [[-44, 10 + 24 - wheels[0].comp], [44, 10 + 24 - wheels[1].comp]], P.R, 0, [wheels[0].rot, wheels[1].rot]);
      x.restore();
      if (!st.crack) ecDrawEgg(x, egg.x, egg.y, egg.a, 1, false);
      else {
        const gy = terr.at(egg.x);
        x.fillStyle = '#ffc21a'; x.beginPath(); x.ellipse(egg.x, gy - 3, 22, 6, Math.atan(terr.s), 0, TAU); x.fill();
        x.fillStyle = '#ffffffcc'; x.beginPath(); x.ellipse(egg.x + 8, gy - 4, 26, 5, Math.atan(terr.s), 0, TAU); x.fill();
        x.fillStyle = '#fff3da'; x.beginPath(); x.moveTo(egg.x - 18, gy - 4); x.lineTo(egg.x - 10, gy - 18); x.lineTo(egg.x - 4, gy - 6); x.fill();
      }
      x.restore();
    }

    function bar(bx, by, bw, v, col) {
      x.fillStyle = 'rgba(0,0,0,.12)'; x.beginPath(); x.roundRect(bx, by, bw, 10, 5); x.fill();
      x.fillStyle = col; x.beginPath(); x.roundRect(bx, by, Math.max(10, bw * v), 10, 5); x.fill();
    }
    const { FONT, text: shadowText, btn, coin: coinIcon } = uiKit(x, ui, hover, () => snd.ui());

    function drawHud() {
      shadowText(Math.floor(st.dist) + ' m', 24, 38, 44, '#fff');
      shadowText('BEST ' + Math.max(d.best, Math.floor(st.dist)) + ' m', 26, 76, 18, 'rgba(255,255,255,.9)', 'left', 700);
      coinIcon(W - 150, 36, 14); shadowText(String(d.coins + st.coins), W - 128, 37, 30, '#fff');
      x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.roundRect(W - 62, 14, 40, 40, 12); x.fill();
      x.fillStyle = '#fff'; x.fillRect(W - 51, 26, 6, 16); x.fillRect(W - 39, 26, 6, 16);
      ui.add(W - 62, 14, 40, 40, pauseKey);
      const pg = (bx, label, on, col) => {
        x.fillStyle = on ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.25)'; x.beginPath(); x.roundRect(bx, H - 96, 120, 76, 20); x.fill();
        x.fillStyle = col; x.beginPath();
        if (label === 'BRAKE') { x.moveTo(bx + 76, H - 78); x.lineTo(bx + 44, H - 58); x.lineTo(bx + 76, H - 38); }
        else { x.moveTo(bx + 44, H - 78); x.lineTo(bx + 76, H - 58); x.lineTo(bx + 44, H - 38); }
        x.closePath(); x.fill();
      };
      pg(20, 'BRAKE', keys.brake, '#c0392b'); pg(W - 140, 'GAS', keys.gas, '#2e9e4f');
      if (!st.started) {
        shadowText('Hold GAS to drive. Keep the egg on the roof!', W / 2, 150, 26, '#fff', 'center', 800);
        shadowText('Right / D / Up = gas      Left / A / Down = brake', W / 2, 186, 17, 'rgba(255,255,255,.9)', 'center', 700);
      }
    }

    function drawOver() {
      const e = ease(clamp((st.overT - 1.1) * 3 + .01, 0, 1));
      x.fillStyle = `rgba(30,20,10,${.45 * e})`; x.fillRect(0, 0, W, H);
      x.save(); x.globalAlpha = e; x.translate(0, (1 - e) * 30);
      x.fillStyle = '#fff8e6'; x.beginPath(); x.roundRect(W / 2 - 220, 100, 440, 330, 26); x.fill();
      x.strokeStyle = '#f0d9aa'; x.lineWidth = 4; x.stroke();
      shadowText(st.reason, W / 2, 148, 34, '#e0661f', 'center');
      x.fillStyle = '#7a5a3a'; x.font = `700 16px ${FONT}`; x.textAlign = 'center'; x.fillText('DISTANCE', W / 2, 196);
      x.font = `900 62px ${FONT}`; x.fillStyle = '#3a2a1a'; x.fillText(Math.floor(st.dist) + ' m', W / 2, 242);
      x.font = `700 18px ${FONT}`; x.fillStyle = st.rec ? '#e0661f' : '#7a5a3a'; x.fillText(st.rec ? 'NEW BEST!' : 'BEST ' + d.best + ' m', W / 2, 286);
      coinIcon(W / 2 - 38, 322, 13); x.textAlign = 'left'; x.fillStyle = '#3a2a1a'; x.font = `800 26px ${FONT}`; x.fillText('+' + st.coins, W / 2 - 18, 323);
      btn(W / 2 - 200, 352, 190, 56, 'RETRY', () => { reset(); mode = 'play'; });
      btn(W / 2 + 10, 352, 190, 56, 'GARAGE', () => { garage = d.car; mode = 'garage'; reset(); }, { col: '#5aa9ff', dk: '#2f7ad0' });
      x.restore();
    }

    function drawMenu() {
      shadowText('EGGY CAR', W / 2, 96, 78, '#fff', 'center', 900);
      shadowText('Drive far. Don’t crack the egg.', W / 2, 150, 22, 'rgba(255,255,255,.95)', 'center', 700);
      btn(W / 2 - 110, 360, 220, 70, 'PLAY', () => { reset(); mode = 'play'; }, { fs: 34 });
      btn(W / 2 - 110, 450, 220, 52, 'GARAGE', () => { garage = d.car; mode = 'garage'; }, { col: '#5aa9ff', dk: '#2f7ad0' });
      coinIcon(W - 150, 36, 14); shadowText(String(d.coins), W - 128, 37, 30, '#fff');
      shadowText('BEST ' + d.best + ' m', 24, 38, 26, '#fff');
    }

    function drawGarage() {
      const B = EC_BIOMES[0];
      const gs = x.createLinearGradient(0, 0, 0, H); gs.addColorStop(0, B.sky1); gs.addColorStop(1, B.sky2);
      x.fillStyle = gs; x.fillRect(0, 0, W, H);
      x.fillStyle = B.grass; x.fillRect(0, 400, W, H - 400); x.fillStyle = B.grass2; x.fillRect(0, 400, W, 14);
      const c = EC_CARS[garage], own = d.own.includes(garage);
      shadowText('GARAGE', W / 2, 52, 44, '#fff', 'center', 900);
      coinIcon(W - 150, 36, 14); shadowText(String(d.coins), W - 128, 37, 30, '#fff');
      x.save(); x.translate(W / 2, 290); x.scale(2.1, 2.1);
      const bob = Math.sin(tm * 2) * 1.2;
      x.translate(0, bob);
      x.save(); x.translate(0, 0);
      ecDrawCar(x, c, [[-44, 26], [44, 26]], c.R, 0, [tm * 2, tm * 2]);
      x.restore();
      ecDrawEgg(x, 0, -26 - 14 - 1, Math.sin(tm * 1.3) * .08, 1, false);
      x.restore();
      shadowText(c.n.toUpperCase(), W / 2, 436, 34, '#fff', 'center', 900);
      x.font = `600 16px ${FONT}`; x.fillStyle = 'rgba(0,0,0,.55)'; x.textAlign = 'center'; x.fillText(c.desc, W / 2, 468);
      const stats = [['POWER', c.power / 760, '#ff6b4a'], ['SPEED', c.vmax / 900, '#4aa8ff'], ['GRIP', (c.R + c.k / 4) / 50, '#6bd36b'], ['EGG NEST', c.depth / 16, '#ffc21a']];
      stats.forEach((s, i) => {
        const bx = 40, by = 150 + i * 36;
        x.font = `800 14px ${FONT}`; x.fillStyle = 'rgba(0,0,0,.55)'; x.textAlign = 'left'; x.fillText(s[0], bx, by + 5);
        bar(bx + 84, by, 140, clamp(s[1], .1, 1), s[2]);
      });
      const bw = 200, bx = W / 2 - bw / 2;
      if (own) {
        const eq = d.car === garage;
        btn(bx, 484, bw, 40, eq ? 'SELECTED' : 'SELECT', () => { d.car = garage; sv.save(); reset(); }, { col: eq ? '#3ddc84' : '#ff9a2e', dk: eq ? '#1e9c5a' : '#c9742a', fs: 20 });
      } else {
        const can = d.coins >= c.price;
        btn(bx, 484, bw, 40, c.price + ' COINS', () => { if (can) { d.coins -= c.price; d.own.push(garage); d.car = garage; sv.save(); snd.coin(); reset(); } }, { col: can ? '#ff9a2e' : '#a9a9a9', dk: can ? '#c9742a' : '#7a7a7a', fs: 20 });
      }
      btn(30, 440, 70, 70, '<', () => { garage = (garage + EC_CARS.length - 1) % EC_CARS.length; }, { col: '#5aa9ff', dk: '#2f7ad0', fs: 40 });
      btn(W - 100, 440, 70, 70, '>', () => { garage = (garage + 1) % EC_CARS.length; }, { col: '#5aa9ff', dk: '#2f7ad0', fs: 40 });
      btn(20, 16, 120, 44, 'BACK', () => { mode = 'menu'; reset(); }, { col: '#8a7a6a', dk: '#5e5246', fs: 20 });
      if (!own) { x.fillStyle = 'rgba(0,0,0,.12)'; }
    }

    function draw() {
      ui.begin();
      if (mode === 'garage') { drawGarage(); return; }
      drawWorld();
      if (mode === 'menu') drawMenu();
      else { drawHud(); if (mode === 'over') drawOver(); }
    }

    const K = { ArrowRight: 'gas', KeyD: 'gas', ArrowUp: 'gas', ArrowLeft: 'brake', KeyA: 'brake', ArrowDown: 'brake' };
    const held = { gas: new Set(), brake: new Set() };
    api.on(window, 'keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = K[e.code];
      if (k) { held[k].add(e.code); keys[k] = true; if (mode === 'play') st.started = true; e.preventDefault(); return; }
      if (e.code === 'Space' || e.code === 'Enter') {
        if (e.repeat) return;
        if (mode === 'menu') { reset(); mode = 'play'; e.preventDefault(); }
        else if (mode === 'over') { reset(); mode = 'play'; e.preventDefault(); }
      } else if (e.code === 'KeyR' && mode === 'play') reset();
    });
    api.on(window, 'keyup', e => {
      const k = K[e.code];
      if (k) { held[k].delete(e.code); keys[k] = held[k].size > 0 || touchKeys[k]; }
    });
    api.on(window, 'blur', () => { held.gas.clear(); held.brake.clear(); keys.gas = keys.brake = false; });
    const touchKeys = { gas: false, brake: false };
    const act = pointers(api, view, {
      down(p) {
        hover.x = p.x; hover.y = p.y;
        if (mode === 'play') {
          if (p.x > W - 70 && p.y < 60) { ui.hit(p.x, p.y); p.ui = true; return; }
          st.started = true; sync();
        } else ui.hit(p.x, p.y);
      },
      move(p) { hover.x = p.x; hover.y = p.y; if (mode === 'play') sync(); },
      up() { sync(); }
    });
    function sync() {
      let g = false, b = false;
      act.forEach(p => { if (p.ui) return; if (p.x > W / 2) g = true; else b = true; });
      touchKeys.gas = g; touchKeys.brake = b;
      keys.gas = held.gas.size > 0 || g; keys.brake = held.brake.size > 0 || b;
    }
    api.on(cv, 'pointerleave', () => { hover.x = -1; hover.y = -1; });
    reset();
    api.loop(dt => { update(dt); draw(); });
    api.score(0);
    if (api.label) api.label('DISTANCE');
    return { destroy() { if (eng) { try { eng.o.stop(); eng.o2.stop(); eng.g.disconnect(); } catch (e) {} eng = null; } } };
  }

  Ameplay.register({
    id: 'eggy-car',
    title: 'Eggy Car',
    category: 'Racing',
    tint: '#ff9a2e',
    blurb: 'Drive over rolling hills with a fragile egg on the roof. Ease off the gas on the climbs, collect coins and unlock new cars.',
    help: '<kbd>→</kbd> / <kbd>D</kbd> gas · <kbd>←</kbd> / <kbd>A</kbd> brake and tilt · touch: right half gas, left half brake',
    better: 'high',
    width: 900,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 46h48v-9l-8-3-6-9H25l-6 9-11 3z"/><circle cx="20" cy="48" r="6" fill="currentColor"/><circle cx="46" cy="48" r="6" fill="currentColor"/><ellipse cx="34" cy="14" rx="6" ry="7"/></svg>',
    css: `.gm-eggy-car .g-canvas{background:#aee0ff;border-radius:12px}`,
    mount: mountEggy
  });
})();
