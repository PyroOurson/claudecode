(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rndi = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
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

  const CS_COL = ['#32DBF0', '#FAE100', '#900DFF', '#FF0181'];
  const CS_BG = '#282828';
  const CS_W = 360, CS_H = 640;
  const csShuffle = () => { const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const csNrm = a => { a %= TAU; return a < 0 ? a + TAU : a; };
  const csSeg = (px, py, x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    const t = l2 ? clamp(((px - x1) * dx + (py - y1) * dy) / l2, 0, 1) : 0;
    return Math.hypot(px - x1 - dx * t, py - y1 - dy * t);
  };

  const CS_TYPES = {
    ring: { min: 0, w: 3, mk(o) { const R = rnd(66, 80); o.R = R; o.h = 2 * R + 14; o.perm = csShuffle(); o.sp = rnd(1.3, 1.9) * o.dir; } },
    bars: { min: 1, w: 2, mk(o) { o.h = 30; o.perm = csShuffle(); o.sp = rnd(80, 120) * o.dir; o.so = -62; o.bw = 18; } },
    square: { min: 3, w: 3, mk(o) { o.s = rnd(52, 62); o.h = o.s * 2.84 + 14; o.perm = csShuffle(); o.sp = rnd(1.1, 1.6) * o.dir; } },
    twin: { min: 5, w: 2, mk(o) { o.R = 46; o.h = 104; o.perm = csShuffle(); o.perm2 = csShuffle(); o.sp = rnd(1.4, 2) * o.dir; o.sx = Math.random() < .5 ? -1 : 1; } },
    cross: { min: 6, w: 2, mk(o) { o.L = rnd(74, 84); o.h = o.L * 2 + 14; o.perm = csShuffle(); o.sp = rnd(1.3, 1.9) * o.dir; } },
    ring2: { min: 9, w: 3, mk(o) { o.R = 84; o.h = 2 * o.R + 14; o.perm = csShuffle(); o.perm2 = csShuffle(); o.sp = rnd(1.3, 1.8) * o.dir; } },
    orbit: { min: 12, w: 2, mk(o) { o.R = 68; o.h = 2 * o.R + 20; o.perm = csShuffle(); o.sp = rnd(1.5, 2.1) * o.dir; } },
    bars2: { min: 14, w: 2, mk(o) { o.h = 100; o.perm = csShuffle(); o.perm2 = csShuffle(); o.sp = rnd(90, 130) * o.dir; o.so = 0; o.bw = 18; } },
    square2: { min: 18, w: 2, mk(o) { o.s = 70; o.h = o.s * 2.84 + 14; o.perm = csShuffle(); o.perm2 = csShuffle(); o.sp = rnd(1.1, 1.5) * o.dir; } },
    ring3: { min: 24, w: 2, mk(o) { o.R = 90; o.h = 2 * o.R + 14; o.perm = csShuffle(); o.perm2 = csShuffle(); o.perm3 = csShuffle(); o.sp = rnd(1.3, 1.7) * o.dir; } },
    cross2: { min: 30, w: 2, mk(o) { o.L = 56; o.h = o.L * 2 + 14; o.perm = csShuffle(); o.perm2 = csShuffle(); o.sp = rnd(1.3, 1.8) * o.dir; o.sx = Math.random() < .5 ? -1 : 1; } }
  };

  function csRingHit(o, cx, cy, R, w, rot, perm, b) {
    const dd = Math.hypot(b.x - cx, b.y - cy);
    if (Math.abs(dd - R) > w / 2 + b.r * .86) return false;
    const a = Math.atan2(b.y - cy, b.x - cx) - rot, sp = Math.min(.6, b.r * .8 / R);
    for (const k of [-sp, 0, sp]) if (perm[Math.floor(csNrm(a + k) / (TAU / 4)) & 3] !== b.c) return true;
    return false;
  }
  function csRingDraw(x, cx, cy, R, w, rot, perm) {
    x.lineWidth = w; x.lineCap = 'butt';
    for (let s = 0; s < 4; s++) {
      x.strokeStyle = CS_COL[perm[s]];
      x.beginPath(); x.arc(cx, cy, R, rot + s * TAU / 4, rot + (s + 1) * TAU / 4 + .004); x.stroke();
    }
  }
  function csSquareSides(cx, cy, s, rot) {
    const out = [], c = Math.cos(rot), n = Math.sin(rot);
    const P = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([a, b]) => [cx + a * c - b * n, cy + a * n + b * c]);
    for (let i = 0; i < 4; i++) out.push([P[i], P[(i + 1) % 4]]);
    return out;
  }
  function csSquareHit(o, cx, cy, s, w, rot, perm, b) {
    const sides = csSquareSides(cx, cy, s, rot);
    for (let i = 0; i < 4; i++) {
      const [p, q] = sides[i];
      if (perm[i] !== b.c && csSeg(b.x, b.y, p[0], p[1], q[0], q[1]) < w / 2 + b.r * .86) return true;
    }
    return false;
  }
  function csSquareDraw(x, cx, cy, s, w, rot, perm) {
    const h = w / 2, c = Math.cos(rot), n = Math.sin(rot), tr = (a, b) => [cx + a * c - b * n, cy + a * n + b * c];
    const sides = [
      [[-s - h, -s - h], [s + h, -s - h], [s - h, -s + h], [-s + h, -s + h]],
      [[s + h, -s - h], [s + h, s + h], [s - h, s - h], [s - h, -s + h]],
      [[s + h, s + h], [-s - h, s + h], [-s + h, s - h], [s - h, s - h]],
      [[-s - h, s + h], [-s - h, -s - h], [-s + h, -s + h], [-s + h, s - h]]
    ];
    for (let i = 0; i < 4; i++) {
      x.fillStyle = CS_COL[perm[i]];
      x.beginPath();
      sides[i].forEach(([a, b], k) => { const p = tr(a, b); k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); });
      x.closePath(); x.fill();
    }
  }
  function csCrossHit(cx, cy, L, w, rot, perm, b) {
    for (let i = 0; i < 4; i++) {
      const a = rot + i * TAU / 4, c = Math.cos(a), n = Math.sin(a);
      if (perm[i] !== b.c && csSeg(b.x, b.y, cx + c * 24, cy + n * 24, cx + c * L, cy + n * L) < w / 2 + b.r * .86) return true;
    }
    return false;
  }
  function csCrossDraw(x, cx, cy, L, w, rot, perm) {
    x.lineWidth = w; x.lineCap = 'butt';
    for (let i = 0; i < 4; i++) {
      const a = rot + i * TAU / 4, c = Math.cos(a), n = Math.sin(a);
      x.strokeStyle = CS_COL[perm[i]];
      x.beginPath(); x.moveTo(cx + c * 24, cy + n * 24); x.lineTo(cx + c * L, cy + n * L); x.stroke();
    }
  }
  function csBarCol(px, off, perm, seg) { return perm[((Math.floor((px - off) / seg) % 4) + 4) % 4]; }
  function csBarHit(o, cy, bw, off, perm, b) {
    if (Math.abs(b.y - cy) > bw / 2 + b.r * .86) return false;
    for (const k of [-b.r * .8, 0, b.r * .8]) if (csBarCol(b.x + k, off, perm, 90) !== b.c) return true;
    return false;
  }
  function csBarDraw(x, cy, bw, off, perm) {
    const seg = 90, i0 = Math.floor((-off) / seg) - 1;
    for (let i = i0; i < i0 + 7; i++) {
      const px = off + i * seg;
      x.fillStyle = CS_COL[perm[((i % 4) + 4) % 4]];
      x.fillRect(px, cy - bw / 2, seg + .5, bw);
    }
  }

  function csObstacle(type, y, speed) {
    const o = { type, y, a: Math.random() * TAU, off: 0, dir: Math.random() < .5 ? -1 : 1, so: 0 };
    CS_TYPES[type].mk(o);
    o.sp *= speed;
    const cx = CS_W / 2;
    o.step = dt => { o.a += o.sp * dt; o.off += o.sp * dt; };
    o.hit = b => {
      const y0 = o.y;
      switch (type) {
        case 'ring': return csRingHit(o, cx, y0, o.R, 14, o.a, o.perm, b);
        case 'ring2': return csRingHit(o, cx, y0, o.R, 13, o.a, o.perm, b) || csRingHit(o, cx, y0, o.R - 24, 13, -o.a * 1.15, o.perm2, b);
        case 'ring3': return csRingHit(o, cx, y0, o.R, 13, o.a, o.perm, b) || csRingHit(o, cx, y0, o.R - 20, 13, -o.a * 1.2, o.perm2, b) || csRingHit(o, cx, y0, o.R - 40, 13, o.a * 1.4, o.perm3, b);
        case 'twin': return csRingHit(o, cx - 60, y0, o.R, 12, o.a, o.perm, b) || csRingHit(o, cx + 60, y0, o.R, 12, -o.a, o.perm2, b);
        case 'square': return csSquareHit(o, cx, y0, o.s, 14, o.a, o.perm, b);
        case 'square2': return csSquareHit(o, cx, y0, o.s, 12, o.a, o.perm, b) || csSquareHit(o, cx, y0, o.s - 26, 12, -o.a * 1.2, o.perm2, b);
        case 'cross': return csCrossHit(cx, y0, o.L, 14, o.a, o.perm, b);
        case 'cross2': return csCrossHit(cx - 60, y0, o.L, 14, o.a, o.perm, b) || csCrossHit(cx + 60, y0, o.L, 14, -o.a, o.perm2, b);
        case 'bars': return csBarHit(o, y0, o.bw, o.off, o.perm, b);
        case 'bars2': return csBarHit(o, y0 - 44, o.bw, o.off, o.perm, b) || csBarHit(o, y0 + 44, o.bw, -o.off, o.perm2, b);
        case 'orbit': {
          for (let i = 0; i < 8; i++) {
            const a = o.a + i * TAU / 8, px = cx + Math.cos(a) * o.R, py = y0 + Math.sin(a) * o.R;
            if (o.perm[i & 3] !== b.c && Math.hypot(px - b.x, py - b.y) < 9 + b.r * .86) return true;
          }
          return false;
        }
      }
      return false;
    };
    o.draw = x => {
      const y0 = o.y;
      switch (type) {
        case 'ring': csRingDraw(x, cx, y0, o.R, 14, o.a, o.perm); break;
        case 'ring2': csRingDraw(x, cx, y0, o.R, 13, o.a, o.perm); csRingDraw(x, cx, y0, o.R - 24, 13, -o.a * 1.15, o.perm2); break;
        case 'ring3': csRingDraw(x, cx, y0, o.R, 13, o.a, o.perm); csRingDraw(x, cx, y0, o.R - 20, 13, -o.a * 1.2, o.perm2); csRingDraw(x, cx, y0, o.R - 40, 13, o.a * 1.4, o.perm3); break;
        case 'twin': csRingDraw(x, cx - 60, y0, o.R, 12, o.a, o.perm); csRingDraw(x, cx + 60, y0, o.R, 12, -o.a, o.perm2); break;
        case 'square': csSquareDraw(x, cx, y0, o.s, 14, o.a, o.perm); break;
        case 'square2': csSquareDraw(x, cx, y0, o.s, 12, o.a, o.perm); csSquareDraw(x, cx, y0, o.s - 26, 12, -o.a * 1.2, o.perm2); break;
        case 'cross': csCrossDraw(x, cx, y0, o.L, 14, o.a, o.perm); break;
        case 'cross2': csCrossDraw(x, cx - 60, y0, o.L, 14, o.a, o.perm); csCrossDraw(x, cx + 60, y0, o.L, 14, -o.a, o.perm2); break;
        case 'bars': csBarDraw(x, y0, o.bw, o.off, o.perm); break;
        case 'bars2': csBarDraw(x, y0 - 44, o.bw, o.off, o.perm); csBarDraw(x, y0 + 44, o.bw, -o.off, o.perm2); break;
        case 'orbit':
          x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, y0, o.R, 0, TAU); x.stroke();
          for (let i = 0; i < 8; i++) {
            const a = o.a + i * TAU / 8;
            x.fillStyle = CS_COL[o.perm[i & 3]]; x.beginPath(); x.arc(cx + Math.cos(a) * o.R, y0 + Math.sin(a) * o.R, 9, 0, TAU); x.fill();
          }
          break;
      }
    };
    o.top = () => o.y - o.h / 2 + (o.so < 0 ? o.so : 0);
    o.bot = () => o.y + o.h / 2;
    o.starAt = () => {
      if (type === 'twin' || type === 'cross2') return { x: cx + o.sx * 60, y: o.y };
      return { x: cx, y: o.y + o.so };
    };
    return o;
  }

  const CS_CHAL = [
    { id: 'ring', name: 'RING MASTER', desc: 'Reach 15 stars on rings only', goal: 15, pool: ['ring', 'ring2', 'ring3', 'twin', 'orbit'], speed: 1.1, kind: 'time' },
    { id: 'square', name: 'SQUARE DANCE', desc: 'Reach 15 stars on squares and crosses', goal: 15, pool: ['square', 'square2', 'cross', 'cross2'], speed: 1.1, kind: 'time' },
    { id: 'bars', name: 'BAR RUSH', desc: 'Reach 25 stars on fast bars', goal: 25, pool: ['bars', 'bars2'], speed: 1.5, kind: 'time' },
    { id: 'blitz', name: 'TIME ATTACK', desc: 'Collect as many stars as you can in 60 seconds', goal: 0, pool: null, speed: 1.15, kind: 'blitz' },
    { id: 'hell', name: 'NO MERCY', desc: 'Reach 10 stars on the hardest obstacles', goal: 10, pool: ['ring3', 'cross2', 'twin', 'square2', 'bars2'], speed: 1.3, kind: 'time' }
  ];
  const CS_SKINS = [
    { n: 'CLASSIC', p: 0 }, { n: 'EYES', p: 15 }, { n: 'STRIPES', p: 40 }, { n: 'STAR', p: 80 }, { n: 'HALO', p: 150 }, { n: 'PIXEL', p: 300 }
  ];

  function csBall(x, px, py, r, col, skin, t) {
    x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
    x.save(); x.beginPath(); x.arc(px, py, r, 0, TAU); x.clip();
    x.fillStyle = 'rgba(255,255,255,.92)'; x.strokeStyle = 'rgba(255,255,255,.92)';
    if (skin === 1) {
      x.beginPath(); x.arc(px - r * .36, py - r * .15, r * .26, 0, TAU); x.arc(px + r * .36, py - r * .15, r * .26, 0, TAU); x.fill();
      x.fillStyle = '#222'; x.beginPath(); x.arc(px - r * .3, py - r * .1, r * .11, 0, TAU); x.arc(px + r * .42, py - r * .1, r * .11, 0, TAU); x.fill();
      x.strokeStyle = '#222'; x.lineWidth = r * .12; x.beginPath(); x.arc(px, py + r * .15, r * .45, .2, Math.PI - .2); x.stroke();
    } else if (skin === 2) {
      x.fillRect(px - r, py - r * .6, r * 2, r * .28); x.fillRect(px - r, py + r * .1, r * 2, r * .28);
    } else if (skin === 3) {
      x.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .3 : r * .72; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); }
      x.closePath(); x.fill();
    } else if (skin === 4) {
      x.lineWidth = r * .22; x.beginPath(); x.arc(px, py, r * .55, 0, TAU); x.stroke();
    } else if (skin === 5) {
      const q = r * .5;
      for (let j = -1; j <= 0; j++) for (let i = -1; i <= 0; i++) if ((i + j) & 1) x.fillRect(px + i * q, py + j * q, q, q);
    }
    x.restore();
  }

  function mountColor(root, api) {
    const W = CS_W, H = CS_H;
    const view = api.canvas(W, H), cv = view.canvas, x = view.ctx;
    const au = makeAudio(api), ui = hits();
    const sv = store(api, { best: 0, stars: 0, skin: 0, own: [0], chal: {}, plays: 0 });
    const d = sv.d;
    sv.idx('skin', CS_SKINS, 'own');
    let mode = 'home', tm = 0, hover = { x: -1, y: -1 }, page = 0;
    let ball, obs, items, cam, camT, score, parts, run, chal = null, nextY, lastType, over;
    const G = 1500, V = 430;

    const snd = {
      tap: () => { au.tone(420, 700, .09, 'sine', .09); },
      star: () => { au.tone(1320, 1320, .06, 'sine', .08); au.tone(1760, 1760, .2, 'sine', .08, .06); },
      sw: () => { au.tone(300, 1500, .25, 'triangle', .08); au.tone(450, 2000, .25, 'sine', .04, .04); },
      die: () => { au.noise(.5, .25, 2400, 120, 'lowpass'); au.tone(220, 40, .45, 'sawtooth', .1); },
      ui: () => au.tone(660, 880, .06, 'sine', .07),
      win: () => { [523, 659, 784, 1046].forEach((f, i) => au.tone(f, f, .18, 'triangle', .08, i * .1)); }
    };

    const allowed = () => {
      if (chal && chal.pool) return chal.pool;
      const out = [];
      for (const k in CS_TYPES) if (CS_TYPES[k].min <= score + 1) for (let i = 0; i < CS_TYPES[k].w; i++) out.push(k);
      return out;
    };
    const speedMul = () => (chal ? chal.speed : 1) * (1 + Math.min(.9, score * .014));

    function spawn() {
      const pool = allowed();
      let type = pick(pool), tries = 0;
      while (type === lastType && pool.length > 1 && tries++ < 8) type = pick(pool);
      lastType = type;
      const o = csObstacle(type, 0, speedMul());
      const first = !obs.length, gap = rnd(135, 165) - Math.min(25, score * .5);
      o.y = first ? 290 : nextY - gap - o.h / 2;
      obs.push(o);
      const s = o.starAt();
      items.push({ k: 's', x: s.x, y: s.y, on: true, o });
      if (!first) items.push({ k: 'w', x: W / 2, y: nextY - gap / 2, on: true });
      nextY = Math.min(o.y - o.h / 2, s.y - 16);
    }

    function begin(ch) {
      chal = ch || null;
      obs = []; items = []; parts = []; score = 0; lastType = '';
      ball = { x: W / 2, y: 520, vy: 0, c: rndi(0, 3), r: 10, dead: false };
      cam = 0; camT = 0;
      nextY = 330;
      run = { started: false, t: 0, time: 0, deadT: 0, overT: 0, done: false };
      over = null;
      if (chal && chal.pool) { score = 0; }
      for (let i = 0; i < 4; i++) spawn();
      mode = 'play';
      if (api.label) api.label(chal ? 'CHALLENGE' : 'SCORE');
      api.score(0);
      d.plays++; sv.save();
    }

    function die() {
      if (ball.dead) return;
      ball.dead = true; run.deadT = 0; snd.die();
      for (let i = 0; i < 30; i++) {
        const a = rnd(0, TAU), v = rnd(80, 340);
        parts.push({ x: ball.x, y: ball.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, l: rnd(.6, 1.2), m: 1.2, c: CS_COL[i % 4], s: rnd(3, 6) });
      }
      if (!chal) { d.best = Math.max(d.best, score); api.submit(score); }
      sv.save();
    }

    function finish(ok) {
      run.done = true;
      over = { ok, score, time: run.time, rec: false };
      if (chal) {
        const cur = d.chal[chal.id];
        if (chal.kind === 'time' && ok) { if (cur == null || run.time < cur) { d.chal[chal.id] = run.time; over.rec = true; } }
        if (chal.kind === 'blitz') { if (cur == null || score > cur) { d.chal[chal.id] = score; over.rec = true; } }
      } else if (score >= d.best && score > 0) over.rec = true;
      sv.save();
      mode = 'over';
    }

    function tap() {
      if (mode !== 'play' || ball.dead || run.done) return;
      if (!run.started) run.started = true;
      ball.vy = -V; snd.tap();
    }

    function update(dt) {
      tm += dt;
      if (mode === 'play' || mode === 'over') {
        if (!ball.dead && !run.done) {
          const n = Math.ceil(dt / .008);
          for (let s = 0; s < n; s++) {
            const h = dt / n;
            if (run.started) {
              ball.vy = Math.min(760, ball.vy + G * h); ball.y += ball.vy * h;
              run.time += h;
            } else ball.y = 520 + Math.sin(tm * 4) * 5;
            for (const o of obs) o.step(h);
            if (o_hit()) { die(); break; }
          }
          camT = Math.min(camT, ball.y - H * .42);
          cam += (camT - cam) * Math.min(1, dt * 10);
          if (ball.y > cam + H + 14) die();
          if (chal && chal.kind === 'blitz' && run.started) {
            run.left = Math.max(0, 60 - run.time);
            if (run.left <= 0 && !ball.dead) { snd.win(); finish(true); }
          }
          for (const it of items) {
            if (!it.on) continue;
            const r = it.k === 's' ? 20 : 20;
            if (Math.hypot(it.x - ball.x, it.y - ball.y) < r) {
              it.on = false;
              if (it.k === 's') {
                score++; d.stars++; snd.star(); api.score(score);
                for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; parts.push({ x: it.x, y: it.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, l: .4, m: .4, c: '#fff', s: 3 }); }
                if (chal && chal.goal && score >= chal.goal) { snd.win(); finish(true); }
              } else {
                let nc = ball.c; while (nc === ball.c) nc = rndi(0, 3);
                ball.c = nc; snd.sw();
                for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; parts.push({ x: it.x, y: it.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, l: .5, m: .5, c: CS_COL[i & 3], s: 4 }); }
              }
            }
          }
          while (nextY > cam - H * 1.6) spawn();
          obs = obs.filter(o => o.bot() < cam + H + 300);
          items = items.filter(i => i.y < cam + H + 300);
        } else if (ball.dead) {
          run.deadT += dt;
          if (run.deadT > 1 && !run.done) finish(false);
        }
        if (run.done) run.overT += dt;
        parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 900 * dt; p.l -= dt; });
        parts = parts.filter(p => p.l > 0);
      }
    }
    const o_hit = () => { for (const o of obs) { if (Math.abs(o.y - ball.y) < o.h / 2 + 90 && o.hit(ball)) return true; } return false; };

    function star(px, py, r, rot) {
      x.beginPath();
      for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); }
      x.closePath(); x.fill();
    }

    function drawField() {
      x.fillStyle = CS_BG; x.fillRect(0, 0, W, H);
      x.save(); x.translate(0, -cam);
      for (const o of obs) if (o.y + o.h / 2 > cam - 40 && o.y - o.h / 2 < cam + H + 40) o.draw(x);
      for (const it of items) {
        if (!it.on || it.y < cam - 30 || it.y > cam + H + 30) continue;
        if (it.k === 's') {
          const pl = 1 + Math.sin(tm * 5) * .06;
          x.fillStyle = '#fff'; star(it.x, it.y, 13 * pl, tm * .6);
        } else {
          const r = 13;
          for (let i = 0; i < 4; i++) {
            x.fillStyle = CS_COL[i]; x.beginPath(); x.moveTo(it.x, it.y);
            x.arc(it.x, it.y, r, tm * 2 + i * TAU / 4, tm * 2 + (i + 1) * TAU / 4); x.closePath(); x.fill();
          }
        }
      }
      for (const p of parts) {
        x.globalAlpha = clamp(p.l / p.m, 0, 1); x.fillStyle = p.c;
        x.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
      }
      x.globalAlpha = 1;
      if (!ball.dead) csBall(x, ball.x, ball.y, ball.r, CS_COL[ball.c], d.skin, tm);
      x.restore();
    }

    function drawHud() {
      x.textBaseline = 'top';
      x.font = '800 46px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'left';
      x.fillStyle = 'rgba(255,255,255,.95)';
      x.fillText(String(score), 18, 12);
      if (chal && chal.goal) { x.font = '700 15px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText('GOAL ' + chal.goal + '   ' + run.time.toFixed(1) + 's', 20, 62); }
      if (chal && chal.kind === 'blitz') { x.font = '700 15px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText('TIME ' + Math.ceil(run.left == null ? 60 : run.left) + 's', 20, 62); }
      btnPause();
      if (!run.started && !ball.dead) {
        x.textAlign = 'center'; x.font = '700 18px "Segoe UI", system-ui, sans-serif';
        x.fillStyle = `rgba(255,255,255,${.5 + .4 * Math.sin(tm * 4)})`;
        x.fillText('TAP TO JUMP', W / 2, 560);
        x.font = '600 13px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.4)';
        x.fillText('Pass through your own colour only', W / 2, 586);
      }
    }
    function btnPause() {
      const bx = W - 44, by = 14;
      x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(bx + 15, by + 15, 17, 0, TAU); x.fill();
      x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(bx + 9, by + 8, 4, 14); x.fillRect(bx + 17, by + 8, 4, 14);
      ui.add(bx - 4, by - 4, 38, 38, pauseKey);
    }

    function pill(bx, by, bw, bh, label, fn, o = {}) {
      const over = hover.x >= bx && hover.x <= bx + bw && hover.y >= by && hover.y <= by + bh;
      x.fillStyle = o.fill || (over ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.1)');
      x.beginPath(); x.roundRect(bx, by, bw, bh, bh / 2); x.fill();
      if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = 2; x.stroke(); }
      x.fillStyle = o.txt || '#fff'; x.font = `800 ${o.fs || 16}px "Segoe UI", system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(label, bx + bw / 2, by + bh / 2 + 1);
      ui.add(bx, by, bw, bh, () => { snd.ui(); fn(); });
    }

    function logo(cx, cy, s) {
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `900 ${54 * s}px "Segoe UI", system-ui, sans-serif`;
      const word = (t, y) => {
        const ws = [...t].map(ch => x.measureText(ch).width + 2), tot = ws.reduce((m, v) => m + v, 0);
        let px = cx - tot / 2;
        for (let i = 0; i < t.length; i++) { x.fillStyle = CS_COL[(i + Math.floor(tm * 1.5)) % 4]; x.fillText(t[i], px + ws[i] / 2, y + Math.sin(tm * 3 + i) * 3); px += ws[i]; }
      };
      word('COLOR', cy); word('SWITCH', cy + 58 * s);
    }

    function drawHome() {
      x.fillStyle = CS_BG; x.fillRect(0, 0, W, H);
      logo(W / 2, 120, 1);
      const cy = 330;
      csRingDraw(x, W / 2, cy, 56, 12, tm * 1.6, [0, 1, 2, 3]);
      csBall(x, W / 2, cy + Math.sin(tm * 3) * 14, 12, CS_COL[Math.floor(tm * .7) % 4], d.skin, tm);
      const pl = 1 + Math.sin(tm * 4) * .04;
      x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, 480, 46 * pl, 0, TAU); x.fill();
      x.fillStyle = CS_BG; x.beginPath(); x.moveTo(W / 2 - 13, 480 - 22); x.lineTo(W / 2 + 24, 480); x.lineTo(W / 2 - 13, 480 + 22); x.closePath(); x.fill();
      ui.add(W / 2 - 50, 430, 100, 100, () => { snd.ui(); begin(null); });
      pill(30, 556, 150, 40, 'CHALLENGES', () => { mode = 'chal'; });
      pill(190, 556, 140, 40, 'BALLS', () => { mode = 'skins'; });
      x.textAlign = 'left'; x.textBaseline = 'top'; x.font = '700 14px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.55)';
      x.fillText('BEST', 18, 16);
      x.font = '800 30px "Segoe UI", system-ui, sans-serif'; x.fillStyle = '#fff'; x.fillText(String(d.best), 18, 32);
      x.textAlign = 'right'; x.font = '800 22px "Segoe UI", system-ui, sans-serif'; x.fillText(String(d.stars), W - 40, 22);
      x.fillStyle = '#fff'; star(W - 24, 36, 12, 0);
      x.textAlign = 'center'; x.font = '600 12px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.4)';
      x.fillText('Tap, click or press Space to jump', W / 2, 612);
    }

    function drawChal() {
      x.fillStyle = CS_BG; x.fillRect(0, 0, W, H);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 28px "Segoe UI", system-ui, sans-serif'; x.fillStyle = '#fff';
      x.fillText('CHALLENGES', W / 2, 44);
      CS_CHAL.forEach((c, i) => {
        const by = 84 + i * 96, bx = 20, bw = W - 40, bh = 84, col = CS_COL[i % 4];
        const over = hover.x >= bx && hover.x <= bx + bw && hover.y >= by && hover.y <= by + bh;
        x.fillStyle = over ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.08)';
        x.beginPath(); x.roundRect(bx, by, bw, bh, 14); x.fill();
        x.fillStyle = col; x.beginPath(); x.roundRect(bx, by, 8, bh, [14, 0, 0, 14]); x.fill();
        x.textAlign = 'left'; x.textBaseline = 'top'; x.font = '800 18px "Segoe UI", system-ui, sans-serif'; x.fillStyle = '#fff'; x.fillText(c.name, bx + 24, by + 12);
        x.font = '500 12.5px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText(c.desc, bx + 24, by + 38);
        const b = d.chal[c.id];
        x.font = '700 13px "Segoe UI", system-ui, sans-serif'; x.fillStyle = b != null ? col : 'rgba(255,255,255,.35)';
        x.fillText(b == null ? 'NOT COMPLETED' : c.kind === 'blitz' ? 'BEST ' + b + ' STARS' : 'BEST TIME ' + b.toFixed(1) + 's', bx + 24, by + 60);
        if (b != null && c.kind === 'time') { x.fillStyle = col; x.beginPath(); x.arc(bx + bw - 28, by + 42, 14, 0, TAU); x.fill(); x.strokeStyle = CS_BG; x.lineWidth = 3; x.beginPath(); x.moveTo(bx + bw - 35, by + 42); x.lineTo(bx + bw - 29, by + 48); x.lineTo(bx + bw - 21, by + 36); x.stroke(); }
        ui.add(bx, by, bw, bh, () => { snd.ui(); begin(c); });
      });
      pill(W / 2 - 60, 578, 120, 40, 'BACK', () => { mode = 'home'; });
    }

    function drawSkins() {
      x.fillStyle = CS_BG; x.fillRect(0, 0, W, H);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 28px "Segoe UI", system-ui, sans-serif'; x.fillStyle = '#fff';
      x.fillText('BALLS', W / 2, 44);
      x.font = '800 18px "Segoe UI", system-ui, sans-serif'; x.fillText(d.stars, W / 2 - 4, 84);
      x.fillStyle = '#fff'; star(W / 2 + 18 + String(d.stars).length * 5, 84, 9, 0);
      CS_SKINS.forEach((s, i) => {
        const bx = 24 + (i % 2) * 160, by = 118 + Math.floor(i / 2) * 140, bw = 152, bh = 128, own = d.own.includes(i), eq = d.skin === i;
        x.fillStyle = eq ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.08)'; x.beginPath(); x.roundRect(bx, by, bw, bh, 14); x.fill();
        if (eq) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); }
        csBall(x, bx + bw / 2, by + 40, 24, CS_COL[Math.floor(tm * .8 + i) % 4], i, tm);
        x.font = '700 13px "Segoe UI", system-ui, sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'center'; x.fillText(s.n, bx + bw / 2, by + 82);
        const can = own || d.stars >= s.p;
        x.fillStyle = eq ? '#3ddc84' : can ? '#fff' : 'rgba(255,255,255,.18)';
        x.beginPath(); x.roundRect(bx + 24, by + 94, bw - 48, 26, 13); x.fill();
        x.fillStyle = can ? '#222' : 'rgba(255,255,255,.6)'; x.font = '800 13px "Segoe UI", system-ui, sans-serif';
        x.fillText(eq ? 'SELECTED' : own ? 'USE' : s.p + ' STARS', bx + bw / 2, by + 108);
        ui.add(bx, by, bw, bh, () => {
          snd.ui();
          if (own) d.skin = i;
          else if (d.stars >= s.p) { d.stars -= s.p; d.own.push(i); d.skin = i; snd.star(); }
          sv.save();
        });
      });
      pill(W / 2 - 60, 578, 120, 40, 'BACK', () => { mode = 'home'; });
    }

    function drawOver() {
      const e = ease(clamp(run.overT * 3, 0, 1));
      x.fillStyle = `rgba(20,20,20,${.9 * e})`; x.fillRect(0, 0, W, H);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.globalAlpha = e;
      const cy = 190;
      if (chal) {
        x.font = '900 24px "Segoe UI", system-ui, sans-serif'; x.fillStyle = over.ok ? '#3ddc84' : '#ff5a5a';
        x.fillText(chal.kind === 'blitz' ? 'TIME UP' : over.ok ? 'CHALLENGE COMPLETE' : 'CHALLENGE FAILED', W / 2, 90);
        x.font = '700 15px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText(chal.name, W / 2, 118);
      } else {
        x.font = '800 15px "Segoe UI", system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.55)'; x.fillText('SCORE', W / 2, 98);
      }
      x.font = '900 96px "Segoe UI", system-ui, sans-serif'; x.fillStyle = '#fff'; x.fillText(String(over.score), W / 2, cy + 30);
      x.font = '700 16px "Segoe UI", system-ui, sans-serif';
      if (chal && chal.kind === 'time') { x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('TIME ' + over.time.toFixed(1) + 's' + (d.chal[chal.id] != null ? '   BEST ' + d.chal[chal.id].toFixed(1) + 's' : ''), W / 2, cy + 98); }
      else if (chal) { x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('BEST ' + (d.chal[chal.id] || 0), W / 2, cy + 98); }
      else { x.fillStyle = over.rec ? '#FAE100' : 'rgba(255,255,255,.7)'; x.fillText(over.rec ? 'NEW BEST!' : 'BEST ' + d.best, W / 2, cy + 98); }
      x.fillStyle = 'rgba(255,255,255,.55)'; x.font = '700 14px "Segoe UI", system-ui, sans-serif';
      x.fillText('TOTAL STARS ' + d.stars, W / 2, cy + 128);
      x.beginPath(); x.fillStyle = '#fff'; x.arc(W / 2, 430, 40, 0, TAU); x.fill();
      x.strokeStyle = CS_BG; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(W / 2, 430, 15, -.5, TAU - 1.1); x.stroke();
      x.fillStyle = CS_BG; x.beginPath(); x.moveTo(W / 2 + 6, 430 - 22); x.lineTo(W / 2 + 22, 430 - 10); x.lineTo(W / 2 + 4, 430 - 4); x.closePath(); x.fill();
      ui.add(W / 2 - 44, 386, 88, 88, () => { snd.ui(); begin(chal); });
      pill(W / 2 - 130, 520, 120, 40, chal ? 'LIST' : 'HOME', () => { mode = chal ? 'chal' : 'home'; });
      pill(W / 2 + 10, 520, 120, 40, 'BALLS', () => { mode = 'skins'; });
      x.globalAlpha = 1;
    }

    function draw() {
      ui.begin();
      if (mode === 'home') drawHome();
      else if (mode === 'chal') drawChal();
      else if (mode === 'skins') drawSkins();
      else {
        drawField();
        if (mode === 'play') drawHud(); else drawOver();
      }
    }

    api.on(window, 'keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
        if (e.repeat) { e.preventDefault(); return; }
        e.preventDefault();
        if (mode === 'play') tap();
        else if (mode === 'home') begin(null);
        else if (mode === 'over' && run.overT > .5) begin(chal);
      } else if (e.code === 'KeyR' && (mode === 'play' || mode === 'over')) begin(chal);
    });
    pointers(api, view, {
      down(p) {
        hover.x = p.x; hover.y = p.y;
        if (mode === 'play') { if (p.x > W - 52 && p.y < 48) { ui.hit(p.x, p.y); } else tap(); }
        else ui.hit(p.x, p.y);
      },
      move(p) { hover.x = p.x; hover.y = p.y; }
    });
    api.on(cv, 'pointerleave', () => { hover.x = -1; hover.y = -1; });
    begin(null); mode = 'home';
    api.loop(dt => { update(dt); draw(); });
  }

  Ameplay.register({
    id: 'color-switch',
    title: 'Color Switch',
    category: 'Arcade',
    tint: '#900DFF',
    blurb: 'Tap to bounce the ball through spinning obstacles. You can only pass through your own colour, so watch the colour switchers.',
    help: '<kbd>Space</kbd> / click / tap to jump',
    better: 'high',
    width: 460,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"><path d="M32 12a20 20 0 0 1 20 20"/><path d="M52 32a20 20 0 0 1-20 20" opacity=".7"/><path d="M32 52a20 20 0 0 1-20-20" opacity=".5"/><path d="M12 32a20 20 0 0 1 20-20" opacity=".85"/><circle cx="32" cy="32" r="5" fill="currentColor"/></svg>',
    css: `.gm-color-switch .g-canvas{background:#282828;border-radius:10px;cursor:pointer}`,
    mount: mountColor
  });
})();
