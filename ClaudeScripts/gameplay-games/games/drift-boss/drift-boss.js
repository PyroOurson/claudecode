(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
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

  const DB_SKINS = [
    { n: 'Cream Soda', col: '#ffd9a8', cab: '#fff3e0', acc: '#ff8fb1', price: 0, kind: 'sedan', hl: .6, hw: .34, bh: .22, ch: .22, chl: .28, cof: -.06 },
    { n: 'Taxi', col: '#ffd54a', cab: '#fff0a8', acc: '#3a3a3a', price: 100, kind: 'taxi', hl: .6, hw: .34, bh: .22, ch: .22, chl: .28, cof: -.06 },
    { n: 'Mint Hatch', col: '#8fe3c2', cab: '#e0fff3', acc: '#4cc9a0', price: 220, kind: 'hatch', hl: .5, hw: .34, bh: .24, ch: .26, chl: .3, cof: -.1 },
    { n: 'Police', col: '#ffffff', cab: '#9ec1ff', acc: '#ff5d6c', price: 380, kind: 'police', hl: .62, hw: .35, bh: .22, ch: .22, chl: .28, cof: -.06 },
    { n: 'Candy Coupe', col: '#ff9ec8', cab: '#ffe3f0', acc: '#ff5fa2', price: 560, kind: 'coupe', hl: .62, hw: .36, bh: .2, ch: .2, chl: .24, cof: -.12 },
    { n: 'Sky Truck', col: '#9bd0ff', cab: '#e6f4ff', acc: '#5aa7f0', price: 800, kind: 'truck', hl: .74, hw: .38, bh: .22, ch: .26, chl: .2, cof: .34 },
    { n: 'Grape Racer', col: '#b79bff', cab: '#efe6ff', acc: '#7f5be8', price: 1200, kind: 'racer', hl: .68, hw: .36, bh: .16, ch: .16, chl: .18, cof: -.04 },
    { n: 'Golden Bus', col: '#ffc83d', cab: '#fff1bd', acc: '#e89a00', price: 2000, kind: 'bus', hl: .86, hw: .4, bh: .34, ch: .12, chl: .78, cof: 0 }
  ];
  const DB_THEMES = [
    { bg1: '#ff9ec4', bg2: '#ffe0c2', top: '#ffffff', top2: '#ffe9f2', l: '#d9719a', r: '#b24e78', acc: '#ffcf4a' },
    { bg1: '#7fc4ff', bg2: '#d8f2ff', top: '#ffffff', top2: '#e2f2ff', l: '#4f9be0', r: '#3678bd', acc: '#ff8fb1' },
    { bg1: '#7fe0b0', bg2: '#eaffd8', top: '#ffffff', top2: '#e6faea', l: '#42b57c', r: '#2f9362', acc: '#ffb347' },
    { bg1: '#b99cff', bg2: '#ffe0f6', top: '#ffffff', top2: '#efe6ff', l: '#8660e0', r: '#6b45c2', acc: '#5fe0b4' },
    { bg1: '#ffc84a', bg2: '#fff2c4', top: '#ffffff', top2: '#fff0cf', l: '#e09a1c', r: '#bd7a0a', acc: '#6bb8ff' },
    { bg1: '#ff8f7a', bg2: '#ffe3d8', top: '#ffffff', top2: '#ffe6df', l: '#d9604c', r: '#b24533', acc: '#7be0c0' }
  ];
  const DB_R = 1.15, DB_W = 3, DB_T = .7;
  const DB_KEY = (i, j) => i * 100003 + j;

  function mountDrift(root, api) {
    const W = 480, H = 640, S = 40, kx = S * .866, ky = S * .5, kz = S * .85, AY = H * .72;
    const view = api.canvas(W, H), cv = view.canvas, x = view.ctx;
    const au = makeAudio(api), ui = hits();
    const sv = store(api, { coins: 0, own: [0], skin: 0, best: 0, plays: 0, boost: { shield: 0, x2: 0, revive: 0 } });
    const d = sv.d;
    sv.idx('skin', DB_SKINS, 'own');
    if (!d.boost) d.boost = { shield: 0, x2: 0, revive: 0 };
    const hover = { x: -1, y: -1 };
    const snd = {
      coin: () => { au.tone(1175, 1175, .05, 'triangle', .07); au.tone(1760, 1760, .14, 'triangle', .07, .05); },
      ui: () => au.tone(620, 840, .06, 'square', .04),
      fall: () => { au.tone(700, 90, .6, 'sine', .12); },
      power: () => { au.tone(520, 520, .08, 'square', .05); au.tone(780, 780, .08, 'square', .05, .08); au.tone(1040, 1040, .16, 'square', .05, .16); },
      pop: () => au.noise(.2, .12, 3000, 500, 'bandpass'),
      jump: () => au.tone(300, 620, .2, 'triangle', .08),
      land: () => au.noise(.1, .08, 500, 150, 'lowpass'),
      corner: () => au.tone(880, 1320, .08, 'sine', .04)
    };
    const { FONT, text: shadowText, btn, coin: coinIcon } = uiKit(x, ui, hover, () => snd.ui());

    const DB_H = 1 / 240;
    let dacc = 0;
    let mode = 'menu', tm = 0, garage = d.skin, theme = 0, thT = 1, thFrom = DB_THEMES[0], cur = DB_THEMES[0], shake = 0, eng = null;
    let cells, runs, corners, car, cam, coinsA, picks, parts, marks, gen, st, hist, histT, hold = false, keyHold = new Set(), ptrHold = new Set(), ignore = false, lastTurn = 0, scrT = 0, reviveT = 0;

    function addRect(i0, j0, w, h, val, run) {
      for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + h; j++) { cells.set(DB_KEY(i, j), val || 1); run.keys.push(DB_KEY(i, j)); }
    }

    function initRoad() {
      cells = new Map(); runs = []; corners = []; coinsA = []; picks = []; marks = []; parts = [];
      const r0 = { keys: [], n: 0 };
      addRect(-5, 0, 17, DB_W, 1, r0); addRect(12, 0, 3, 3, 1, r0);
      runs.push(r0);
      gen = { ci: 12, cj: 0, next: 1, n: 0 };
      ensure(20);
    }

    function addRun() {
      const sc = Math.max(st ? st.score : 0, gen.n * .5);
      const run = { keys: [] };
      const Lmin = sc < 12 ? 4 : sc < 40 ? 3 : 2, Lmax = Math.min(11, 7 + sc * .04);
      let L = Math.round(rnd(Lmin, Lmax));
      const canGap = gen.n >= 6 && Math.random() < Math.min(.42, .12 + gen.n * .006);
      if (canGap) L = Math.max(L, 9 + Math.round(rnd(0, 2)));
      const { ci, cj } = gen;
      run.n = gen.n + 1;
      if (gen.next === 1) {
        corners.push({ u: ci + 1.5, v: cj + 1.5, t: 'AB' });
        addRect(ci, cj + 3, 3, L, 1, run);
        gen.cj = cj + 3 + L;
        gen.next = 0;
        decorate(run, ci + 1.5, cj + 3, L, 1, canGap);
        addRect(ci, gen.cj, 3, 3, 1, run);
      } else {
        corners.push({ u: ci + 1.5, v: cj + 1.5, t: 'BA' });
        addRect(ci + 3, cj, L, 3, 1, run);
        gen.ci = ci + 3 + L;
        gen.next = 1;
        decorate(run, ci + 3, cj + 1.5, L, 0, canGap);
        addRect(gen.ci, cj, 3, 3, 1, run);
      }
      gen.n++;
      runs.push(run);
    }

    function decorate(run, a, b, L, dirV, canGap) {
      const P = (s, side) => dirV ? [a + (side || 0), b + s] : [a + s, b + (side || 0)];
      if (canGap) {
        const g = 2, p = 4 + Math.floor(Math.random() * Math.max(1, L - g - 7));
        for (const s of [p - 1]) for (let w = 0; w < DB_W; w++) {
          const i = dirV ? Math.floor(a) - 1 + w : Math.floor(b - 1.5) + w, ci = dirV ? i : Math.floor(a + s), cj = dirV ? Math.floor(b + s) : i;
          cells.set(DB_KEY(ci, cj), 2);
        }
        for (let t = 0; t < g; t++) for (let w = 0; w < DB_W; w++) {
          const ci = dirV ? Math.floor(a) - 1 + w : Math.floor(a + p + t), cj = dirV ? Math.floor(b + p + t) : Math.floor(b - 1.5) + w;
          cells.delete(DB_KEY(ci, cj));
        }
        const s0 = 1;
        for (let k = 0; k < 3; k++) { const q = P(s0 + k * .9); coinsA.push({ u: q[0], v: q[1], z: .5, on: true }); }
        const q2 = P(p + g * .5 + .2); coinsA.push({ u: q2[0], v: q2[1], z: 1.4, on: true }, { u: q2[0] + (dirV ? 0 : .8), v: q2[1] + (dirV ? .8 : 0), z: 1.4, on: true });
        return;
      }
      if (Math.random() < .62) {
        const n = 3 + Math.floor(Math.random() * 4), s0 = 1 + Math.random() * Math.max(0, L - n - 1), off = (Math.random() - .5) * 1.2;
        for (let k = 0; k < n; k++) { const q = P(s0 + k * .85, off * Math.sin(k / Math.max(1, n - 1) * Math.PI)); coinsA.push({ u: q[0], v: q[1], z: .5, on: true }); }
      }
      if (gen.n > 3 && Math.random() < .13) {
        const kinds = ['shield', 'x2', 'revive'], k = kinds[Math.floor(Math.random() * 3)], q = P(L * .5, 0);
        picks.push({ u: q[0], v: q[1], k, on: true });
      }
    }

    function ensure(n) { while (corners.length < n) addRun(); }

    function reset(boost) {
      if (boost !== false) d.plays++;
      st = { score: 0, coins: 0, started: false, over: false, shield: 0, x2: 0, revives: 0, rec: false, t: 0, auto: 0, nextC: 0, fallT: 0 };
      initRoad();
      car = { u: 1, v: 1.5, z: 0, vz: 0, th: 0, yaw: 0, spd: 0, fall: false, spin: 0 };
      cam = { u: car.u, v: car.v };
      hist = []; histT = 0; hold = false; ignore = false; keyHold.clear(); ptrHold.clear();
      if (boost !== false && mode === 'play') {
        if (d.boost.shield > 0) { d.boost.shield--; st.shield = 1; }
        if (d.boost.x2 > 0) { d.boost.x2--; st.x2 = 25; }
        if (d.boost.revive > 0) { d.boost.revive--; st.revives = 1; }
        sv.save();
      }
      api.score(0);
      theme = 0; thT = 1; cur = DB_THEMES[0];
    }

    function curTheme() {
      const k = Math.floor(st.score / 18) % DB_THEMES.length;
      if (k !== theme) { theme = k; thFrom = cur; thT = 0; }
      return DB_THEMES[theme];
    }

    function applyTheme(dt) {
      const tg = DB_THEMES[theme];
      if (thT < 1) {
        thT = Math.min(1, thT + dt / 1.6);
        const o = {};
        for (const k in tg) o[k] = mix(thFrom[k], tg[k], ease(thT));
        cur = o;
      } else cur = tg;
    }

    function isRoad(u, v) {
      const c = cells.get(DB_KEY(Math.floor(u), Math.floor(v)));
      return c || 0;
    }

    const passed = c => c.t === 'AB' ? car.u >= c.u - .25 || car.v >= c.v + 1.5 : car.v >= c.v - .25 || car.u >= c.u + 1.5;

    function autoHold() {
      let k = Math.max(0, st.nextC - 2), c = corners[k];
      while (c && passed(c)) c = corners[++k];
      if (!c) return false;
      return c.t === 'AB' ? car.u >= c.u - DB_R : car.v < c.v - DB_R;
    }

    function wantHold() {
      return mode === 'menu' || st.auto > 0 ? autoHold() : hold;
    }

    function die(why) {
      if (st.over) return;
      snd.fall();
      st.over = true;
      st.why = why || 'FELL OFF';
      if (st.revives > 0 || d.boost.revive > 0) { mode = 'revive'; reviveT = 4.5; return; }
      endRun();
    }

    function endRun() {
      mode = 'over'; st.overT = 0;
      d.coins += st.coins;
      if (st.score > d.best) { d.best = st.score; st.rec = true; }
      api.submit(st.score);
      sv.save();
    }

    function restore(secs) {
      let s = hist[0];
      for (let i = hist.length - 1; i >= 0; i--) if (histT - hist[i].t >= secs) { s = hist[i]; break; }
      if (!s) s = { u: 1, v: 1.5, th: 0 };
      car.u = s.u; car.v = s.v; car.th = s.th; car.yaw = s.th; car.z = 0; car.vz = 0; car.fall = false; car.spin = 0;
      st.auto = 1.1; st.over = false; st.fallT = 0;
      hold = false; ignore = true;
      for (let i = 0; i < 14; i++) parts.push({ u: car.u, v: car.v, z: .4, vu: rnd(-1.5, 1.5), vv: rnd(-1.5, 1.5), vz: rnd(1, 3), l: .7, m: .7, c: '#fff', s: 4 });
    }

    function revive() {
      if (st.revives > 0) st.revives--; else if (d.boost.revive > 0) { d.boost.revive--; sv.save(); }
      restore(.9); mode = 'play'; snd.power();
    }

    function update(dt) {
      tm += dt;
      if (shake > 0) shake = Math.max(0, shake - dt);
      if (mode === 'revive') { reviveT -= dt; if (reviveT <= 0) endRun(); }
      const live = mode === 'play' || mode === 'menu' || mode === 'over' || mode === 'revive';
      if (!live) { scrT += dt; return; }
      const playing = mode === 'play' || mode === 'menu';
      const h = wantHold();
      const tgt = h ? Math.PI / 2 : 0;
      const run = playing && (mode === 'menu' || st.started) && !car.fall;
      if (run) {
        const base = 4.7 + Math.min(3.7, st.score * .045);
        dacc = Math.min(dacc + dt, .06);
        while (dacc >= DB_H) {
          dacc -= DB_H;
          car.spd += (base - car.spd) * DB_H * 2.5;
          const w = car.spd / DB_R;
          if (car.th < tgt) car.th = Math.min(tgt, car.th + w * DB_H); else if (car.th > tgt) car.th = Math.max(tgt, car.th - w * DB_H);
          car.u += Math.cos(car.th) * car.spd * DB_H; car.v += Math.sin(car.th) * car.spd * DB_H;
        }
        const turning = Math.abs(tgt - car.th) > .02 && car.th > .05 && car.th < Math.PI / 2 - .05;
        if (turning) {
          lastTurn += dt;
          if (lastTurn > .045) { lastTurn = 0; marks.push({ u: car.u - Math.cos(car.yaw) * .35, v: car.v - Math.sin(car.yaw) * .35, l: 4 }); if (marks.length > 90) marks.shift(); if (Math.random() < .5) parts.push({ u: car.u, v: car.v, z: .1, vu: -Math.cos(car.th) * .6 + rnd(-.3, .3), vv: -Math.sin(car.th) * .6 + rnd(-.3, .3), vz: rnd(.4, 1), l: .6, m: .6, c: '#ffffff', s: rnd(4, 8) }); }
        }
        car.yaw += (car.th + (tgt - car.th) * .55 - car.yaw) * Math.min(1, dt * 14);
      } else if (!car.fall) car.yaw += (car.th - car.yaw) * Math.min(1, dt * 10);
      if (playing || mode === 'revive' || mode === 'over') {
        if (!car.fall) {
          const c = isRoad(car.u, car.v);
          if (car.z <= 0 && car.vz <= 0) {
            if (c === 2 && run) { car.vz = 6.2; car.z = .01; snd.jump(); }
            else if (c === 0 && run) {
              if (mode === 'menu') { car.fall = true; }
              else if (st.shield > 0) { st.shield = 0; snd.pop(); restore(.8); }
              else { car.fall = true; st.fallT = 0; die(); }
            } else { car.z = 0; car.vz = 0; }
          }
        }
        if (car.z > 0 || car.vz > 0 || car.fall) {
          const pz = car.z;
          car.vz -= 16 * dt; car.z += car.vz * dt;
          if (car.fall) { car.spin += dt * 2.2; car.u += Math.cos(car.th) * car.spd * dt * .6; car.v += Math.sin(car.th) * car.spd * dt * .6; car.yaw += dt * 2; st.fallT += dt; }
          else if (car.z <= 0) {
            const c = isRoad(car.u, car.v);
            if (c) { car.z = 0; car.vz = 0; snd.land(); shake = .08; for (let i = 0; i < 8; i++) parts.push({ u: car.u, v: car.v, z: .05, vu: rnd(-1.5, 1.5), vv: rnd(-1.5, 1.5), vz: rnd(.5, 1.5), l: .5, m: .5, c: '#ffffff', s: 5 }); }
            else if (mode === 'menu') car.fall = true;
            else if (st.shield > 0) { st.shield = 0; snd.pop(); restore(.8); }
            else { car.fall = true; st.fallT = 0; die(); }
          }
        }
        if (car.fall && car.z < -9 && mode === 'menu') { reset(false); }
      }
      if (mode === 'play' || mode === 'menu') {
        const c0 = corners[st.nextC];
        if (c0 && passed(c0) && !car.fall) {
          st.nextC++;
          if (mode === 'play') { st.score++; api.score(st.score); snd.corner(); ensure(st.score + 14); }
          else ensure(st.nextC + 14);
          while (runs[0].n < st.nextC - 3) { for (const k of runs.shift().keys) cells.delete(k); }
          if (coinsA.length > 120) coinsA.splice(0, coinsA.length - 120);
          if (picks.length > 20) picks.splice(0, picks.length - 20);
        }
        if (mode === 'play' && !car.fall) {
          st.t += dt;
          if (st.x2 > 0) st.x2 -= dt;
          if (st.auto > 0) st.auto -= dt;
          for (const q of coinsA) if (q.on && Math.abs(q.u - car.u) < 1 && Math.abs(q.v - car.v) < 1 && Math.hypot(q.u - car.u, q.v - car.v, (q.z - car.z - .3) * .8) < .85) {
            q.on = false; const g = st.x2 > 0 ? 2 : 1; st.coins += g; snd.coin();
            for (let i = 0; i < 5; i++) parts.push({ u: q.u, v: q.v, z: q.z, vu: rnd(-1, 1), vv: rnd(-1, 1), vz: rnd(.5, 2), l: .4, m: .4, c: '#ffd23f', s: 4 });
          }
          for (const q of picks) if (q.on && Math.hypot(q.u - car.u, q.v - car.v) < .95) {
            q.on = false; snd.power();
            if (q.k === 'shield') st.shield = 1; else if (q.k === 'x2') st.x2 = 20; else st.revives++;
          }
          histT += dt;
          if (histT - (hist.length ? hist[hist.length - 1].t : -1) >= .08 && !car.fall && car.z <= 0 && isRoad(car.u, car.v)) { hist.push({ t: histT, u: car.u, v: car.v, th: car.th }); if (hist.length > 40) hist.shift(); }
        }
      }
      const tl = Math.min(1, dt * 6);
      cam.u += (car.u - cam.u) * tl; cam.v += (car.v - cam.v) * tl;
      parts.forEach(p => { p.u += p.vu * dt; p.v += p.vv * dt; p.z += p.vz * dt; p.vz -= 3 * dt; p.l -= dt; });
      parts = parts.filter(p => p.l > 0);
      marks.forEach(m => { m.l -= dt; });
      while (marks.length && marks[0].l <= 0) marks.shift();
      curTheme(); applyTheme(dt);
      if (st.over && mode === 'over') st.overT += dt;
      engine((mode === 'play' && st.started && !car.fall), car.spd, Math.abs(car.th - (car.yaw)) );
    }

    function engine(on, spd, sl) {
      if (api.muted) { if (eng) eng.g.gain.value = 0; return; }
      const ctx = au.get();
      if (!ctx) return;
      if (!eng) {
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
        o.connect(f); f.connect(g); g.connect(au.out()); o.start();
        eng = { o, f, g };
      }
      const t = ctx.currentTime;
      eng.o.frequency.setTargetAtTime(60 + spd * 9, t, .08);
      eng.f.frequency.setTargetAtTime(300 + spd * 60, t, .1);
      eng.g.gain.setTargetAtTime(on ? .03 : 0, t, .1);
    }

    const P = (u, v, z) => [W / 2 + ((u - cam.u) - (v - cam.v)) * kx, AY - ((u - cam.u) + (v - cam.v)) * ky - z * kz];
    const poly = (pts, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); x.fill(); };
    const shade = (col, t) => mix(col, '#000000', t);

    function prism(cu, cvv, z0, h, hl, hw, yaw, col) {
      const cs = Math.cos(yaw), sn = Math.sin(yaw);
      const loc = [[hl, hw], [hl, -hw], [-hl, -hw], [-hl, hw]];
      const w = loc.map(q => [cu + q[0] * cs - q[1] * sn, cvv + q[0] * sn + q[1] * cs]);
      for (let k = 0; k < 4; k++) {
        const a = w[k], b = w[(k + 1) % 4], nu = (a[0] + b[0]) / 2 - cu, nv = (a[1] + b[1]) / 2 - cvv, nl = Math.hypot(nu, nv) || 1, uu = nu / nl, vv = nv / nl;
        if (uu + vv >= -.02) continue;
        poly([P(a[0], a[1], z0 + h), P(b[0], b[1], z0 + h), P(b[0], b[1], z0), P(a[0], a[1], z0)], shade(col, .2 - .09 * (vv - uu)));
      }
      poly(w.map(q => P(q[0], q[1], z0 + h)), col);
    }

    function drawCell(i, j, val) {
      const T = cur;
      const p00 = P(i, j, 0), p10 = P(i + 1, j, 0), p11 = P(i + 1, j + 1, 0), p01 = P(i, j + 1, 0);
      if (!cells.has(DB_KEY(i - 1, j))) poly([p00, p01, [p01[0], p01[1] + DB_T * kz], [p00[0], p00[1] + DB_T * kz]], T.l);
      if (!cells.has(DB_KEY(i, j - 1))) poly([p00, p10, [p10[0], p10[1] + DB_T * kz], [p00[0], p00[1] + DB_T * kz]], T.r);
      poly([p00, p10, p11, p01], val === 2 ? T.acc : ((i + j) & 1 ? T.top : T.top2));
      if (val === 2) {
        const au_ = cells.get(DB_KEY(i, j + 1)) === 2 || cells.get(DB_KEY(i, j - 1)) === 2, du = au_ ? 1 : 0, dv = au_ ? 0 : 1;
        const m = (a, b, w) => P(i + .5 + du * a + dv * b * w, j + .5 + dv * a + du * b * w, 0);
        x.strokeStyle = '#ffffffdd'; x.lineWidth = 5; x.lineJoin = 'round'; x.lineCap = 'round';
        for (const o of [-.22, .2]) {
          const t = m(o + .22, 0, 1), l = m(o - .08, .34, 1), r = m(o - .08, -.34, 1);
          x.beginPath(); x.moveTo(l[0], l[1]); x.lineTo(t[0], t[1]); x.lineTo(r[0], r[1]); x.stroke();
        }
      }
    }

    function drawCar() {
      const k0 = DB_SKINS[mode === 'garage' ? garage : d.skin], yaw = car.yaw, Z = 1.28;
      const k = Object.assign({}, k0, { hl: k0.hl * Z, hw: k0.hw * Z, bh: k0.bh * Z, ch: k0.ch * Z, chl: k0.chl * Z, cof: k0.cof * Z });
      const cs = Math.cos(yaw), sn = Math.sin(yaw);
      const u = car.u, v = car.v, z = Math.max(car.z, car.fall ? car.z : 0);
      const at = (off, lat) => [u + cs * off - sn * lat, v + sn * off + cs * lat];
      if (!car.fall && car.z > .01) {
        const g = P(u, v, 0), sc = clamp(1 - car.z * .3, .4, 1);
        x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(g[0], g[1], 20 * sc, 9 * sc, 0, 0, TAU); x.fill();
      } else if (!car.fall) {
        const g = P(u, v, 0);
        x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.ellipse(g[0], g[1] + 1, 21, 9, 0, 0, TAU); x.fill();
      }
      for (const sx of [-.58, .58]) for (const sy of [-1, 1]) { const q = at(k.hl * sx, k.hw * sy); prism(q[0], q[1], z, .26, .16, .09, yaw, '#4a4560'); }
      prism(u, v, z + .08, k.bh, k.hl, k.hw, yaw, k.col);
      const cq = at(k.cof, 0);
      if (k.kind === 'truck') {
        const bq = at(-.3, 0);
        prism(bq[0], bq[1], z + .08 + k.bh, .2, .4, k.hw - .02, yaw, shade(k.col, .06));
      }
      prism(cq[0], cq[1], z + .08 + k.bh, k.ch, k.chl, k.hw - .06, yaw, k.cab);
      if (k.kind === 'taxi') { const q = at(k.cof, 0); prism(q[0], q[1], z + .08 + k.bh + k.ch, .1, .1, .12, yaw, k.acc); }
      if (k.kind === 'police') { const q = at(k.cof, 0); prism(q[0], q[1], z + .08 + k.bh + k.ch, .08, .08, .2, yaw, '#ff5d6c'); const q2 = at(k.cof, .1); prism(q2[0], q2[1], z + .08 + k.bh + k.ch, .08, .08, .1, yaw, '#5d8bff'); }
      if (k.kind === 'racer') { const q = at(-k.hl + .06, 0); prism(q[0], q[1], z + .08 + k.bh, .12, .06, k.hw, yaw, k.acc); }
      if (k.kind === 'bus') { const q = at(0, 0); prism(q[0], q[1], z + .08 + k.bh + k.ch, .05, k.chl - .1, k.hw - .12, yaw, k.acc); }
      const hl = at(k.hl, k.hw * .6), hr = at(k.hl, -k.hw * .6);
      for (const q of [hl, hr]) prism(q[0], q[1], z + .12, .08, .03, .06, yaw, '#fff7b0');
      if (st && st.shield > 0 && mode !== 'garage') {
        const c = P(u, v, z + .3);
        x.strokeStyle = 'rgba(120,200,255,.9)'; x.lineWidth = 3; x.fillStyle = 'rgba(160,220,255,.22)';
        x.beginPath(); x.ellipse(c[0], c[1], 34 + Math.sin(tm * 6) * 1.5, 30, 0, 0, TAU); x.fill(); x.stroke();
      }
    }

    function bgDraw() {
      const T = cur;
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, T.bg1); g.addColorStop(1, T.bg2);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = 'rgba(255,255,255,.35)';
      for (let i = 0; i < 6; i++) {
        const px = ((i * 197 - (cam.u - cam.v) * 6 + 4000) % (W + 200)) - 100, py = ((i * 131 + (cam.u + cam.v) * 8) % (H + 160)) - 80;
        x.beginPath(); x.arc(px, py, 38 + (i % 3) * 22, 0, TAU); x.fill();
      }
    }

    function drawWorld() {
      bgDraw();
      x.save();
      if (shake > 0) x.translate(rnd(-1, 1) * shake * 30, rnd(-1, 1) * shake * 30);
      const Dmax = (AY + 70) / ky, Dmin = (AY - H - 70) / ky, Dx = (W / 2 + 90) / kx;
      const base = cam.u + cam.v, dif = cam.u - cam.v;
      const hi = Math.ceil(base + Dmax), lo = Math.floor(base + Dmin);
      const carSum = car.u + car.v, carLate = car.z < -.1 || car.fall;
      let carDone = false;
      for (let dd = hi; dd >= lo; dd--) {
        if (carLate && !carDone && dd <= Math.floor(carSum)) { drawCar(); carDone = true; }
        const i0 = Math.ceil((dd + dif - Dx) / 2), i1 = Math.floor((dd + dif + Dx) / 2);
        for (let i = i0; i <= i1; i++) {
          const j = dd - i, c = cells.get(DB_KEY(i, j));
          if (c) drawCell(i, j, c);
        }
      }
      drawMarks(); drawItems();
      if (!carDone) drawCar();
      for (const p of parts) {
        const q = P(p.u, p.v, p.z);
        x.globalAlpha = clamp(p.l / p.m, 0, 1); x.fillStyle = p.c; x.beginPath(); x.arc(q[0], q[1], p.s * (.6 + .4 * p.l / p.m), 0, TAU); x.fill();
      }
      x.globalAlpha = 1;
      x.restore();
      const fg = x.createLinearGradient(0, 0, 0, H * .3); fg.addColorStop(0, cur.bg1); fg.addColorStop(1, 'rgba(255,255,255,0)');
      x.globalAlpha = .9; x.fillStyle = fg; x.fillRect(0, 0, W, H * .3); x.globalAlpha = 1;
    }

    function drawMarks() {
      x.fillStyle = 'rgba(70,50,90,.28)';
      for (const m of marks) {
        const q = P(m.u, m.v, .005);
        x.globalAlpha = clamp(m.l / 2, 0, 1) * .8;
        x.beginPath(); x.ellipse(q[0], q[1], 4, 2, 0, 0, TAU); x.fill();
      }
      x.globalAlpha = 1;
    }

    function drawItems() {
      for (const q of coinsA) {
        if (!q.on) continue;
        const p = P(q.u, q.v, q.z + Math.sin(tm * 3 + q.u) * .06);
        if (p[1] < -30 || p[1] > H + 30 || p[0] < -30 || p[0] > W + 30) continue;
        const sc = Math.abs(Math.cos(tm * 3 + q.u * .7));
        x.fillStyle = 'rgba(0,0,0,.12)'; const g = P(q.u, q.v, 0); x.beginPath(); x.ellipse(g[0], g[1], 8, 4, 0, 0, TAU); x.fill();
        x.fillStyle = '#e0a800'; x.beginPath(); x.ellipse(p[0], p[1], 9 * sc + 1.5, 10, 0, 0, TAU); x.fill();
        x.fillStyle = '#ffd23f'; x.beginPath(); x.ellipse(p[0], p[1], 6.5 * sc + 1, 7.5, 0, 0, TAU); x.fill();
      }
      for (const q of picks) {
        if (!q.on) continue;
        const p = P(q.u, q.v, .6 + Math.sin(tm * 3) * .08);
        const col = q.k === 'shield' ? '#5ab8ff' : q.k === 'x2' ? '#ffb020' : '#ff5d8a';
        x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.arc(p[0], p[1], 17, 0, TAU); x.fill();
        x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], 14, 0, TAU); x.fill();
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
        if (q.k === 'x2') { x.font = `900 14px ${FONT}`; x.fillText('x2', p[0], p[1] + 1); }
        else if (q.k === 'shield') { x.beginPath(); x.moveTo(p[0], p[1] - 8); x.lineTo(p[0] + 7, p[1] - 5); x.lineTo(p[0] + 6, p[1] + 3); x.lineTo(p[0], p[1] + 8); x.lineTo(p[0] - 6, p[1] + 3); x.lineTo(p[0] - 7, p[1] - 5); x.closePath(); x.fill(); }
        else { heart(p[0], p[1] + 1, 8); }
      }
    }

    function heart(px, py, r) {
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(px, py + r * .9);
      x.bezierCurveTo(px - r * 1.4, py - r * .1, px - r * .8, py - r * 1.1, px, py - r * .4);
      x.bezierCurveTo(px + r * .8, py - r * 1.1, px + r * 1.4, py - r * .1, px, py + r * .9); x.fill();
    }

    function drawHud() {
      shadowText(String(st.score), W / 2, 64, 74, '#ffffff', 'center', 900);
      coinIcon(30, 36, 13); shadowText(String(d.coins + st.coins), 50, 37, 26, '#fff');
      x.fillStyle = 'rgba(0,0,0,.15)'; x.beginPath(); x.roundRect(W - 62, 16, 42, 42, 13); x.fill();
      x.fillStyle = '#fff'; x.fillRect(W - 51, 28, 7, 18); x.fillRect(W - 38, 28, 7, 18);
      ui.add(W - 62, 16, 42, 42, pauseKey);
      let by = 108;
      const chip = (label, col, frac) => {
        x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.roundRect(20, by, 92, 26, 13); x.fill();
        x.fillStyle = col; x.beginPath(); x.roundRect(23, by + 3, Math.max(20, 86 * frac), 20, 10); x.fill();
        shadowText(label, 66, by + 14, 14, '#fff', 'center', 900); by += 32;
      };
      if (st.shield > 0) chip('SHIELD', '#5ab8ff', 1);
      if (st.x2 > 0) chip('x2 ' + Math.ceil(st.x2) + 's', '#ffb020', clamp(st.x2 / 25, 0, 1));
      if (st.revives > 0 || d.boost.revive > 0) chip('REVIVE ' + (st.revives + d.boost.revive), '#ff5d8a', 1);
      if (!st.started) {
        shadowText('TAP / HOLD to start', W / 2, 150, 28, '#fff', 'center', 900);
        shadowText('Hold to drift around corners. Release to go straight.', W / 2, 186, 15, 'rgba(70,40,90,.75)', 'center', 700);
        shadowText('Space / Up / Mouse / Touch', W / 2, 208, 14, 'rgba(70,40,90,.6)', 'center', 700);
      }
    }

    function drawMenu() {
      shadowText('DRIFT', W / 2, 108, 84, '#ffffff', 'center', 900);
      shadowText('BOSS', W / 2, 184, 84, cur.acc, 'center', 900);
      btn(W / 2 - 110, 400, 220, 70, 'PLAY', () => { mode = 'play'; reset(); }, { fs: 34, col: '#ff7aa8', dk: '#c9507a' });
      btn(W / 2 - 110, 490, 220, 52, 'GARAGE', () => { garage = d.skin; mode = 'garage'; }, { col: '#7ab8ff', dk: '#4a85d0' });
      coinIcon(30, 36, 13); shadowText(String(d.coins), 50, 37, 26, '#fff');
      shadowText('BEST ' + d.best, W - 24, 38, 24, '#fff', 'right');
      shadowText('Space / click to start', W / 2, 600, 14, 'rgba(70,40,90,.55)', 'center', 700);
    }

    function drawOver() {
      const e = ease(clamp(st.overT * 2.5, 0, 1));
      x.fillStyle = `rgba(60,30,90,${.35 * e})`; x.fillRect(0, 0, W, H);
      x.save(); x.globalAlpha = e; x.translate(0, (1 - e) * 30);
      x.fillStyle = '#fffaf5'; x.beginPath(); x.roundRect(W / 2 - 190, 130, 380, 380, 28); x.fill();
      x.strokeStyle = cur.l; x.lineWidth = 4; x.stroke();
      shadowText(st.why, W / 2, 178, 30, '#e0507a', 'center', 900);
      x.font = `700 15px ${FONT}`; x.fillStyle = '#7a6a8a'; x.textAlign = 'center'; x.fillText('SCORE', W / 2, 224);
      x.font = `900 84px ${FONT}`; x.fillStyle = '#4a3a6a'; x.fillText(String(st.score), W / 2, 280);
      x.font = `800 18px ${FONT}`; x.fillStyle = st.rec ? '#e0507a' : '#7a6a8a'; x.fillText(st.rec ? 'NEW BEST!' : 'BEST ' + d.best, W / 2, 334);
      coinIcon(W / 2 - 40, 376, 14); x.textAlign = 'left'; x.fillStyle = '#4a3a6a'; x.font = `800 28px ${FONT}`; x.fillText('+' + st.coins, W / 2 - 18, 377);
      btn(W / 2 - 170, 420, 160, 58, 'RETRY', () => { mode = 'play'; reset(); }, { col: '#ff7aa8', dk: '#c9507a' });
      btn(W / 2 + 10, 420, 160, 58, 'GARAGE', () => { garage = d.skin; mode = 'garage'; reset(false); }, { col: '#7ab8ff', dk: '#4a85d0' });
      x.restore();
    }

    function drawRevive() {
      x.fillStyle = 'rgba(60,30,90,.35)'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#fffaf5'; x.beginPath(); x.roundRect(W / 2 - 170, 190, 340, 260, 28); x.fill();
      shadowText('REVIVE?', W / 2, 238, 40, '#e0507a', 'center', 900);
      x.strokeStyle = '#ff7aa8'; x.lineWidth = 8; x.lineCap = 'round';
      x.beginPath(); x.arc(W / 2, 318, 34, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(reviveT / 4.5, 0, 1)); x.stroke();
      x.fillStyle = '#4a3a6a'; x.font = `900 30px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(Math.ceil(reviveT)), W / 2, 319);
      btn(W / 2 - 150, 372, 150, 52, 'REVIVE', revive, { col: '#ff7aa8', dk: '#c9507a', fs: 22 });
      btn(W / 2 + 10, 372, 130, 52, 'SKIP', endRun, { col: '#a99bc0', dk: '#7a6a90', fs: 22 });
    }

    function drawGarage() {
      bgDraw();
      const k = DB_SKINS[garage], own = d.own.includes(garage);
      shadowText('GARAGE', W / 2, 52, 44, '#fff', 'center', 900);
      coinIcon(30, 100, 13); shadowText(String(d.coins), 50, 101, 26, '#fff');
      const sv0 = { u: car.u, v: car.v, z: car.z, yaw: car.yaw, fall: car.fall }, sc = cam.u, sd = cam.v;
      cam.u = 0; cam.v = 0; car.u = 0; car.v = 0; car.z = 0; car.fall = false; car.yaw = Math.PI / 4 + Math.sin(tm * .7) * .6;
      x.save(); x.translate(W / 2, 250); x.scale(1.9, 1.9); x.translate(-W / 2, -AY + 8);
      x.fillStyle = cur.l; x.beginPath(); x.ellipse(W / 2, AY + 8, 44, 21, 0, 0, TAU); x.fill();
      x.fillStyle = cur.top; x.beginPath(); x.ellipse(W / 2, AY + 2, 44, 21, 0, 0, TAU); x.fill();
      drawCar();
      x.restore();
      car.u = sv0.u; car.v = sv0.v; car.z = sv0.z; car.yaw = sv0.yaw; car.fall = sv0.fall; cam.u = sc; cam.v = sd;
      shadowText(k.n.toUpperCase(), W / 2, 372, 30, '#fff', 'center', 900);
      const bw = 200;
      if (own) { const eq = d.skin === garage; btn(W / 2 - bw / 2, 396, bw, 44, eq ? 'SELECTED' : 'SELECT', () => { d.skin = garage; sv.save(); }, { col: eq ? '#3ddc84' : '#ff7aa8', dk: eq ? '#1e9c5a' : '#c9507a', fs: 20 }); }
      else { const can = d.coins >= k.price; btn(W / 2 - bw / 2, 396, bw, 44, k.price + ' COINS', () => { if (can) { d.coins -= k.price; d.own.push(garage); d.skin = garage; sv.save(); snd.coin(); } }, { col: can ? '#ff7aa8' : '#b0a8bc', dk: can ? '#c9507a' : '#8a8298', fs: 20 }); }
      btn(28, 380, 64, 64, '<', () => { garage = (garage + DB_SKINS.length - 1) % DB_SKINS.length; }, { col: '#7ab8ff', dk: '#4a85d0', fs: 38 });
      btn(W - 92, 380, 64, 64, '>', () => { garage = (garage + 1) % DB_SKINS.length; }, { col: '#7ab8ff', dk: '#4a85d0', fs: 38 });
      const items = [['shield', 'SHIELD', 60, '#5ab8ff'], ['x2', 'x2 COINS', 90, '#ffb020'], ['revive', 'REVIVE', 120, '#ff5d8a']];
      shadowText('BOOSTERS (next run)', W / 2, 478, 17, '#fff', 'center', 800);
      items.forEach((it, i) => {
        const bx = 24 + i * 146, by = 496, can = d.coins >= it[2];
        x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.roundRect(bx, by, 136, 100, 16); x.fill();
        x.fillStyle = it[3]; x.beginPath(); x.arc(bx + 24, by + 24, 14, 0, TAU); x.fill();
        x.fillStyle = '#4a3a6a'; x.font = `800 14px ${FONT}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(it[1], bx + 44, by + 20);
        x.font = `700 13px ${FONT}`; x.fillStyle = '#7a6a8a'; x.fillText('owned ' + d.boost[it[0]], bx + 44, by + 38);
        btn(bx + 8, by + 54, 120, 34, it[2] + ' COINS', () => { if (can) { d.coins -= it[2]; d.boost[it[0]]++; sv.save(); snd.coin(); } }, { col: can ? '#ff7aa8' : '#b0a8bc', dk: can ? '#c9507a' : '#8a8298', fs: 14 });
      });
      btn(16, 14, 110, 40, 'BACK', () => { mode = 'menu'; reset(false); }, { col: '#a99bc0', dk: '#7a6a90', fs: 18 });
    }

    function draw() {
      ui.begin();
      if (mode === 'garage') { drawGarage(); return; }
      drawWorld();
      if (mode === 'menu') drawMenu();
      else { drawHud(); if (mode === 'revive') drawRevive(); if (mode === 'over') drawOver(); }
    }

    const KS = new Set(['Space', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'KeyW', 'KeyD', 'KeyZ', 'KeyX']);
    function press() {
      if (mode === 'menu') { mode = 'play'; reset(); st.started = true; ignore = true; return; }
      if (mode === 'play') { if (!st.started) { st.started = true; ignore = true; } }
      sync();
    }
    function sync() { hold = (keyHold.size > 0 || ptrHold.size > 0) && !ignore; if (keyHold.size === 0 && ptrHold.size === 0) ignore = false; }
    api.on(window, 'keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (KS.has(e.code)) {
        e.preventDefault();
        if (e.repeat) return;
        if (mode === 'over') { if (st.overT > .45) { mode = 'play'; reset(); } return; }
        if (mode === 'revive' && e.code === 'Space') { revive(); return; }
        keyHold.add(e.code); press();
      } else if (e.code === 'Enter' && mode === 'over' && st.overT > .45) { mode = 'play'; reset(); }
      else if (e.code === 'KeyR' && mode === 'play') { reset(); }
    });
    api.on(window, 'keyup', e => { keyHold.delete(e.code); sync(); });
    api.on(window, 'blur', () => { keyHold.clear(); ptrHold.clear(); sync(); });
    pointers(api, view, {
      down(p) {
        hover.x = p.x; hover.y = p.y;
        if (ui.hit(p.x, p.y)) { p.ui = true; return; }
        if (mode === 'menu') { press(); ptrHold.add(p.id); return; }
        if (mode === 'play') { ptrHold.add(p.id); press(); }
      },
      move(p) { hover.x = p.x; hover.y = p.y; },
      up(p) { ptrHold.delete(p.id); sync(); }
    });
    api.on(cv, 'pointerleave', () => { hover.x = -1; hover.y = -1; });
    mode = 'menu';
    reset(false);
    api.loop(dt => { update(Math.min(dt, .05)); draw(); });
    api.score(0);
    if (api.label) api.label('SCORE');
    return { destroy() { if (eng) { try { eng.o.stop(); eng.g.disconnect(); } catch (e) {} eng = null; } } };
  }

  Ameplay.register({
    id: 'drift-boss',
    title: 'Drift Boss',
    category: 'Racing',
    tint: '#ff7aa8',
    blurb: 'Hold to drift around the corners of a floating zig-zag road, release to go straight. One mistake and you fall. Collect coins, shields and revives, and unlock new cars.',
    help: 'Hold <kbd>Space</kbd> / <kbd>↑</kbd> / mouse / touch to turn, release to go straight',
    better: 'high',
    width: 520,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 48l14-8h16l-10-6 10-6h18"/><path d="M8 48l14 8h16l14-8"/><path d="M40 28l12-6-12-6-12 6z" fill="currentColor"/></svg>',
    css: `.gm-drift-boss .g-canvas{background:#ffd6e8;border-radius:12px}`,
    mount: mountDrift
  });
})();
