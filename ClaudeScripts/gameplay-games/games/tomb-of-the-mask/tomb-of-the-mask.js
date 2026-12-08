(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rndi = (a, b) => Math.floor(rnd(a, b + 1));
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
  const fmtN = n => n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(Math.floor(n));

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

  function sprite(rows, pal) {
    const h = rows.length, w = rows[0].length, c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = rows[j][i], col = pal[k];
      if (col) { x.fillStyle = col; x.fillRect(i, j, 1, 1); }
    }
    return c;
  }

  function pauseKey() {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
  }

  const GLY = {
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111',
    4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111',
    9: '111101111001111', '-': '000000111000000', '.': '000000000000010', ':': '000010000010000', '!': '010010010000010',
    '/': '001001010100100', '+': '000010111010000', x: '000101010101000', '?': '111001010000010', '<': '001010100010001',
    '>': '100010001010100'
  };
  const tmW = (s, n) => String(s).length * 4 * n - n;
  function ptext(x, str, px, py, n, col, al, sh) {
    str = String(str).toUpperCase();
    const w = tmW(str, n);
    const x0 = al === 'c' ? px - w / 2 : al === 'r' ? px - w : px;
    for (let pass = sh ? 0 : 1; pass < 2; pass++) {
      let cx = x0 + (pass === 0 ? Math.max(1, n >> 1) : 0);
      const oy = py + (pass === 0 ? Math.max(1, n >> 1) : 0);
      x.fillStyle = pass === 0 ? sh : col;
      for (const ch of str) {
        const g = GLY[ch];
        if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') x.fillRect(Math.round(cx + (i % 3) * n), Math.round(oy + ((i / 3) | 0) * n), n, n);
        cx += 4 * n;
      }
    }
  }
  let x = null;

  const TM_PALS = [
    { e1: '#ffe600', e2: '#a89700', e3: '#4d4400', wall: '#100c03', w2: '#1a1506', fl: '#020106', dot: '#ffd23f', acc: '#ffe600', glow: '255,230,0' },
    { e1: '#3ff0ff', e2: '#238e99', e3: '#0f4048', wall: '#030e14', w2: '#07171f', fl: '#020106', dot: '#a3f7ff', acc: '#3ff0ff', glow: '63,240,255' },
    { e1: '#ff4ccf', e2: '#9e2f80', e3: '#4a173d', wall: '#12050f', w2: '#1c0a17', fl: '#020106', dot: '#ffa6ec', acc: '#ff4ccf', glow: '255,76,207' },
    { e1: '#ff8a1f', e2: '#a85512', e3: '#4f2808', wall: '#130a03', w2: '#1d1005', fl: '#020106', dot: '#ffc27a', acc: '#ff8a1f', glow: '255,138,31' }
  ];
  const TM_SKINS = [
    { n: 'CLASSIC', y: '#ffd21f', d: '#d98a14', r: '#ff4b2b', p: 0 },
    { n: 'CRIMSON', y: '#ff5a4d', d: '#b3262f', r: '#ffd21f', p: 120 },
    { n: 'AZURE', y: '#4cc3ff', d: '#2a73c9', r: '#ffffff', p: 240 },
    { n: 'JADE', y: '#4be08a', d: '#208550', r: '#ffd21f', p: 360 },
    { n: 'ROYAL', y: '#b36bff', d: '#6633c4', r: '#ffd21f', p: 500 },
    { n: 'GHOST', y: '#f2f2ff', d: '#9fa0c2', r: '#ff4bd6', p: 700 }
  ];
  const MASK_ROWS = [
    '...oooooo...',
    '..oyyyyyyo..',
    '.oyyyyyyyyo.',
    'oyrrrrrrrryo',
    'oyyyyyyyyyyo',
    'oywwyyyywwyo',
    'oywkyyyykwyo',
    'oyyyyyyyyyyo',
    'oyykkkkkkyyo',
    '.oyyyyyyyyo.',
    '.odyyyyyydo.',
    '..oooooooo..'
  ];
  const tmMask = {};
  const maskSpr = i => tmMask[i] || (tmMask[i] = sprite(MASK_ROWS, { o: '#2a1600', y: TM_SKINS[i].y, d: TM_SKINS[i].d, r: TM_SKINS[i].r, w: '#ffffff', k: '#1a0e00' }));
  const TM_SP = {
    coin: sprite(['..oooo..', '.oyyyyo.', 'oyyhhyyo', 'oyhyyyyo', 'oyhyyyyo', 'oyyyyyyo', '.oyyyyo.', '..oooo..'], { o: '#a86a00', y: '#ffcc1a', h: '#fff3a0' }),
    star: sprite(['.....o.....', '....oyo....', '....oyo....', '...oyyyo...', 'ooooyyyoooo', 'oyyyyhyyyyo', '.oyyyhyyyo.', '..oyyyyyo..', '..oyyyyyo..', '.oyyyoyyyo.', '.oyyo.oyyo.', '..oo...oo..'], { o: '#b87800', y: '#ffe84a', h: '#ffffff' }),
    sh: sprite(['.ooooooooo.', 'obbbbwbbbbo', 'obbbwbbbbbo', 'obbbwbbbbbo', 'obbbbbbbbbo', '.obbbbbbbo.', '..obbbbbo..', '...obbbo...', '....obo....', '.....o.....'], { o: '#0b3d91', b: '#3b8cff', w: '#cfe6ff' }),
    mg: sprite(['sss.....sss', 'sss.....sss', 'rrr.....rrr', 'rrr.....rrr', 'rrr.....rrr', 'rrrr...rrrr', '.rrrr.rrrr.', '..rrrrrrr..', '...rrrrr...'], { r: '#ff3b3b', s: '#e8e8ff' }),
    fz: sprite(['.....c.....', '..c..c..c..', '...c.c.c...', '....ccc....', 'ccccccccccc', '....ccc....', '...c.c.c...', '..c..c..c..', '.....c.....'], { c: '#7ff3ff' }),
    spike: sprite(['..s...s..', '..s...s..', '.sss.sss.', '.sss.sss.', 'sssssssss', 'ddddddddd'], { s: '#eef0ff', d: '#6b6e9a' }),
    batA: sprite(['p.........p', 'pp..p.p..pp', 'ppppppppppp', '.ppppppppp.', '..peppepp..', '...p...p...'], { p: '#8a35d6', e: '#ff4040' }),
    batB: sprite(['...p...p...', '..ppppppp..', '.ppeppppepp', 'ppppppppppp', 'pp..ppp..pp', 'p....p....p'], { p: '#8a35d6', e: '#ff4040' })
  };
  const TM_LV = 40;

  function tmSolve(g, w, h, sx, bad) {
    const DXs = [0, 1, 0, -1], DYs = [-1, 0, 1, 0];
    const seen = new Uint8Array(w * h), pass = new Uint8Array(w * h), st = [(h - 1) * w + sx];
    seen[st[0]] = 1; pass[st[0]] = 1;
    let ok = false;
    while (st.length) {
      const p = st.pop(), px = p % w, py = (p / w) | 0;
      for (let d = 0; d < 4; d++) {
        let cx = px, cy = py, dead = false, moved = 0;
        const trail = [];
        for (;;) {
          const nx = cx + DXs[d], ny = cy + DYs[d];
          if (ny < 0) { if (cy === 0 && g[cx]) ok = true; break; }
          if (nx < 0 || nx >= w || ny >= h || !g[ny * w + nx]) break;
          cx = nx; cy = ny; moved++;
          if (bad && bad[cy * w + cx]) { dead = true; break; }
          trail.push(cy * w + cx);
        }
        if (dead || !moved) continue;
        for (const t of trail) pass[t] = 1;
        const e = cy * w + cx;
        if (cy > 0 && !seen[e]) { seen[e] = 1; st.push(e); }
      }
    }
    return { ok, seen, pass };
  }

  function tmPath(rng, w, h, sx) {
    const g = new Uint8Array(w * h);
    let cx = sx, cy = h - 1, horiz = true, first = true, guard = 0, ex = -1;
    g[cy * w + cx] = 1;
    let bad = false;
    const carve = (dx, dy, len) => {
      for (let i = 0; i < len; i++) {
        const px = cx, py = cy;
        cx += dx; cy += dy;
        if (cx < 1 || cx > w - 2 || cy < 0) { bad = true; return; }
        if (!g[cy * w + cx] && cy > 0) {
          for (let q = 0; q < 4; q++) {
            const ax = cx + [0, 1, 0, -1][q], ay = cy + [-1, 0, 1, 0][q];
            if (ax === px && ay === py) continue;
            if (ay >= 0 && ay < h && g[ay * w + ax]) bad = true;
          }
        }
        g[cy * w + cx] = 1;
      }
    };
    while (guard++ < 70) {
      if (horiz) {
        let nx = cx, tries = 0;
        while ((Math.abs(nx - cx) < 2 || (first && nx === sx)) && tries++ < 30) nx = 1 + Math.floor(rng() * (w - 2));
        if (nx === cx) return null;
        carve(Math.sign(nx - cx), 0, Math.abs(nx - cx));
        first = false;
      } else {
        if (cy <= 4) { carve(0, -1, cy); ex = cx; break; }
        if (rng() < .2 && cy + 2 <= h - 3) {
          const d = 1 + Math.floor(rng() * Math.min(3, h - 3 - cy));
          carve(0, 1, d);
        } else {
          let up = 2 + Math.floor(rng() * 4);
          up = Math.min(up, cy - 2);
          if (up < 1) { carve(0, -1, cy); ex = cx; break; }
          carve(0, -1, up);
        }
      }
      horiz = !horiz;
    }
    if (ex < 0 || bad) return null;
    return { g, ex };
  }

  function tmZig(w, h, sx) {
    const g = new Uint8Array(w * h);
    let side = sx <= (w >> 1) ? w - 2 : 1, y = h - 1;
    for (let i = 1; i < w - 1; i++) g[y * w + i] = 1;
    while (y > 1) {
      g[(y - 1) * w + side] = 1; g[(y - 2) * w + side] = 1;
      y -= 2;
      for (let i = 1; i < w - 1; i++) g[y * w + i] = 1;
      side = side === 1 ? w - 2 : 1;
    }
    g[side] = 1;
    return { g, ex: side };
  }

  function tmBranches(rng, g, w, h, sx, count) {
    const DXs = [0, 1, 0, -1], DYs = [-1, 0, 1, 0];
    for (let k = 0; k < count; k++) {
      for (let tries = 0; tries < 24; tries++) {
        const open = [];
        for (let i = w; i < w * h; i++) if (g[i]) open.push(i);
        const o = open[Math.floor(rng() * open.length)], ox = o % w, oy = (o / w) | 0, d = Math.floor(rng() * 4);
        const len = 2 + Math.floor(rng() * 4), cells = [];
        for (let i = 1; i <= len; i++) {
          const nx = ox + DXs[d] * i, ny = oy + DYs[d] * i;
          if (nx < 1 || nx > w - 2 || ny < 1 || ny > h - 1 || g[ny * w + nx]) break;
          if (ny === h - 2 && nx === sx) break;
          let busy = 0;
          for (let q = 0; q < 4; q++) {
            const ax = nx + DXs[q], ay = ny + DYs[q];
            if (ax < 0 || ay < 0 || ax >= w || ay >= h) continue;
            if (g[ay * w + ax] && !(ax === ox + DXs[d] * (i - 1) && ay === oy + DYs[d] * (i - 1))) busy++;
          }
          if (busy > 0) break;
          cells.push(ny * w + nx);
        }
        if (cells.length < 2) continue;
        const g2 = g.slice();
        for (const c of cells) g2[c] = 1;
        if (!tmSolve(g2, w, h, sx, null).ok) continue;
        for (const c of cells) g[c] = 1;
        break;
      }
    }
  }

  function tmBake(ch, pal) {
    const C = 11, w = C * 8, mt = ch.mt, h = (ch.h + ch.mt + ch.mb) * 8, cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d'), id = c.createImageData(w, h), d = id.data, op = new Uint8Array(w * h);
    for (let ty = 0; ty < ch.h; ty++) for (let tx = 0; tx < C; tx++) if (ch.g[ty * C + tx]) {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) op[((ty + mt) * 8 + j) * w + tx * 8 + i] = 1;
    }
    const e1 = hexRgb(pal.e1), e2 = hexRgb(pal.e2), e3 = hexRgb(pal.e3), wl = hexRgb(pal.wall), w2 = hexRgb(pal.w2), fl = hexRgb(pal.fl), fe = hexRgb(mix(pal.fl, pal.e3, .35)), br = hexRgb(mix(pal.wall, '#000000', .45));
    const rng = mulberry(ch.seed);
    const isOp = (px, py) => px >= 0 && px < w && op[clamp(py, 0, h - 1) * w + px] === 1;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const i = (py * w + px) * 4;
      let col;
      if (op[py * w + px]) {
        const edge = !isOp(px - 1, py) || !isOp(px + 1, py) || !isOp(px, py - 1) || !isOp(px, py + 1);
        col = edge ? fe : fl;
        if (!edge && rng() < .02) col = fe;
      } else {
        let dm = 9;
        for (let r = 1; r <= 3 && dm === 9; r++) {
          for (let j = -r; j <= r && dm === 9; j++) for (let k = -r; k <= r; k++) {
            if (Math.max(Math.abs(j), Math.abs(k)) !== r) continue;
            if (isOp(px + k, py + j)) { dm = r; break; }
          }
        }
        if (dm === 1) col = e1; else if (dm === 2) col = e2; else if (dm === 3) col = e3;
        else {
          col = ((px + (py >> 2 & 1) * 4) % 8 === 0 || py % 4 === 0) ? br : wl;
          if (rng() < .06) col = w2;
        }
      }
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
    c.putImageData(id, 0, 0);
    const glyphs = [['.#.', '###', '.#.'], ['###', '#.#', '###'], ['#.#', '.#.', '#.#'], ['##.', '.#.', '.##']];
    c.fillStyle = pal.e3;
    for (let ty = 1; ty < ch.h - 1; ty++) for (let tx = 1; tx < C - 1; tx++) {
      let all = true;
      for (let j = -1; j <= 1 && all; j++) for (let k = -1; k <= 1; k++) if (ch.g[(ty + j) * C + tx + k]) { all = false; break; }
      if (!all || rng() > .22) continue;
      const gl = glyphs[Math.floor(rng() * 4)];
      for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) if (gl[j][k] === '#') c.fillRect(tx * 8 + 2 + k, (ty + mt) * 8 + 2 + j, 1, 1);
    }
    return cv;
  }

  function tmParams(lv, k, end) {
    const dd = end ? Math.min(40, 2 + k * 2.6) : lv;
    return {
      h: 16, dd,
      branches: 5 + Math.floor(dd / 8),
      spikes: dd < 2 ? 0 : Math.min(8, 1 + Math.floor(dd / 5)),
      bats: dd < 5 ? 0 : Math.min(3, 1 + Math.floor((dd - 5) / 9)),
      fish: dd < 12 ? 0 : Math.min(2, 1 + Math.floor((dd - 12) / 12)),
      coins: 3 + (end ? 2 : 0),
      pu: end ? .55 : (dd >= 3 ? .5 : 0)
    };
  }
  const tmPalFor = (lv, k, end) => TM_PALS[end ? Math.floor(k / 5) % 4 : Math.min(3, Math.floor((lv - 1) / 10))];
  const tmChunksFor = lv => Math.min(8, 2 + Math.floor((lv - 1) / 5));

  function tmChunk(wd, k) {
    const C = 11, rng = wd.rng, o = tmParams(wd.lv, k, wd.end), h = o.h;
    const sx = k === 0 ? 5 : wd.chunks[k - 1].ex, start = (h - 1) * C + sx;
    let res = null;
    for (let a = 0; a < 80 && !res; a++) {
      const r = tmPath(rng, C, h, sx);
      if (r && tmSolve(r.g, C, h, sx, null).ok) res = r;
    }
    if (!res) res = tmZig(C, h, sx);
    const g = res.g;
    tmBranches(rng, g, C, h, sx, o.branches);
    const bad = new Uint8Array(C * h), openL = [];
    for (let i = C; i < C * h; i++) if (g[i] && i !== start) openL.push(i);
    for (let n = 0; n < o.spikes; n++) {
      for (let t = 0; t < 14; t++) {
        const i = openL[Math.floor(rng() * openL.length)], ix = i % C, iy = (i / C) | 0;
        if (bad[i] || iy >= h - 2 && Math.abs(ix - sx) <= 1 || iy < 2) continue;
        bad[i] = 1;
        if (!tmSolve(g, C, h, sx, bad).ok) bad[i] = 0; else break;
      }
    }
    const sol = tmSolve(g, C, h, sx, bad), items = new Map(), cand = [];
    const nb = i => { let n = 0; const x0 = i % C, y0 = (i / C) | 0; [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([a, b]) => { if (y0 + b >= 0 && g[(y0 + b) * C + x0 + a]) n++; }); return n; };
    const dead = [], other = [];
    for (let i = C; i < C * h; i++) if (g[i] && i !== start && sol.pass[i] && !bad[i]) (nb(i) === 1 ? dead : other).push(i);
    const take = (n, pool2) => {
      const out = [];
      for (let a = 0; a < n; a++) {
        const L = dead.length && (rng() < .75 || !other.length) ? dead : other;
        if (!L.length) break;
        const idx = Math.floor(rng() * L.length);
        out.push(L.splice(idx, 1)[0]);
      }
      return out;
    };
    const dots = [];
    for (let i = C; i < C * h; i++) if (g[i] && i !== start) {
      if (bad[i]) {
        const ix = i % C, iy = (i / C) | 0, dirs = [2, 0, 3, 1].sort(() => rng() - .5);
        let ow = 2;
        for (const dr of dirs) { const nx = ix + [0, 1, 0, -1][dr], ny = iy + [-1, 0, 1, 0][dr]; if (ny >= 0 && !g[ny * C + nx]) { ow = dr; break; } }
        items.set(i, { t: 'sp', o: ow });
      } else if (sol.pass[i]) { items.set(i, { t: 'd' }); dots.push(i); }
    }
    let starN = 0;
    if (!wd.end) {
      const nCh = wd.nCh;
      for (let s = 0; s < 3; s++) if (Math.min(nCh - 1, Math.floor((s + .5) * nCh / 3)) === k) starN++;
      if (nCh === 2) starN = k === 0 ? 1 : 2;
    }
    take(starN).forEach(i => items.set(i, { t: 's' }));
    take(o.coins).forEach(i => items.set(i, { t: 'c' }));
    if (rng() < o.pu) take(1).forEach(i => items.set(i, { t: pick(['sh', 'mg', 'fz']) }));
    const bats = [], fish = [], cells = [...sol.seen].map((v, i) => v ? i : -1).filter(i => i >= 0 && i !== start);
    for (let n = 0; n < o.bats; n++) {
      for (let t = 0; t < 20; t++) {
        const i = cells[Math.floor(rng() * cells.length)], ix = i % C, iy = (i / C) | 0;
        if (iy < 2 || (k === 0 && iy >= h - 2)) continue;
        const ver = rng() < .3, dx = ver ? 0 : 1, dy = ver ? 1 : 0;
        let a = 0, b = 0;
        while (g[(iy - dy * (a + 1)) * C + ix - dx * (a + 1)] && !bad[(iy - dy * (a + 1)) * C + ix - dx * (a + 1)] && iy - dy * (a + 1) >= 1) a++;
        while (g[(iy + dy * (b + 1)) * C + ix + dx * (b + 1)] && !bad[(iy + dy * (b + 1)) * C + ix + dx * (b + 1)] && iy + dy * (b + 1) < h) b++;
        if (a + b < 3) continue;
        bats.push({ ver, r: iy - k * h, c: ix, a: ver ? iy - a - k * h : ix - a, b: ver ? iy + b - k * h : ix + b, pos: (ver ? iy - k * h : ix) + .0, v: 2.6 + Math.min(1.6, o.dd * .04), s: rng() < .5 ? 1 : -1, ph: rng() * 6 });
        break;
      }
    }
    for (let n = 0; n < o.fish; n++) {
      for (let t = 0; t < 20; t++) {
        const i = cells[Math.floor(rng() * cells.length)], ix = i % C, iy = (i / C) | 0;
        if (iy < 2 || bad[i] || items.has(i) && items.get(i).t !== 'd' || (k === 0 && iy >= h - 2)) continue;
        items.delete(i);
        fish.push({ c: ix, r: iy - k * h, ph: rng() * 3.2 });
        break;
      }
    }
    if (!wd.end && k === wd.nCh - 1) items.set(res.ex, { t: 'x' });
    const ch = { k, h, mt: !wd.end && k === wd.nCh - 1 ? 1 : 0, mb: k === 0 ? 1 : 0, g, ex: res.ex, sx, items, bats, fish, dots: dots.length, seed: Math.floor(rng() * 1e9), pal: tmPalFor(wd.lv, k, wd.end), water: o.fish > 0 };
    ch.art = tmBake(ch, ch.pal);
    wd.chunks[k] = ch;
    bats.forEach(b => wd.bats.push(b));
    fish.forEach(f => wd.fish.push(f));
    wd.total += dots.length;
    return ch;
  }

  function tmWorld(lv, end) {
    const wd = { lv, end, chunks: [], nCh: end ? 99 : tmChunksFor(lv), rng: mulberry(end ? Math.floor(Math.random() * 1e9) : lv * 7919 + 13), bats: [], fish: [], total: 0 };
    tmChunk(wd, 0); tmChunk(wd, 1);
    if (!end) for (let k = 2; k < wd.nCh; k++) tmChunk(wd, k);
    return wd;
  }

  function mountTomb(root, api) {
    const W = 440, H = 720, T = 40, C = 11, CH = 16;
    const view = api.canvas(W, H), cv = view.canvas;
    x = view.ctx;
    const au = makeAudio(api), ui = hits();
    const sv = store(api, { coins: 0, stars: {}, mask: 0, owned: [0], endless: 0, plays: 0 });
    const d = sv.d;
    sv.idx('mask', TM_SKINS, 'owned');
    const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
    let mode = 'menu', page = 0, tm = 0, shake = 0, flash = 0, hover = { x: -1, y: -1 }, cardT = 0;
    let wd = null, P = null, cam = 0, parts = [], fly = [], trail = [], lv = 1, endless = false, msg = '', lava = 0, climbed = 0;
    let st = null, backdrop = null;

    const done = () => { let n = 0; while (d.stars[n + 1] != null) n++; return n; };
    const unlocked = l => l <= done() + 1;
    const totalStars = () => Object.values(d.stars).reduce((a, b) => a + b, 0);

    const snd = {
      dash: () => { au.noise(.1, .06, 2400, 500); },
      stop: () => { au.tone(110, 60, .08, 'triangle', .16); au.noise(.05, .05, 900, 300, 'lowpass'); },
      dot: () => { au.tone(880 + Math.min(10, st.combo) * 40, 1100 + Math.min(10, st.combo) * 40, .05, 'square', .035); },
      coin: () => { au.tone(988, 988, .07, 'square', .06); au.tone(1318, 1318, .18, 'square', .06, .07); },
      star: () => { [523, 659, 784, 1046].forEach((f, i) => au.tone(f, f, .12, 'square', .06, i * .07)); },
      pu: () => { au.tone(400, 1200, .22, 'sawtooth', .06); },
      hit: () => { au.noise(.3, .22, 1800, 120); au.tone(260, 40, .35, 'sawtooth', .12); },
      shield: () => { au.tone(700, 200, .2, 'triangle', .1); },
      win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => au.tone(f, f, .16, 'square', .06, i * .09)); },
      ui: () => au.tone(660, 880, .06, 'square', .05)
    };

    const burst = (px, py, n, cols, sp, life) => {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU), v = rnd(.3, 1) * sp;
        parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.5, 1) * life, m: life, c: pick(cols), s: rndi(2, 4) });
      }
    };

    const chunkAt = r => { const k = Math.floor((CH - 1 - r) / CH); return k >= 0 && wd.chunks[k] ? wd.chunks[k] : null; };
    const isOpen = (c, r) => {
      if (c < 0 || c >= C || r > CH - 1) return false;
      const k = Math.floor((CH - 1 - r) / CH);
      if (k < 0) return false;
      if (!wd.end && k >= wd.nCh) return false;
      if (!wd.chunks[k]) { if (!wd.end || k !== wd.chunks.length) return false; tmChunk(wd, k); }
      return wd.chunks[k].g[(r + k * CH) * C + c] === 1;
    };
    const itemAt = (c, r) => {
      const ch = chunkAt(r);
      if (!ch) return null;
      const i = (r + ch.k * CH) * C + c;
      return { ch, i, it: ch.items.get(i) };
    };

    function begin(l, end) {
      lv = l; endless = end;
      wd = tmWorld(l, end);
      P = { c: 5, r: CH - 1, dir: -1, t: 0, sq: 0, buf: -1, bt: 0, face: 0, inv: 0, fx: 5.5, fy: CH - .5 };
      if (api.label) api.label(end ? 'SCORE' : 'STARS');
      st = { dots: 0, coins: 0, stars: 0, score: 0, combo: 0, comboT: 0, shield: 0, magnet: 0, freeze: 0, moved: false, dead: false, won: false, t0: 0, time: 0, deadT: 0 };
      lava = CH - 1 + 9; climbed = 0; parts = []; fly = []; trail = [];
      cam = Math.min(P.r * T - H * .58, (CH + 1) * T - H + 90);
      mode = 'play'; msg = ''; cardT = 0;
      sv.d.plays++; sv.save();
    }

    function die(why) {
      if (st.dead || st.won) return;
      st.dead = true; st.deadT = 0; snd.hit(); shake = .5; flash = 1;
      const px = P.fx * T, py = P.fy * T;
      burst(px, py, 36, [TM_SKINS[d.mask].y, TM_SKINS[d.mask].d, '#ffffff', TM_SKINS[d.mask].r], 260, 1.1);
      msg = why;
      if (endless) { d.endless = Math.max(d.endless, st.score); api.submit(st.score); }
      d.coins += st.coins; sv.save();
      if (endless && st.score > 0) api.score(st.score);
    }

    function hurt(why) {
      if (st.dead || st.won || P.inv > 0) return;
      if (st.shield > 0) { st.shield = 0; P.inv = 1.4; snd.shield(); burst((P.c + .5) * T, (P.r + .5) * T, 16, ['#3b8cff', '#cfe6ff'], 200, .6); return; }
      die(why);
    }

    function win() {
      if (st.won || st.dead) return;
      st.won = true; st.deadT = 0; snd.win();
      const prev = d.stars[lv] || 0;
      d.stars[lv] = Math.max(prev, st.stars);
      d.coins += st.coins + 10; sv.save();
      burst((P.c + .5) * T, (P.r + .5) * T, 40, ['#ffe600', '#ffffff', '#ff9a1f', '#52ffa0'], 280, 1.2);
      api.score(totalStars());
      api.submit(totalStars() * 10 + Object.keys(d.stars).length);
    }

    function pick1(c, r, mag) {
      const q = itemAt(c, r);
      if (!q || !q.it) return;
      const it = q.it, px = (c + .5) * T, py = (r + .5) * T;
      if (it.t === 'sp') { if (!mag) hurt('SPIKES'); return; }
      if (it.t === 'x') { if (!mag) win(); return; }
      if (mag && (it.t === 'sh' || it.t === 'mg' || it.t === 'fz')) return;
      q.ch.items.delete(q.i);
      if (it.t === 'd') { st.dots++; st.score++; st.combo++; st.comboT = .5; snd.dot(); if (mag) fly.push({ x: px, y: py, t: 0, c: '#ffd23f' }); }
      else if (it.t === 'c') { st.coins++; snd.coin(); burst(px, py, 8, ['#ffcc1a', '#fff3a0'], 120, .5); }
      else if (it.t === 's') { st.stars++; st.score += 25; snd.star(); burst(px, py, 18, ['#ffe84a', '#ffffff'], 200, .7); }
      else if (it.t === 'sh') { st.shield = 1; snd.pu(); burst(px, py, 14, ['#3b8cff', '#cfe6ff'], 160, .6); }
      else if (it.t === 'mg') { st.magnet = 9; snd.pu(); burst(px, py, 14, ['#ff3b3b', '#e8e8ff'], 160, .6); }
      else if (it.t === 'fz') { st.freeze = 6; snd.pu(); burst(px, py, 14, ['#7ff3ff', '#ffffff'], 160, .6); }
    }

    function dash(dir) {
      if (!P || st.dead || st.won || mode !== 'play') return;
      if (P.dir >= 0) { P.buf = dir; P.bt = .35; return; }
      if (!isOpen(P.c + DX[dir], P.r + DY[dir])) { P.sq = -.5; return; }
      P.dir = dir; P.t = 0; P.sq = 0; st.moved = true; P.face = dir;
      if (!st.t0) st.t0 = 1;
      snd.dash();
    }

    function stopMove() {
      P.dir = -1; P.t = 0; P.sq = 1; snd.stop();
      burst((P.c + .5) * T, (P.r + .5) * T, 6, ['#6b5a1a', '#a89700'], 90, .4);
      shake = Math.max(shake, .08);
      if (P.buf >= 0 && P.bt > 0) { const b = P.buf; P.buf = -1; dash(b); }
    }

    function update(dt) {
      tm += dt;
      if (shake > 0) shake = Math.max(0, shake - dt);
      if (flash > 0) flash = Math.max(0, flash - dt * 2.4);
      if (mode !== 'play' || !P) {
        parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; });
        parts = parts.filter(p => p.l > 0);
        return;
      }
      if (st.moved && !st.dead && !st.won) st.time += dt;
      if (st.comboT > 0) { st.comboT -= dt; if (st.comboT <= 0) st.combo = 0; }
      if (P.inv > 0) P.inv -= dt;
      if (P.bt > 0) P.bt -= dt;
      if (P.sq !== 0) P.sq += (0 - P.sq) * Math.min(1, dt * 14);
      ['magnet', 'freeze'].forEach(k => { if (st[k] > 0) st[k] = Math.max(0, st[k] - dt); });
      const live = !st.dead && !st.won;
      if (live) {
        let m = 17 * dt;
        while (m > 0 && P.dir >= 0) {
          const rem = 1 - P.t;
          if (m < rem) { P.t += m; m = 0; break; }
          m -= rem; P.t = 0; P.c += DX[P.dir]; P.r += DY[P.dir];
          pick1(P.c, P.r, false);
          climbed = Math.max(climbed, CH - 1 - P.r);
          if (st.dead || st.won) break;
          if (!isOpen(P.c + DX[P.dir], P.r + DY[P.dir])) { stopMove(); break; }
        }
        const fx = P.c + .5 + (P.dir >= 0 ? DX[P.dir] * P.t : 0), fy = P.r + .5 + (P.dir >= 0 ? DY[P.dir] * P.t : 0);
        P.fx = fx; P.fy = fy;
        if (st.magnet > 0) {
          const rr = 3;
          for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) if (i * i + j * j <= rr * rr + 1) pick1(P.c + i, P.r + j, true);
        }
        const fr = st.freeze > 0 ? 0 : 1;
        for (const b of wd.bats) {
          if (fr) {
            b.pos += b.s * b.v * dt;
            if (b.pos < b.a) { b.pos = b.a; b.s = 1; } else if (b.pos > b.b) { b.pos = b.b; b.s = -1; }
          }
          const bx = b.ver ? b.c + .5 : b.pos + .5, by = b.ver ? b.pos + .5 : b.r + .5;
          if (Math.abs(by - fy) < 2 && Math.hypot(bx - fx, by - fy) < .62) hurt('BAT');
        }
        for (const f of wd.fish) {
          if (fr) f.ph = (f.ph + dt) % 3.2;
          if (f.ph > 2.5 && Math.hypot(f.c + .5 - fx, f.r + .5 - fy) < 1.18) hurt('PUFFER FISH');
        }
        if (endless) {
          const up = Math.max(0, climbed - 4);
          lava -= (.62 + Math.min(1.5, up * .006)) * dt * (st.freeze > 0 ? 0 : 1);
          lava = Math.min(lava, P.r + 11);
          if (fy + .35 > lava) die('LAVA');
          const cc = Math.floor((CH - 1 - P.r) / CH);
          if (wd.chunks.length < cc + 3) tmChunk(wd, wd.chunks.length);
          st.score = Math.max(st.score, climbed + st.dots);
          api.score(st.score);
        } else api.score(st.stars);
      } else st.deadT += dt;
      const ty = (P.fy != null ? P.fy : P.r + .5) * T - H * .56;
      cam += (ty - cam) * Math.min(1, dt * 7);
      cam = Math.min(cam, (CH + 1) * T - H + 90);
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; });
      parts = parts.filter(p => p.l > 0);
      fly.forEach(f => { f.t += dt * 4; });
      fly = fly.filter(f => f.t < 1);
      if (live && P.dir >= 0 && Math.random() < .5) parts.push({ x: P.fx * T + rnd(-6, 6), y: P.fy * T + rnd(-6, 6), vx: rnd(-20, 20), vy: rnd(-20, 20), l: .3, m: .3, c: TM_SKINS[d.mask].y, s: 3 });
      if (st.dead && st.deadT > .9 && cardT <= 0) { mode = 'over'; cardT = .001; }
      if (st.won && st.deadT > .8 && cardT <= 0) { mode = 'win'; cardT = .001; }
    }

    const wallC = () => (wd ? wd.chunks[0].pal.wall : '#100c03');

    function pbtn(bx, by, bw, bh, label, fn, o = {}) {
      const over = hover.x >= bx && hover.x <= bx + bw && hover.y >= by && hover.y <= bh + by;
      const col = o.col || '#ffe600', dk = o.dk || '#8a6a00', txt = o.txt || '#1a1200', s = o.s || Math.max(3, Math.min(5, Math.floor(bh / 11)));
      const off = over ? 1 : 3;
      x.fillStyle = dk; x.fillRect(bx, by + 4, bw, bh);
      x.fillStyle = over ? mix(col, '#ffffff', .25) : col;
      x.fillRect(bx, by + 4 - off, bw, bh);
      x.fillStyle = '#000000'; x.globalAlpha = .18;
      x.fillRect(bx, by + 4 - off + bh - 4, bw, 4);
      x.globalAlpha = 1;
      ptext(x, label, bx + bw / 2, by + 4 - off + (bh - 5 * s) / 2, s, txt, 'c');
      ui.add(bx, by, bw, bh + 4, () => { snd.ui(); fn(); });
    }

    function drawMaskAt(px, py, sc = 3, sqv = 0, skin = d.mask, alpha = 1) {
      const s = maskSpr(skin), w = 12 * sc, h = 12 * sc;
      const sx2 = 1 + sqv * .22, sy2 = 1 - sqv * .26;
      x.save(); x.globalAlpha = alpha; x.imageSmoothingEnabled = false;
      x.translate(px, py + h / 2); x.scale(sx2, sy2);
      x.drawImage(s, -w / 2, -h, w, h);
      x.restore();
    }

    function drawWorld() {
      x.fillStyle = wallC(); x.fillRect(0, 0, W, H);
      let ox = 0, oy = 0;
      if (shake > 0) { ox = rnd(-1, 1) * shake * 14; oy = rnd(-1, 1) * shake * 14; }
      x.save(); x.translate(ox, oy);
      x.imageSmoothingEnabled = false;
      const r0 = Math.floor(cam / T) - 1, r1 = Math.ceil((cam + H) / T) + 1;
      for (const ch of wd.chunks) {
        if (!ch) continue;
        const top = -ch.k * CH * T - cam;
        if (top > H || top + CH * T < 0) continue;
        x.drawImage(ch.art, 0, Math.round(top - ch.mt * T), C * T, (CH + ch.mt + ch.mb) * T);
        if (ch.water) { x.fillStyle = 'rgba(40,110,255,.08)'; x.fillRect(0, top, C * T, CH * T); }
      }
      const pal = wd.chunks[0].pal;
      for (const ch of wd.chunks) {
        if (!ch) continue;
        const top = -ch.k * CH * T - cam;
        if (top > H || top + CH * T < 0) continue;
        for (const [i, it] of ch.items) {
          const cx2 = i % C, cy2 = (i / C) | 0, r = cy2 - ch.k * CH;
          if (r < r0 || r > r1) continue;
          const px = (cx2 + .5) * T, py = (r + .5) * T - cam;
          if (it.t === 'd') { x.fillStyle = ch.pal.dot; x.fillRect(Math.round(px - 2), Math.round(py - 2), 4, 4); }
          else if (it.t === 'c') {
            const sc = Math.abs(Math.cos(tm * 4 + cx2));
            x.drawImage(TM_SP.coin, px - 14 * sc, py - 14 + Math.sin(tm * 3 + cx2) * 2, 28 * sc, 28);
          } else if (it.t === 's') {
            const pl = 1 + Math.sin(tm * 5) * .1;
            x.fillStyle = 'rgba(255,232,74,.22)'; x.beginPath(); x.arc(px, py, 22 * pl, 0, TAU); x.fill();
            x.drawImage(TM_SP.star, px - 17 * pl, py - 18 * pl, 34 * pl, 36 * pl);
          } else if (it.t === 'sh' || it.t === 'mg' || it.t === 'fz') {
            const col = it.t === 'sh' ? '59,140,255' : it.t === 'mg' ? '255,59,59' : '127,243,255';
            const by = py + Math.sin(tm * 3 + cx2) * 3;
            x.fillStyle = `rgba(${col},.25)`; x.beginPath(); x.arc(px, by, 20, 0, TAU); x.fill();
            x.strokeStyle = `rgba(${col},.9)`; x.lineWidth = 2; x.beginPath(); x.arc(px, by, 20, 0, TAU); x.stroke();
            const sp = TM_SP[it.t];
            x.drawImage(sp, px - sp.width * 1.5, by - sp.height * 1.5, sp.width * 3, sp.height * 3);
          } else if (it.t === 'sp') {
            x.save(); x.translate(px, py); x.rotate((it.o - 2) * Math.PI / 2);
            x.drawImage(TM_SP.spike, -18, 20 - 24, 36, 24);
            x.restore();
          } else if (it.t === 'x') {
            const pl = .5 + .5 * Math.sin(tm * 4);
            const gr = x.createRadialGradient(px, py, 2, px, py, 34);
            gr.addColorStop(0, `rgba(${pal.glow},${.55 + pl * .3})`); gr.addColorStop(1, `rgba(${pal.glow},0)`);
            x.fillStyle = gr; x.fillRect(px - 36, py - 36, 72, 72);
            x.strokeStyle = pal.e1; x.lineWidth = 4;
            x.beginPath(); x.arc(px, py, 12 + pl * 4, 0, TAU); x.stroke();
            x.beginPath(); x.arc(px, py, 5, 0, TAU); x.fillStyle = '#ffffff'; x.fill();
          }
        }
      }
      const frz = st && st.freeze > 0;
      for (const b of wd.bats) {
        const bx = (b.ver ? b.c + .5 : b.pos + .5) * T, by = (b.ver ? b.pos + .5 : b.r + .5) * T - cam;
        if (by < -30 || by > H + 30) continue;
        const sp = Math.floor(tm * 10 + b.ph) % 2 ? TM_SP.batA : TM_SP.batB;
        x.drawImage(sp, bx - 22, by - 12, 44, 24);
        if (frz) { x.fillStyle = 'rgba(127,243,255,.45)'; x.fillRect(bx - 22, by - 12, 44, 24); }
      }
      for (const f of wd.fish) {
        const fx = (f.c + .5) * T, fy = (f.r + .5) * T - cam;
        if (fy < -60 || fy > H + 60) continue;
        const ph = f.ph, big = ph < 2.2 ? 0 : ph < 2.5 ? (ph - 2.2) / .3 : 1;
        const rad = 9 + big * 13, sp = 7 + big * 9, nsp = 12;
        x.fillStyle = '#f0a020';
        for (let i = 0; i < nsp; i++) {
          const a = i / nsp * TAU + tm * .3;
          x.save(); x.translate(fx, fy); x.rotate(a);
          x.beginPath(); x.moveTo(rad - 2, -3); x.lineTo(rad + sp * (.4 + big * .9), 0); x.lineTo(rad - 2, 3); x.closePath();
          x.fillStyle = big > .6 ? '#ff5a3c' : '#c78018'; x.fill();
          x.restore();
        }
        x.beginPath(); x.arc(fx, fy, rad, 0, TAU);
        x.fillStyle = big > .6 ? '#ffb347' : '#f0a020'; x.fill();
        x.lineWidth = 2; x.strokeStyle = '#7a4a05'; x.stroke();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(fx + rad * .3, fy - rad * .2, 3.4, 0, TAU); x.fill();
        x.fillStyle = '#111'; x.beginPath(); x.arc(fx + rad * .35, fy - rad * .2, 1.6, 0, TAU); x.fill();
        if (frz) { x.fillStyle = 'rgba(127,243,255,.45)'; x.beginPath(); x.arc(fx, fy, rad + sp * .4, 0, TAU); x.fill(); }
      }
      for (const f of fly) {
        const e = f.t, px = lerp(f.x, P.fx * T, e), py = lerp(f.y, P.fy * T, e) - cam;
        x.fillStyle = f.c; x.fillRect(px - 2, py - 2, 4, 4);
      }
      if (P && P.dir >= 0 && !st.dead) {
        for (let i = 1; i <= 4; i++) {
          const tx = (P.fx - DX[P.dir] * i * .42) * T, ty = (P.fy - DY[P.dir] * i * .42) * T - cam;
          drawMaskAt(tx, ty, 3, 0, d.mask, .3 - i * .06);
        }
      }
      for (const p of parts) {
        x.globalAlpha = clamp(p.l / (p.m || 1), 0, 1);
        x.fillStyle = p.c; x.fillRect(Math.round(p.x - p.s / 2), Math.round(p.y - cam - p.s / 2), p.s, p.s);
      }
      x.globalAlpha = 1;
      if (P && !st.dead) {
        const px = P.fx * T, py = P.fy * T - cam;
        if (P.inv > 0 && Math.floor(tm * 20) % 2) x.globalAlpha = .4;
        if (st.shield > 0) {
          x.strokeStyle = 'rgba(80,160,255,.9)'; x.lineWidth = 3; x.fillStyle = 'rgba(80,160,255,.18)';
          x.beginPath(); x.arc(px, py, 26 + Math.sin(tm * 6) * 1.5, 0, TAU); x.fill(); x.stroke();
        }
        if (st.magnet > 0) {
          x.strokeStyle = `rgba(255,70,70,${.25 + .2 * Math.sin(tm * 8)})`; x.lineWidth = 2;
          x.beginPath(); x.arc(px, py, 3 * T, 0, TAU); x.stroke();
        }
        drawMaskAt(px, py + Math.sin(tm * 6) * (P.dir < 0 ? 1 : 0), 3, P.sq);
        x.globalAlpha = 1;
      }
      if (endless && st) {
        const ly = lava * T - cam;
        if (ly < H + 40) {
          const g = x.createLinearGradient(0, ly - 30, 0, ly + 60);
          g.addColorStop(0, 'rgba(255,140,30,0)'); g.addColorStop(.28, 'rgba(255,120,20,.55)'); g.addColorStop(.4, '#ff9a1f'); g.addColorStop(1, '#e02200');
          x.fillStyle = g;
          x.beginPath(); x.moveTo(0, H + 10); x.lineTo(0, ly);
          for (let i = 0; i <= 44; i++) x.lineTo(i * 10, ly + Math.sin(i * .9 + tm * 3) * 4 + Math.sin(i * .35 - tm * 2) * 3);
          x.lineTo(W, H + 10); x.closePath(); x.fill();
          for (let i = 0; i < 14; i++) {
            const bx = (i * 83 + 20) % W, by = ly + 14 + ((tm * 22 + i * 37) % 60);
            if (by > H) continue;
            x.fillStyle = 'rgba(255,220,100,.6)'; x.fillRect(Math.round(bx), Math.round(by), 5, 5);
          }
        }
      }
      x.restore();
      if (frz) { x.fillStyle = 'rgba(127,243,255,.1)'; x.fillRect(0, 0, W, H); }
      if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash * .5})`; x.fillRect(0, 0, W, H); }
    }

    function drawHud() {
      x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, W, 44);
      x.imageSmoothingEnabled = false;
      x.drawImage(TM_SP.coin, 10, 9, 24, 24);
      ptext(x, fmtN(d.coins + st.coins), 40, 14, 3, '#ffcc1a', 'l');
      if (endless) {
        ptext(x, st.score, W / 2, 10, 5, '#ffffff', 'c', '#000');
        ptext(x, 'BEST ' + Math.max(d.endless, st.score), W / 2, 34, 1, '#a89700', 'c');
      } else {
        ptext(x, 'LEVEL ' + lv, W / 2, 10, 3, '#ffffff', 'c');
        ptext(x, st.dots + '/' + wd.total, W / 2, 30, 1, '#a89700', 'c');
        for (let i = 0; i < 3; i++) {
          x.globalAlpha = i < st.stars ? 1 : .3;
          x.drawImage(TM_SP.star, W - 150 + i * 30, 6, 26, 28);
        }
        x.globalAlpha = 1;
      }
      pbtn(W - 40, 4, 34, 28, 'II', pauseKey, { col: '#3a3300', dk: '#171400', txt: '#ffe600', s: 3 });
      let yy = 52;
      [['sh', st.shield > 0 ? 1 : 0, 1, '59,140,255'], ['mg', st.magnet / 9, st.magnet > 0, '255,59,59'], ['fz', st.freeze / 6, st.freeze > 0, '127,243,255']].forEach(([k, fr, on, col]) => {
        if (!on) return;
        const sp = TM_SP[k];
        x.drawImage(sp, 10, yy, sp.width * 2, sp.height * 2);
        x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(40, yy + 8, 70, 6);
        x.fillStyle = `rgb(${col})`; x.fillRect(40, yy + 8, 70 * (k === 'sh' ? 1 : fr), 6);
        yy += 28;
      });
      if (!st.moved && !st.dead) {
        const a = .6 + .4 * Math.sin(tm * 4);
        x.globalAlpha = a;
        ptext(x, endless ? 'CLIMB! LAVA IS RISING' : 'SWIPE OR ARROWS TO DASH', W / 2, H - 70, 3, '#ffffff', 'c', '#000');
        ptext(x, 'COLLECT DOTS AND STARS', W / 2, H - 46, 2, '#ffe600', 'c', '#000');
        x.globalAlpha = 1;
      }
      if (st.combo > 6) ptext(x, 'x' + st.combo, W - 12, 62, 3, '#ffe600', 'r');
    }

    function card(h, title, lines, btns) {
      const cx = W / 2, cw = 340, y0 = (H - h) / 2 - 20;
      const e = ease(clamp(cardT * 4, 0, 1));
      x.fillStyle = `rgba(0,0,0,${.7 * e})`; x.fillRect(0, 0, W, H);
      x.save(); x.translate(0, (1 - e) * 40); x.globalAlpha = e;
      x.fillStyle = '#0a0802'; x.fillRect(cx - cw / 2, y0, cw, h);
      x.strokeStyle = '#ffe600'; x.lineWidth = 4; x.strokeRect(cx - cw / 2 + 2, y0 + 2, cw - 4, h - 4);
      ptext(x, title, cx, y0 + 24, 5, '#ffe600', 'c', '#8a6a00');
      lines(cx, y0 + 80);
      btns(cx, y0 + h - 70);
      x.restore();
    }

    function drawOver() {
      cardT += 1 / 60;
      const h = endless ? 400 : 380;
      card(h, 'GAME OVER', (cx, y) => {
        ptext(x, msg, cx, y, 3, '#ff6a4a', 'c');
        if (endless) {
          ptext(x, 'SCORE', cx, y + 34, 2, '#a89700', 'c');
          ptext(x, st.score, cx, y + 54, 7, '#ffffff', 'c', '#000');
          ptext(x, 'BEST ' + d.endless, cx, y + 106, 3, '#ffe600', 'c');
          x.drawImage(TM_SP.coin, cx - 40, y + 140, 24, 24);
          ptext(x, '+' + st.coins, cx - 8, y + 144, 3, '#ffcc1a', 'l');
        } else {
          ptext(x, 'DOTS ' + st.dots + '/' + wd.total, cx, y + 36, 3, '#ffffff', 'c');
          for (let i = 0; i < 3; i++) { x.globalAlpha = i < st.stars ? 1 : .25; x.drawImage(TM_SP.star, cx - 66 + i * 46, y + 68, 40, 44); }
          x.globalAlpha = 1;
          x.drawImage(TM_SP.coin, cx - 40, y + 130, 24, 24);
          ptext(x, '+' + st.coins, cx - 8, y + 134, 3, '#ffcc1a', 'l');
        }
      }, (cx, by) => {
        pbtn(cx - 140, by - 10, 130, 52, 'RETRY', () => begin(lv, endless));
        pbtn(cx + 10, by - 10, 130, 52, 'MENU', () => { mode = 'menu'; }, { col: '#3a3300', dk: '#171400', txt: '#ffe600' });
      });
    }

    function drawWin() {
      cardT += 1 / 60;
      const nx = lv < TM_LV;
      card(470, 'LEVEL ' + lv, (cx, y) => {
        ptext(x, 'COMPLETE', cx, y - 6, 4, '#ffffff', 'c');
        for (let i = 0; i < 3; i++) {
          const on = i < st.stars, k = clamp((cardT * 2 - i * .35), 0, 1), sc = on ? ease(k) : 1;
          x.globalAlpha = on ? k : .25;
          x.drawImage(TM_SP.star, cx - 66 + i * 46 + 20 - 20 * sc, y + 36 + 22 - 22 * sc, 40 * sc, 44 * sc);
        }
        x.globalAlpha = 1;
        ptext(x, 'DOTS ' + st.dots + '/' + wd.total, cx, y + 100, 3, '#ffffff', 'c');
        x.drawImage(TM_SP.coin, cx - 56, y + 134, 24, 24);
        ptext(x, '+' + (st.coins + 10), cx - 24, y + 138, 3, '#ffcc1a', 'l');
        ptext(x, 'TIME ' + st.time.toFixed(1) + 'S', cx, y + 176, 2, '#a89700', 'c');
      }, (cx, by) => {
        if (nx) pbtn(cx - 140, by - 34, 280, 52, 'NEXT LEVEL', () => begin(lv + 1, false));
        pbtn(cx - 140, by + 24, 130, 40, 'RETRY', () => begin(lv, false), { col: '#3a3300', dk: '#171400', txt: '#ffe600', s: 3 });
        pbtn(cx + 10, by + 24, 130, 40, 'LEVELS', () => { mode = 'levels'; page = Math.floor((lv - 1) / 20); }, { col: '#3a3300', dk: '#171400', txt: '#ffe600', s: 3 });
      });
    }

    function backdropDraw() {
      if (!backdrop) {
        const wdx = { lv: 1, end: false, chunks: [], nCh: 3, rng: mulberry(4242), bats: [], fish: [], total: 0 };
        tmChunk(wdx, 0); tmChunk(wdx, 1);
        backdrop = wdx.chunks[1].art;
      }
      x.fillStyle = '#100c03'; x.fillRect(0, 0, W, H);
      x.imageSmoothingEnabled = false;
      x.globalAlpha = .5;
      const off = (tm * 24) % (CH * T);
      x.drawImage(backdrop, 0, Math.round(off - CH * T), C * T, CH * T);
      x.drawImage(backdrop, 0, Math.round(off), C * T, CH * T);
      x.drawImage(backdrop, 0, Math.round(off + CH * T), C * T, CH * T);
      x.globalAlpha = 1;
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(.5, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,.75)');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }

    function drawMenu() {
      backdropDraw();
      const bob = Math.sin(tm * 2.4) * 6;
      ptext(x, 'TOMB OF', W / 2, 74, 9, '#ffe600', 'c', '#a64a00');
      ptext(x, 'THE MASK', W / 2, 150, 9, '#ffe600', 'c', '#a64a00');
      drawMaskAt(W / 2, 290 + bob, 9, Math.sin(tm * 2.4) * .12);
      x.drawImage(TM_SP.coin, 14, 12, 24, 24);
      ptext(x, fmtN(d.coins), 44, 17, 3, '#ffcc1a', 'l');
      x.drawImage(TM_SP.star, W - 90, 10, 24, 26);
      ptext(x, totalStars(), W - 60, 17, 3, '#ffe600', 'l');
      const nxt = Math.min(TM_LV, done() + 1);
      pbtn(W / 2 - 150, 440, 300, 62, done() ? 'PLAY ' + nxt : 'PLAY', () => begin(nxt, false), { s: 6 });
      pbtn(W / 2 - 150, 518, 144, 50, 'LEVELS', () => { mode = 'levels'; page = Math.floor((nxt - 1) / 20); }, { col: '#3a3300', dk: '#171400', txt: '#ffe600', s: 3 });
      pbtn(W / 2 + 6, 518, 144, 50, 'MASKS', () => { mode = 'shop'; }, { col: '#3a3300', dk: '#171400', txt: '#ffe600', s: 3 });
      pbtn(W / 2 - 150, 584, 300, 50, 'ENDLESS ' + (d.endless || ''), () => begin(1, true), { col: '#ff6a1a', dk: '#7a2a00', txt: '#1a0800', s: 3 });
      ptext(x, 'SWIPE OR ARROWS TO DASH', W / 2, 666, 2, '#a89700', 'c');
    }

    function drawLevels() {
      backdropDraw();
      ptext(x, 'LEVELS', W / 2, 24, 6, '#ffe600', 'c', '#a64a00');
      x.drawImage(TM_SP.star, W - 100, 30, 20, 22);
      ptext(x, totalStars() + '/' + TM_LV * 3, W - 74, 34, 2, '#ffe600', 'l');
      const per = 20, pages = Math.ceil(TM_LV / per), cw = 74, gap = 10, x0 = (W - (4 * cw + 3 * gap)) / 2, y0 = 90;
      for (let i = 0; i < per; i++) {
        const l = page * per + i + 1;
        if (l > TM_LV) break;
        const col = i % 4, row = Math.floor(i / 4), bx = x0 + col * (cw + gap), by = y0 + row * (cw + gap + 22);
        const ok = unlocked(l), sc = d.stars[l];
        const over = hover.x >= bx && hover.x <= bx + cw && hover.y >= by && hover.y <= by + cw + 20;
        x.fillStyle = ok ? (sc != null ? '#ffe600' : '#a89700') : '#2a2410';
        x.fillRect(bx, by + 4, cw, cw); x.fillStyle = ok ? (over ? '#fff39a' : sc != null ? '#ffd21f' : '#6b5d00') : '#171408';
        x.fillRect(bx, by, cw, cw);
        x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(bx, by + cw - 5, cw, 5);
        if (ok) ptext(x, l, bx + cw / 2, by + 20, l > 9 ? 5 : 6, sc != null ? '#1a1200' : '#ffe600', 'c');
        else { x.fillStyle = '#4a4220'; x.fillRect(bx + cw / 2 - 12, by + cw / 2 - 4, 24, 20); x.strokeStyle = '#4a4220'; x.lineWidth = 4; x.beginPath(); x.arc(bx + cw / 2, by + cw / 2 - 4, 8, Math.PI, TAU); x.stroke(); }
        for (let s = 0; s < 3; s++) { x.globalAlpha = sc != null && s < sc ? 1 : .22; x.drawImage(TM_SP.star, bx + cw / 2 - 30 + s * 21, by + cw + 3, 18, 20); }
        x.globalAlpha = 1;
        if (ok) ui.add(bx, by, cw, cw + 22, () => { snd.ui(); begin(l, false); });
      }
      pbtn(20, H - 70, 110, 46, 'BACK', () => { mode = 'menu'; }, { col: '#3a3300', dk: '#171400', txt: '#ffe600', s: 3 });
      if (pages > 1) {
        pbtn(W - 130, H - 70, 110, 46, page + 1 < pages ? 'NEXT >' : '< PREV', () => { page = (page + 1) % pages; }, { s: 3 });
        ptext(x, (page + 1) + '/' + pages, W / 2, H - 56, 3, '#a89700', 'c');
      }
    }

    function drawShop() {
      backdropDraw();
      ptext(x, 'MASKS', W / 2, 24, 6, '#ffe600', 'c', '#a64a00');
      x.drawImage(TM_SP.coin, W / 2 - 50, 76, 24, 24);
      ptext(x, fmtN(d.coins), W / 2 - 20, 81, 3, '#ffcc1a', 'l');
      const cw = 126, ch = 170, gap = 14, x0 = (W - (3 * cw + 2 * gap)) / 2;
      TM_SKINS.forEach((sk, i) => {
        const bx = x0 + (i % 3) * (cw + gap), by = 124 + Math.floor(i / 3) * (ch + gap), own = d.owned.includes(i), eq = d.mask === i;
        x.fillStyle = eq ? '#ffe600' : '#2a2410'; x.fillRect(bx - 3, by - 3, cw + 6, ch + 6);
        x.fillStyle = '#0a0802'; x.fillRect(bx, by, cw, ch);
        drawMaskAt(bx + cw / 2, by + 48 + Math.sin(tm * 3 + i) * 3, 5, 0, i);
        ptext(x, sk.n, bx + cw / 2, by + 100, 2, '#ffffff', 'c');
        const lab = eq ? 'EQUIPPED' : own ? 'EQUIP' : String(sk.p), can = own || d.coins >= sk.p;
        pbtn(bx + 10, by + 120, cw - 20, 38, lab, () => {
          if (own) d.mask = i;
          else if (d.coins >= sk.p) { d.coins -= sk.p; d.owned.push(i); d.mask = i; }
          sv.save();
        }, { col: eq ? '#52ffa0' : can ? '#ffe600' : '#4a4220', dk: eq ? '#1a7a48' : can ? '#8a6a00' : '#2a2410', txt: '#1a1200', s: 2 });
      });
      pbtn(20, H - 70, 110, 46, 'BACK', () => { mode = 'menu'; }, { col: '#3a3300', dk: '#171400', txt: '#ffe600', s: 3 });
    }

    function draw() {
      ui.begin();
      if (mode === 'menu') drawMenu();
      else if (mode === 'levels') drawLevels();
      else if (mode === 'shop') drawShop();
      else {
        drawWorld(); drawHud();
        if (mode === 'over') drawOver();
        if (mode === 'win') drawWin();
      }
    }

    const KEYD = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
    api.on(window, 'keydown', e => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      const k = e.code;
      if (k in KEYD) { if (mode === 'play') { dash(KEYD[k]); e.preventDefault(); } else if (mode === 'menu' && !e.repeat) { begin(Math.min(TM_LV, done() + 1), false); e.preventDefault(); } return; }
      if (k === 'Space' || k === 'Enter') {
        if (e.repeat) return;
        if (mode === 'menu') { begin(Math.min(TM_LV, done() + 1), false); e.preventDefault(); }
        else if (mode === 'over') { begin(lv, endless); e.preventDefault(); }
        else if (mode === 'win') { begin(Math.min(TM_LV, lv + 1), false); e.preventDefault(); }
      } else if (k === 'KeyR' && mode === 'play') begin(lv, endless);
      else if (k === 'KeyM' && mode !== 'menu' && mode !== 'play') mode = 'menu';
    });
    pointers(api, view, {
      down(p) { hover.x = p.x; hover.y = p.y; if (mode !== 'play' || p.y < 40 && p.x > W - 50) { ui.hit(p.x, p.y); p.ui = true; } },
      move(p) {
        hover.x = p.x; hover.y = p.y;
        if (mode !== 'play' || !p.id || p.ui || p.fired) return;
        const dx = p.x - p.sx, dy = p.y - p.sy;
        if (Math.hypot(dx, dy) > 22) { p.fired = true; dash(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); }
      },
    });
    api.on(cv, 'pointerleave', () => { hover.x = -1; hover.y = -1; });
    api.loop(dt => { update(dt); draw(); });
    api.score(0);
  }

  Ameplay.register({
    id: 'tomb-of-the-mask',
    title: 'Tomb of the Mask',
    category: 'Arcade',
    tint: '#ffd21f',
    blurb: 'Dash through neon pixel tombs. Swipe to slide until you hit a wall, grab the dots and stars, and outrun the rising lava.',
    help: '<kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> / <kbd>WASD</kbd> or swipe to dash',
    better: 'high',
    width: 520,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="10" width="36" height="42" rx="6"/><path d="M14 22h36"/><rect x="21" y="29" width="8" height="6"/><rect x="35" y="29" width="8" height="6"/><path d="M24 43h16"/></svg>',
    css: `.gm-tomb-of-the-mask .g-canvas{background:#100c03;image-rendering:pixelated;border-radius:6px;cursor:pointer}`,
    mount: mountTomb
  });
})();
