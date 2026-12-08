(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const FONT = 'Nunito, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const q = (r, s) => r.querySelector(s);
  const qa = (r, s) => Array.from(r.querySelectorAll(s));
  const cleanText = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const RUDE = /(^|[^a-z])(f+u+c*k+|sh+i+t+|b+i+t+c+h+|c+u+n+t+|n+i+gg+(?:e+r+|a+)|f+a+g+(?:g*o+t+)?|r+e+t+a+r+d+(?:e+d+|s+)|wh+o+r+e+|s+l+u+t+|d+i+c+k+h+e+a+d+|p+u+s+s+y+|c+o+c+k+s+u+c+k+|a+s+s+h+o+l+e+|b+a+s+t+a+r+d+|w+a+n+k+|t+w+a+t+|p+o+r+n+o*|r+a+p+e+|k+y+s+|p+e+d+o+|put(?:e|ain)|salop(?:e|ard)|conn(?:ard|asse)|encul[eé]|merde|niqu(?:e|er))(?:s|e[dr]|ing|y)?(?![a-z])/g;
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
  const tame = s => {
    s = String(s == null ? '' : s);
    const n = s.replace(/[A-Z013457@$]/g, c => LEET[c] || c.toLowerCase());
    let o = '', at = 0, m;
    RUDE.lastIndex = 0;
    while ((m = RUDE.exec(n))) { const i = m.index + m[1].length, j = m.index + m[0].length; o += s.slice(at, i) + s[i] + '*'.repeat(j - i - 1); at = j; }
    return o + s.slice(at);
  };

  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const B64I = {};
  for (let i = 0; i < 64; i++) B64I[B64[i]] = i;
  const vi = n => {
    n = n < 0 ? ((-n) << 1) - 1 : n << 1;
    let s = '';
    while (n >= 32) { s += B64[32 | (n & 31)]; n >>>= 5; }
    return s + B64[n];
  };
  function encPts(a) {
    let s = '', px = 0, py = 0;
    for (let i = 0; i < a.length; i += 3) {
      s += vi(a[i] - px) + vi(a[i + 1] - py) + B64[a[i + 2]];
      px = a[i]; py = a[i + 1];
    }
    return s;
  }
  function decPts(s) {
    const a = [];
    let i = 0, px = 0, py = 0;
    s = String(s || '');
    const rd = () => {
      let r = 0, sh = 0, v;
      do { v = B64I[s[i++]] | 0; r += (v & 31) * Math.pow(2, sh); sh += 5; } while (v >= 32 && i < s.length && sh < 30);
      return r % 2 ? -((r + 1) / 2) : r / 2;
    };
    while (i < s.length && a.length < 60000) {
      px += rd(); py += rd();
      a.push(px / 2, py / 2, (B64I[s[i++]] | 0) / 63);
    }
    return a;
  }
  const hexOk = h => /^[0-9a-fA-F]{6}$/.test(h) ? h : '000000';

  class Pen {
    constructor(ctx, k, col, size) {
      this.c = ctx; this.k = k; this.col = col; this.sz = clamp(+size || 4, 1, 120);
      this.n = 0; this.sx = 0; this.sy = 0; this.mx = 0; this.my = 0; this.w = 0; this.rx = 0; this.ry = 0; this.rw = 0;
    }
    wd(p) { return Math.max(.6, this.sz * (.35 + .65 * p)); }
    dot(x, y, w) {
      const c = this.c, k = this.k;
      c.beginPath(); c.arc(x * k, y * k, Math.max(.3, w * k / 2), 0, TAU); c.fill();
    }
    seg(x0, y0, cx, cy, x1, y1, w0, w1) {
      const len = Math.hypot(cx - x0, cy - y0) + Math.hypot(x1 - cx, y1 - cy);
      const n = Math.max(1, Math.ceil(len / Math.max(.5, Math.min(w0, w1) * .28)));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        this.dot(u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1, w0 + (w1 - w0) * t);
      }
    }
    add(x, y, p) {
      const tw = this.wd(p);
      this.rx = x; this.ry = y;
      if (!this.n++) {
        this.c.fillStyle = this.col;
        this.sx = this.mx = x; this.sy = this.my = y; this.w = tw;
        this.dot(x, y, tw);
        return;
      }
      const nx = this.sx + (x - this.sx) * .55, ny = this.sy + (y - this.sy) * .55, nw = this.w + (tw - this.w) * .45;
      const mx = (this.sx + nx) / 2, my = (this.sy + ny) / 2;
      this.seg(this.mx, this.my, this.sx, this.sy, mx, my, this.w, (this.w + nw) / 2);
      this.sx = nx; this.sy = ny; this.mx = mx; this.my = my; this.w = nw;
    }
    end() {
      if (this.n > 1) this.seg(this.mx, this.my, this.sx, this.sy, this.rx, this.ry, this.w, this.w);
      this.n = 0;
    }
  }

  function drawShape(c, k, op) {
    const t = op[0], col = '#' + hexOk(op[1]), sz = clamp(+op[2] || 4, 1, 120) * k;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = sz; c.strokeStyle = col; c.fillStyle = col;
    if (t === 2) {
      c.beginPath(); c.moveTo(op[3] / 2 * k, op[4] / 2 * k); c.lineTo(op[5] / 2 * k, op[6] / 2 * k); c.stroke();
      return;
    }
    const filled = op[3], x0 = op[4] / 2 * k, y0 = op[5] / 2 * k, x1 = op[6] / 2 * k, y1 = op[7] / 2 * k;
    c.beginPath();
    if (t === 3) c.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    else c.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.max(.1, Math.abs(x1 - x0) / 2), Math.max(.1, Math.abs(y1 - y0) / 2), 0, 0, TAU);
    if (filled) c.fill();
    c.stroke();
  }

  function floodFill(ctx, x, y, hex, tol) {
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    x = clamp(Math.round(x), 0, cw - 1); y = clamp(Math.round(y), 0, ch - 1);
    const img = ctx.getImageData(0, 0, cw, ch), a = img.data;
    const i0 = (y * cw + x) * 4, sr = a[i0], sg = a[i0 + 1], sb = a[i0 + 2];
    const fr = parseInt(hex.slice(0, 2), 16), fg = parseInt(hex.slice(2, 4), 16), fb = parseInt(hex.slice(4, 6), 16);
    if (Math.abs(sr - fr) + Math.abs(sg - fg) + Math.abs(sb - fb) < 10) return;
    const dist = p => Math.abs(a[p] - sr) + Math.abs(a[p + 1] - sg) + Math.abs(a[p + 2] - sb);
    const mask = new Uint8Array(cw * ch), stack = [x, y];
    while (stack.length) {
      const yy = stack.pop(), xx = stack.pop(), row = yy * cw;
      if (mask[row + xx] || dist((row + xx) * 4) > tol) continue;
      let l = xx, r = xx;
      while (l > 0 && !mask[row + l - 1] && dist((row + l - 1) * 4) <= tol) l--;
      while (r < cw - 1 && !mask[row + r + 1] && dist((row + r + 1) * 4) <= tol) r++;
      for (let i = l; i <= r; i++) mask[row + i] = 1;
      for (let d = -1; d <= 1; d += 2) {
        const ny = yy + d;
        if (ny < 0 || ny >= ch) continue;
        let run = false;
        for (let i = l; i <= r; i++) {
          const pp = ny * cw + i, ok = !mask[pp] && dist(pp * 4) <= tol;
          if (ok && !run) { stack.push(i, ny); run = true; } else if (!ok) run = false;
        }
      }
    }
    const grow = [];
    for (let yy = 0; yy < ch; yy++) {
      for (let xx = 0; xx < cw; xx++) {
        const p = yy * cw + xx;
        if (mask[p]) continue;
        if ((xx > 0 && mask[p - 1]) || (xx < cw - 1 && mask[p + 1]) || (yy > 0 && mask[p - cw]) || (yy < ch - 1 && mask[p + cw])) {
          if (dist(p * 4) <= tol * 3.4) grow.push(p);
        }
      }
    }
    grow.forEach(p => { mask[p] = 1; });
    for (let p = 0, n = cw * ch; p < n; p++) {
      if (!mask[p]) continue;
      const i = p * 4;
      a[i] = fr; a[i + 1] = fg; a[i + 2] = fb; a[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  class Board {
    constructor(w, h, sc) {
      this.w = w; this.h = h; this.sc = sc || 1;
      this.cv = document.createElement('canvas');
      this.cv.width = Math.round(w * this.sc); this.cv.height = Math.round(h * this.sc);
      this.ctx = this.cv.getContext('2d');
      this.ops = [];
      this.pen = null; this.pk = -1; this.pn = 0;
      this.blank();
    }
    blank() {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.fillStyle = '#fff';
      this.ctx.fillRect(0, 0, this.cv.width, this.cv.height);
    }
    apply(op) {
      const c = this.ctx, k = this.sc, t = op[0];
      if (t === 0) {
        const pen = new Pen(c, k, '#' + hexOk(op[1]), op[2]), a = decPts(op[3]);
        for (let i = 0; i < a.length; i += 3) pen.add(a[i], a[i + 1], a[i + 2]);
        pen.end();
      } else if (t === 1) floodFill(c, op[2] / 2 * k, op[3] / 2 * k, hexOk(op[1]), 96);
      else if (t === 5) this.blank();
      else if (t >= 2 && t <= 4) drawShape(c, k, op);
    }
    add(op) { this.dropLive(); this.ops.push(op); this.apply(op); }
    rebuild() {
      this.dropLive();
      let s = 0;
      for (let i = this.ops.length - 1; i >= 0; i--) if (this.ops[i][0] === 5) { s = i; break; }
      this.blank();
      for (let i = s; i < this.ops.length; i++) this.apply(this.ops[i]);
    }
    undo() { if (!this.ops.length) return null; this.dropLive(); const o = this.ops.pop(); this.rebuild(); return o; }
    setOps(ops) { this.ops = ops.slice(0, 4000); this.rebuild(); }
    dropLive() { if (this.pen) { this.pen = null; this.pk = -1; } }
    live(m) {
      if (!m || typeof m.k !== 'number') return;
      if (m.k !== this.pk) {
        if (this.pen) this.pen.end();
        if (m.i !== 0) { this.pen = null; this.pk = m.k; this.pn = -1; return; }
        this.pen = new Pen(this.ctx, this.sc, '#' + hexOk(m.c), m.z); this.pk = m.k; this.pn = 0;
      }
      if (!this.pen || m.i !== this.pn) { if (this.pen) { this.pen = null; this.pn = -1; } return; }
      this.pn++;
      const a = decPts(m.p);
      for (let i = 0; i < a.length; i += 3) this.pen.add(a[i], a[i + 1], a[i + 2]);
    }
    commit(op, k) {
      const ok = this.pen && this.pk === k && op[0] === 0;
      if (ok) { this.pen.end(); this.pen = null; this.pk = -1; this.ops.push(op); return; }
      this.pk = -1; this.pen = null;
      this.ops.push(op);
      if (op[0] === 0) this.rebuild(); else this.apply(op);
    }
  }

  const opUnits = op => op[0] === 0 ? Math.max(1, op[3].length / 4) : op[0] === 5 ? 2 : 14;
  class Replay {
    constructor(board, ops, onFrame) {
      this.b = board; this.ops = ops; this.i = 0; this.pen = null; this.a = null; this.pi = 0; this.done = false; this.f = onFrame;
      this.total = ops.reduce((s, o) => s + opUnits(o), 0);
      this.acc = 0;
      board.blank();
    }
    step(units) {
      this.acc += units;
      while (this.acc > 0 && this.i < this.ops.length) {
        const op = this.ops[this.i];
        if (op[0] === 0) {
          if (!this.pen) { this.pen = new Pen(this.b.ctx, this.b.sc, '#' + hexOk(op[1]), op[2]); this.a = decPts(op[3]); this.pi = 0; }
          const n = Math.min(this.a.length / 3 - this.pi, Math.max(1, Math.ceil(this.acc * 3.4)));
          for (let j = 0; j < n; j++, this.pi++) this.pen.add(this.a[this.pi * 3], this.a[this.pi * 3 + 1], this.a[this.pi * 3 + 2]);
          this.acc -= n / 3.4;
          if (this.pi >= this.a.length / 3) { this.pen.end(); this.pen = null; this.i++; }
        } else { this.b.apply(op); this.acc -= opUnits(op); this.i++; }
      }
      if (this.i >= this.ops.length) this.done = true;
      if (this.f) this.f(this);
      return this.done;
    }
    finish() { while (!this.done) this.step(1e9); }
  }

  function playReplay(board, ops, o = {}) {
    const rp = new Replay(board, ops, o.onFrame), total = Math.max(1, rp.total);
    const dur = clamp(total * .014, .8, o.maxSec || 8) / (o.speed || 1);
    let raf = 0, last = performance.now(), stopped = false;
    const tick = t => {
      if (stopped) return;
      const dt = Math.min(.05, (t - last) / 1000); last = t;
      if (rp.step(total / dur * dt)) { if (o.onDone) o.onDone(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return { stop() { stopped = true; cancelAnimationFrame(raf); }, finish() { stopped = true; cancelAnimationFrame(raf); rp.finish(); if (o.onDone) o.onDone(); }, dur };
  }

  const PAL_G = ['000000', '666666', '0050cd', 'ffffff', 'aaaaaa', '26c9ff', '017420', '990000', '964112', '11b03c', 'ff0013', 'ff7829', 'b0701c', '99004e', 'cb5a57', 'ffc126', 'ff008f', 'ffafaf'];
  const PAL_S = ['ffffff', 'c1c1c1', 'ef130b', 'ff7100', 'ffe400', '00cc00', '00ff91', '00b2ff', '231fd3', 'a300ba', 'df69a7', 'ffac8e', 'a0522d', '000000', '4c4c4c', '740b07', 'c23800', 'e8a200', '005510', '00785d', '00569e', '0e0865', '550069', '873554', 'cc774d', '63300d'];

  const IC = {
    pen: '<path d="M4 20l1.2-4.6L16.5 4a2 2 0 012.8 0l.7.7a2 2 0 010 2.8L8.6 18.8z" /><path d="M14.5 6l3.5 3.5"/>',
    eraser: '<path d="M4 15l9-9a2 2 0 012.8 0l3.2 3.2a2 2 0 010 2.8L12 19H7z"/><path d="M9 11l5 5M4 19h16"/>',
    rect: '<rect x="5" y="5" width="14" height="14" rx="1"/>',
    ell: '<ellipse cx="12" cy="12" rx="8" ry="8"/>',
    rectF: '<rect x="5" y="5" width="14" height="14" rx="1" fill="currentColor"/>',
    ellF: '<ellipse cx="12" cy="12" rx="8" ry="8" fill="currentColor"/>',
    line: '<circle cx="6" cy="18" r="2.2" fill="currentColor"/><path d="M7.5 16.5L17 6"/>',
    fill: '<path d="M5 12l7-7 7 7-6 6a2 2 0 01-2.8 0z"/><path d="M5 12h14"/><path d="M19.5 15.5c1 1.4 1.5 2.3 1.5 3a1.5 1.5 0 01-3 0c0-.7.5-1.6 1.5-3z" fill="currentColor"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a6 6 0 010 12" transform="translate(0 -5)"/>',
    redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a6 6 0 000 12" transform="translate(0 -5)"/>',
    trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v6M14 11v6"/>',
    dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>'
  };
  const icon = (n, w = 24) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${IC[n]}</svg>`;

  function createPad(cfg, api) {
    const W = cfg.w, H = cfg.h, sc = cfg.sc || 2, G = cfg.layout === 'g';
    const board = new Board(W, H, sc);
    const pal = G ? PAL_G : PAL_S, sizes = cfg.sizes;
    const st = { tool: 'pen', col: cfg.col || '000000', size: sizes[1], on: true, k: 0, redo: [], hover: null, cur: null };
    const el = mk('div', 'dp ' + (G ? 'dp-g' : 'dp-s'));
    const palEl = mk('div', 'dp-pal'), stage = mk('div', 'dp-stage'), cvw = mk('div', 'dp-cv'), toolsEl = mk('div', 'dp-tools'), sizeEl = mk('div', 'dp-sizes');
    cvw.style.aspectRatio = W + ' / ' + H;
    board.cv.className = 'dp-main';
    const ghost = mk('canvas', 'dp-ghost'), ov = mk('canvas', 'dp-ov');
    ghost.width = Math.round(W * sc); ghost.height = Math.round(H * sc);
    ov.width = Math.round(W * sc); ov.height = Math.round(H * sc);
    cvw.append(board.cv, ghost, ov);
    stage.append(cvw);
    palEl.innerHTML = pal.map(c => `<button class="dp-sw" data-c="${c}" style="--c:#${c}" aria-label="colour ${c}"></button>`).join('') + (G ? '<label class="dp-custom" title="Custom colour"><input type="color" value="#00b140"></label>' : '');
    const TOOLS = cfg.tools.map(t => ({
      pen: ['pen', 'pen', 'Pencil (B)'], eraser: ['eraser', 'eraser', 'Eraser (E)'], rect: ['rect', 'rect', 'Rectangle'], ell: ['ell', 'ell', 'Circle'], rectF: ['rectF', 'rectF', 'Filled rectangle'], ellF: ['ellF', 'ellF', 'Filled circle'], line: ['line', 'line', 'Line (L)'], fill: ['fill', 'fill', 'Fill bucket (F)'], clear: ['trash', 'clear', 'Clear canvas'], undo: ['undo', 'undo', 'Undo (Ctrl+Z)'], redo: ['redo', 'redo', 'Redo (Ctrl+Y)'], clear: ['trash', 'clear', 'Clear']
    }[t]));
    toolsEl.innerHTML = TOOLS.map(([ic, id, tip]) => `<button class="dp-tl" data-t="${id}" title="${tip}" aria-label="${tip}">${icon(ic, G ? 26 : 24)}</button>`).join('');
    sizeEl.innerHTML = sizes.map((s, i) => `<button class="dp-sz" data-s="${s}" aria-label="size ${s}"><i style="--d:${Math.max(3, Math.min(26, s * (G ? .85 : .7)))}px"></i></button>`).join('') + (G ? '<div class="dp-sl"><i class="dp-dot s"></i><input type="range" min="1" max="60" value="' + sizes[1] + '" aria-label="brush size"><i class="dp-dot b"></i></div>' : '');
    if (G) el.append(palEl, stage, toolsEl, sizeEl); else el.append(stage, palEl, toolsEl, sizeEl);
    const range = q(sizeEl, 'input');

    const paint = () => {
      qa(palEl, '.dp-sw').forEach(b => b.classList.toggle('on', b.dataset.c === st.col && st.tool !== 'eraser'));
      qa(toolsEl, '[data-t]').forEach(b => {
        const t = b.dataset.t;
        b.classList.toggle('on', t === st.tool);
        if (t === 'undo') b.disabled = !board.ops.length || !st.on;
        if (t === 'redo') b.disabled = !st.redo.length || !st.on;
        if (t === 'clear') b.disabled = !board.ops.length || !st.on;
      });
      qa(sizeEl, '.dp-sz').forEach(b => b.classList.toggle('on', +b.dataset.s === st.size));
      if (range) range.value = st.size;
      el.classList.toggle('off', !st.on);
      const o = q(palEl, '.dp-custom');
      if (o) { const hex = PAL_G.includes(st.col) ? null : st.col; o.style.setProperty('--c', '#' + (hex || q(o, 'input').value.slice(1))); o.classList.toggle('on', !!hex); }
    };
    const emit = (name, ...a) => { if (cfg[name]) cfg[name](...a); };
    const pt = e => {
      const r = ov.getBoundingClientRect();
      return [clamp((e.clientX - r.left) * W / (r.width || 1), -10, W + 10), clamp((e.clientY - r.top) * H / (r.height || 1), -10, H + 10)];
    };
    const qz = v => Math.round(v * 2);
    const octx = ov.getContext('2d');
    const clearOv = () => octx.clearRect(0, 0, ov.width, ov.height);
    const cursor = (x, y) => {
      clearOv();
      if (!st.on || st.tool === 'fill' || x == null) return;
      const r = Math.max(1.5, (st.tool === 'pen' || st.tool === 'eraser' ? st.size * .5 : 2)) * sc;
      octx.lineWidth = 1.4 * sc; octx.strokeStyle = 'rgba(0,0,0,.55)'; octx.beginPath(); octx.arc(x * sc, y * sc, r, 0, TAU); octx.stroke();
      octx.lineWidth = .8 * sc; octx.strokeStyle = 'rgba(255,255,255,.9)'; octx.beginPath(); octx.arc(x * sc, y * sc, r + .9 * sc, 0, TAU); octx.stroke();
    };
    let flushT = 0;
    const flush = () => {
      const c = st.cur;
      if (!c || c.sent >= c.ints.length) return;
      const chunk = c.ints.slice(c.sent);
      c.sent = c.ints.length;
      emit('onSeg', { k: c.k, i: c.n++, c: c.col, z: c.size, p: encPts(chunk) });
    };
    const colNow = () => st.tool === 'eraser' ? 'ffffff' : st.col;
    const addPt = (c, x, y, p) => {
      const ix = qz(x), iy = qz(y), ip = Math.round(clamp(p, 0, 1) * 63);
      const n = c.ints.length;
      if (n && c.ints[n - 3] === ix && c.ints[n - 2] === iy) return;
      c.ints.push(ix, iy, ip);
      c.pen.add(ix / 2, iy / 2, ip / 63);
    };
    ov.addEventListener('pointerdown', e => {
      if (!st.on || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      try { ov.setPointerCapture(e.pointerId); } catch (x) {}
      const [x, y] = pt(e);
      st.redo = [];
      if (st.tool === 'fill') {
        board.add([1, st.col, qz(x), qz(y)]);
        emit('onOp', board.ops[board.ops.length - 1], ++st.k);
        paint(); return;
      }
      if (st.tool === 'pen' || st.tool === 'eraser') {
        const pen = new Pen(board.ctx, sc, '#' + colNow(), st.size);
        st.cur = { type: 'p', pen, ints: [], sent: 0, n: 0, k: ++st.k, col: colNow(), size: st.size, p: e.pointerType === 'pen' ? Math.max(.1, e.pressure || .5) : .85, t: e.timeStamp, x, y, id: e.pointerId };
        addPt(st.cur, x, y, st.cur.p);
        flushT = setTimeout(function f() { flush(); if (st.cur) flushT = setTimeout(f, 125); }, 125);
      } else st.cur = { type: 's', x0: x, y0: y, x, y, id: e.pointerId };
      cursor(null);
    });
    ov.addEventListener('pointermove', e => {
      const c = st.cur;
      if (!c) { const [x, y] = pt(e); cursor(x, y); return; }
      if (e.pointerId !== c.id) return;
      const list = c.type === 'p' && e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      const evs = list && list.length ? list : [e];
      for (const ev of evs) {
        const [x, y] = pt(ev);
        if (c.type === 'p') {
          const d = Math.hypot(x - c.x, y - c.y);
          if (d < .7) continue;
          let tp;
          if (ev.pointerType === 'pen') tp = Math.max(.08, ev.pressure || .5);
          else { const v = d / Math.max(1, ev.timeStamp - c.t); tp = clamp(1.05 - v * .26, .62, 1); }
          c.p = c.p * .65 + tp * .35;
          c.x = x; c.y = y; c.t = ev.timeStamp;
          addPt(c, x, y, c.p);
        } else { c.x = x; c.y = y; }
      }
      if (c.type === 's') {
        clearOv();
        const op = shapeOp(c);
        if (op) drawShape(octx, sc, op);
      }
    });
    const shapeOp = c => {
      const t = st.tool, a = [qz(c.x0), qz(c.y0), qz(c.x), qz(c.y)];
      if (t === 'line') return [2, st.col, st.size, ...a];
      if (t === 'rect' || t === 'rectF') return [3, st.col, st.size, t === 'rectF' ? 1 : 0, ...a];
      if (t === 'ell' || t === 'ellF') return [4, st.col, st.size, t === 'ellF' ? 1 : 0, ...a];
      return null;
    };
    const finish = e => {
      const c = st.cur;
      if (!c || (e && e.pointerId !== c.id)) return;
      st.cur = null; clearTimeout(flushT);
      if (c.type === 'p') {
        flush();
        c.pen.end();
        const op = [0, c.col, c.size, encPts(c.ints)];
        board.ops.push(op);
        emit('onOp', op, c.k);
      } else {
        clearOv();
        const op = shapeOp(c);
        if (op && (Math.abs(op[op.length - 2] - op[op.length - 4]) + Math.abs(op[op.length - 1] - op[op.length - 3])) > 2) { board.add(op); emit('onOp', op, ++st.k); }
      }
      paint();
    };
    ov.addEventListener('pointerup', finish);
    ov.addEventListener('pointercancel', finish);
    ov.addEventListener('pointerleave', e => { if (!st.cur) cursor(null); });
    ov.addEventListener('contextmenu', e => e.preventDefault());

    const doUndo = () => {
      if (!st.on || st.cur) return;
      const o = board.undo();
      if (o) { st.redo.push(o); emit('onUndo'); }
      paint();
    };
    const doRedo = () => {
      if (!st.on || st.cur || !st.redo.length) return;
      const o = st.redo.pop();
      board.add(o); emit('onOp', o, ++st.k); paint();
    };
    const doClear = () => {
      if (!st.on || st.cur || !board.ops.length) return;
      board.add([5]); st.redo = []; emit('onOp', [5], ++st.k); paint();
    };
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !st.on) return;
      if (b.dataset.c) { st.col = b.dataset.c; if (st.tool === 'eraser') st.tool = 'pen'; }
      else if (b.dataset.s) st.size = +b.dataset.s;
      else if (b.dataset.t) {
        const t = b.dataset.t;
        if (t === 'undo') return doUndo();
        if (t === 'redo') return doRedo();
        if (t === 'clear') return doClear();
        st.tool = t;
      } else return;
      api.sfx('tick'); paint();
    });
    if (range) range.addEventListener('input', () => { st.size = +range.value; paint(); });
    const cp = q(palEl, 'input[type=color]');
    if (cp) cp.addEventListener('input', () => { st.col = cp.value.slice(1); if (st.tool === 'eraser') st.tool = 'pen'; paint(); });
    api.on(window, 'keydown', e => {
      if (!st.on || !el.isConnected || e.target.closest && e.target.closest('input,textarea') && e.target.type !== 'range' && e.target.type !== 'color') return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); }
      else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); doRedo(); }
      else if (e.ctrlKey || e.metaKey || e.altKey) return;
      else if (k === 'b') { st.tool = 'pen'; paint(); }
      else if (k === 'e') { st.tool = 'eraser'; paint(); }
      else if (k === 'f' && cfg.tools.includes('fill')) { st.tool = 'fill'; paint(); }
      else if (k === 'l' && cfg.tools.includes('line')) { st.tool = 'line'; paint(); }
      else if (k === '[') { st.size = Math.max(1, st.size - 2); paint(); }
      else if (k === ']') { st.size = Math.min(60, st.size + 2); paint(); }
      else if (/^[1-9]$/.test(k) && sizes[+k - 1] != null && +k <= sizes.length) { st.size = sizes[+k - 1]; paint(); }
    });
    paint();
    const pad = {
      el, board, stage, cvw, palEl, toolsEl, sizeEl, st,
      get ops() { return board.ops; },
      enable(v) { st.on = !!v; if (!v) { st.cur = null; clearTimeout(flushT); clearOv(); } paint(); },
      ghost(ops) {
        const b = new Board(W, H, sc);
        b.setOps(ops || []);
        const g = ghost.getContext('2d');
        g.clearRect(0, 0, ghost.width, ghost.height); g.drawImage(b.cv, 0, 0);
        ghost.style.display = ops ? 'block' : 'none';
      },
      setOps(ops) { board.setOps(ops); st.redo = []; paint(); },
      reset() { board.ops = []; board.rebuild(); st.redo = []; paint(); },
      refresh: paint,
      png(bg) { return board.cv.toDataURL('image/png'); }
    };
    ghost.style.display = 'none';
    return pad;
  }

  function viewer(w, h, sc, cls) {
    const board = new Board(w, h, sc);
    const wrap = mk('div', 'dp-cv dp-view' + (cls ? ' ' + cls : ''));
    wrap.style.aspectRatio = w + ' / ' + h;
    board.cv.className = 'dp-main';
    wrap.append(board.cv);
    return { board, el: wrap };
  }

  const OUT = '#2b1248';
  const GA_BG = ['#59e0b5', '#ffb54a', '#6fa2ff', '#ff86b0', '#b98bff', '#ffe36a'];
  const GA_COL = [['#b45fd8', '#ffd447'], ['#ff8c42', '#fff1d6'], ['#5ec2ff', '#ffffff'], ['#7be17b', '#fff6a8']];
  const eye = (x, y, r, v) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + (v === 1 ? -1.5 : v === 2 ? 1.5 : 0)}" cy="${y + 1}" r="${r * .5}" fill="${OUT}" stroke="none"/>`;
  const mouth = (x, y, v, w = 8) => v === 0 ? `<path d="M${x - w} ${y}q${w} ${w} ${w * 2} 0" fill="none"/>` : v === 1 ? `<path d="M${x - w} ${y}q${w} ${w * 1.6} ${w * 2} 0z" fill="#7a1f3d"/>` : `<path d="M${x - w} ${y}h${w * 2}" fill="none"/><rect x="${x - 2.5}" y="${y}" width="5" height="5" fill="#fff"/>`;
  const SPECIES = [
    (b, a, v) => `<path d="M30 44l-6-18 14 8zM70 44l6-18-14 8z" fill="${a}"/><rect x="24" y="34" width="52" height="50" rx="22" fill="${b}"/>${eye(50, 54, 10, v)}<path d="M42 72h16" fill="none"/>${mouth(50, 70, v, 9)}`,
    (b, a, v) => `<path d="M26 46l2-22 18 12zM74 46l-2-22-18 12z" fill="${b}"/><circle cx="50" cy="56" r="27" fill="${b}"/><path d="M46 62l4 3 4-3z" fill="${a}"/>${eye(40, 52, 5.5, v)}${eye(60, 52, 5.5, v)}${mouth(50, 68, v, 5)}<path d="M20 60h12M20 66l11-3M80 60H68M80 66l-11-3" fill="none" stroke-width="2"/>`,
    (b, a, v) => `<circle cx="29" cy="32" r="10" fill="${b}"/><circle cx="71" cy="32" r="10" fill="${b}"/><circle cx="50" cy="55" r="28" fill="${b}"/><ellipse cx="50" cy="64" rx="13" ry="10" fill="${a}"/><ellipse cx="50" cy="60" rx="4.5" ry="3" fill="${OUT}"/>${eye(38, 48, 5, v)}${eye(62, 48, 5, v)}${mouth(50, 70, v, 5)}`,
    (b, a, v) => `<ellipse cx="38" cy="26" rx="8" ry="20" fill="${b}"/><ellipse cx="62" cy="26" rx="8" ry="20" fill="${b}"/><ellipse cx="38" cy="28" rx="3.5" ry="13" fill="${a}" stroke="none"/><ellipse cx="62" cy="28" rx="3.5" ry="13" fill="${a}" stroke="none"/><circle cx="50" cy="60" r="26" fill="${b}"/>${eye(40, 56, 5.5, v)}${eye(60, 56, 5.5, v)}<path d="M46 64l4 3 4-3z" fill="${a}"/>${mouth(50, 70, v, 5)}`,
    (b, a, v) => `<ellipse cx="50" cy="62" rx="32" ry="26" fill="${b}"/><circle cx="34" cy="38" r="13" fill="${b}"/><circle cx="66" cy="38" r="13" fill="${b}"/>${eye(34, 38, 8, v)}${eye(66, 38, 8, v)}<path d="M28 68q22 20 44 0" fill="none"/><circle cx="26" cy="68" r="4" fill="${a}" stroke="none"/><circle cx="74" cy="68" r="4" fill="${a}" stroke="none"/>`,
    (b, a, v) => `<path d="M50 18v14" fill="none"/><circle cx="50" cy="16" r="5" fill="${a}"/><rect x="24" y="32" width="52" height="46" rx="10" fill="${b}"/><rect x="32" y="44" width="36" height="14" rx="7" fill="#fff"/><circle cx="42" cy="51" r="4" fill="${OUT}"/><circle cx="58" cy="51" r="4" fill="${OUT}"/><path d="M38 68h24" fill="none"/><path d="M42 68v4M50 68v4M58 68v4" fill="none" stroke-width="2"/>`,
    (b, a, v) => `<ellipse cx="50" cy="52" rx="28" ry="34" fill="${b}"/><ellipse cx="38" cy="50" rx="8" ry="12" fill="${OUT}" transform="rotate(-18 38 50)"/><ellipse cx="62" cy="50" rx="8" ry="12" fill="${OUT}" transform="rotate(18 62 50)"/><circle cx="36" cy="46" r="2" fill="#fff" stroke="none"/><circle cx="60" cy="46" r="2" fill="#fff" stroke="none"/>${mouth(50, 74, v === 1 ? 0 : v, 4)}`,
    (b, a, v) => `<path d="M50 6l-6 22h12z" fill="${a}"/><path d="M26 34q-8 24 2 44q6-18 6-30zM74 34q8 24-2 44q-6-18-6-30z" fill="${a}"/><circle cx="50" cy="56" r="27" fill="${b}"/>${eye(40, 54, 5.5, v)}${eye(60, 54, 5.5, v)}<ellipse cx="50" cy="68" rx="9" ry="6" fill="#ffc2da"/>${mouth(50, 70, 0, 4)}`,
    (b, a, v) => `<ellipse cx="50" cy="58" rx="30" ry="34" fill="#34285a"/><ellipse cx="50" cy="64" rx="19" ry="25" fill="#fff"/>${eye(41, 44, 6, v)}${eye(59, 44, 6, v)}<path d="M43 52l7 8 7-8z" fill="${a === '#ffffff' ? '#ffa733' : '#ffa733'}"/>`,
    (b, a, v) => `<path d="M24 82V46q0-26 26-26t26 26v36l-8-6-9 6-9-6-9 6-9-6z" fill="#fff"/>${eye(41, 48, 6, v)}${eye(59, 48, 6, v)}${mouth(50, 64, v === 2 ? 1 : v, 6)}<circle cx="32" cy="58" r="4" fill="${b}" opacity=".5" stroke="none"/><circle cx="68" cy="58" r="4" fill="${b}" opacity=".5" stroke="none"/>`,
    (b, a, v) => `<path d="M26 40l-2-14 16 8zM74 40l2-14-16 8z" fill="${b}"/><circle cx="50" cy="55" r="28" fill="${b}"/><ellipse cx="50" cy="62" rx="14" ry="11" fill="${a}"/><circle cx="45" cy="62" r="2.4" fill="${OUT}" stroke="none"/><circle cx="55" cy="62" r="2.4" fill="${OUT}" stroke="none"/>${eye(37, 46, 5, v)}${eye(63, 46, 5, v)}`,
    (b, a, v) => `<path d="M26 38l-4-14 16 6zM74 38l4-14-16 6z" fill="${b}"/><ellipse cx="50" cy="58" rx="30" ry="28" fill="${b}"/><circle cx="37" cy="52" r="13" fill="#fff"/><circle cx="63" cy="52" r="13" fill="#fff"/><circle cx="37" cy="53" r="6" fill="${OUT}" stroke="none"/><circle cx="63" cy="53" r="6" fill="${OUT}" stroke="none"/><path d="M50 62l-5 8h10z" fill="${a}"/>`
  ];
  const AV_N = SPECIES.length * GA_COL.length;
  function avG(i, px) {
    i = ((i | 0) % AV_N + AV_N) % AV_N;
    const sp = i % SPECIES.length, cw = Math.floor(i / SPECIES.length) % GA_COL.length, v = (i * 7) % 3;
    const [b, a] = GA_COL[cw];
    return `<svg class="av" viewBox="0 0 100 100" width="${px}" height="${px}"><defs><clipPath id="avc"><circle cx="50" cy="50" r="45"/></clipPath></defs><circle cx="50" cy="50" r="49" fill="#fff"/><circle cx="50" cy="50" r="45" fill="${GA_BG[(i * 5 + 1) % GA_BG.length]}"/><g clip-path="url(#avc)" stroke="${OUT}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${SPECIES[sp](b, a, v)}</g><circle cx="50" cy="50" r="45" fill="none" stroke="${OUT}" stroke-width="3"/></svg>`;
  }

  const savePng = (cv, name) => {
    cv.toBlob(b => {
      if (!b) return;
      const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 4000);
    }, 'image/png');
  };

  const padCss = S => `
${S} .dp{display:grid;gap:10px;min-width:0;user-select:none;-webkit-user-select:none}
${S} .dp-cv{position:relative;width:100%;background:#fff;line-height:0;overflow:hidden}
${S} .dp-cv canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
${S} .dp-ov{cursor:none}
${S} .dp.off .dp-ov{cursor:default}
${S} .dp-ghost{pointer-events:none;mix-blend-mode:multiply;opacity:.32}
${S} .dp-ov,${S} .dp-ghost{background:none}
${S} .dp-view canvas{position:static;height:auto}
${S} .dp-pal,${S} .dp-tools,${S} .dp-sizes{min-width:0}
${S} .dp button{font:inherit;cursor:pointer;color:inherit;-webkit-tap-highlight-color:transparent}
${S} .dp button:disabled{opacity:.35;cursor:default}
${S} .dp-sw{width:100%;aspect-ratio:1;border:2px solid rgba(0,0,0,.3);background:var(--c);border-radius:6px;padding:0;transition:transform .12s}
${S} .dp-sw:hover{transform:scale(1.1)}
${S} .dp-sw.on{outline:3px solid #fff;outline-offset:-1px;z-index:1;transform:scale(1.08)}
${S} .dp-tl,${S} .dp-sz{display:grid;place-items:center;border-radius:10px;padding:0}
${S} .dp-tl.on,${S} .dp-sz.on{box-shadow:0 0 0 2px #fff inset}
${S} .dp-sz i{display:block;width:var(--d);height:var(--d);border-radius:50%;background:currentColor}
${S} .dp-g{grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"pal stage tools" ". sizes act";align-items:start}
${S} .dp-g .dp-pal{grid-area:pal;display:grid;grid-template-columns:repeat(3,30px);gap:7px;padding:10px;border-radius:14px;background:rgba(40,8,60,.42)}
${S} .dp-g .dp-custom{grid-column:1/-1;height:34px;border-radius:7px;border:2px solid rgba(0,0,0,.3);background:var(--c,#00b140);position:relative;overflow:hidden;cursor:pointer}
${S} .dp-g .dp-custom.on{outline:3px solid #fff;outline-offset:-1px}
${S} .dp-custom input{position:absolute;inset:-10px;opacity:0;cursor:pointer;width:200%;height:200%}
${S} .dp-g .dp-stage{grid-area:stage;min-width:0}
${S} .dp-g .dp-tools{grid-area:tools;display:grid;grid-template-columns:repeat(2,40px);gap:6px;padding:10px;border-radius:14px;background:rgba(40,8,60,.42)}
${S} .dp-g .dp-tl{height:40px;border:2px solid rgba(255,255,255,.28);background:rgba(255,255,255,.1);color:#fff}
${S} .dp-g .dp-tl.on{background:rgba(255,255,255,.55);color:#4a1650}
${S} .dp-g .dp-sizes{grid-area:sizes;display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:14px;background:rgba(40,8,60,.42);min-width:0}
${S} .dp-g .dp-sz{width:38px;height:38px;border:2px solid rgba(255,255,255,.3);background:none;color:rgba(255,255,255,.85);border-radius:50%;flex:none}
${S} .dp-g .dp-sz.on{background:rgba(255,255,255,.4)}
${S} .dp-sl{display:flex;align-items:center;gap:8px;flex:1;min-width:90px;padding:0 6px}
${S} .dp-sl input{flex:1;min-width:0;accent-color:#ff7bb8}
${S} .dp-dot{display:block;border-radius:50%;background:#fff;flex:none}
${S} .dp-dot.s{width:9px;height:9px}
${S} .dp-dot.b{width:20px;height:20px}
${S} .dp-g .dp-act{grid-area:act}
${S} .dp-s{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"stage stage" "pal pal" "tools sizes";gap:8px}
${S} .dp-s .dp-stage{grid-area:stage;border-radius:6px;overflow:hidden;box-shadow:0 0 0 3px #fff}
${S} .dp-s .dp-pal{grid-area:pal;display:grid;grid-template-columns:repeat(13,1fr);gap:2px;padding:4px;border-radius:8px;background:rgba(255,255,255,.95)}
${S} .dp-s .dp-sw{border-radius:3px;border-width:1px}
${S} .dp-s .dp-tools{grid-area:tools;display:flex;gap:6px}
${S} .dp-s .dp-sizes{grid-area:sizes;display:flex;gap:6px}
${S} .dp-s .dp-tl,${S} .dp-s .dp-sz{width:42px;height:38px;border:2px solid rgba(255,255,255,.9);background:rgba(255,255,255,.95);color:#1c2a4c;border-radius:8px}
${S} .dp-s .dp-tl.on,${S} .dp-s .dp-sz.on{background:#53e237;box-shadow:none}
@media (max-width:700px){
${S} .dp-g{grid-template-columns:minmax(0,1fr);grid-template-areas:"stage" "pal" "tools" "sizes" "act"}
${S} .dp-g .dp-pal{grid-template-columns:repeat(9,1fr);padding:6px;gap:5px}
${S} .dp-g .dp-custom{grid-column:span 3;height:auto}
${S} .dp-g .dp-tools{grid-template-columns:repeat(10,1fr);padding:6px}
${S} .dp-g .dp-tl{height:36px}
${S} .dp-s{grid-template-areas:"stage stage" "pal pal" "tools sizes"}
${S} .dp-s .dp-tl,${S} .dp-s .dp-sz{width:36px}
}`;

  const copyLinkFor = api => {
    let l = '';
    try { l = api.net.link(); } catch (e) {}
    if (!l) return;
    const done = () => api.toast('Invite link copied');
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) navigator.share({ url: l }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(l).then(done, () => api.toast(l));
    else api.toast(l);
  };

  const myName = () => {
    try { const p = JSON.parse(localStorage.getItem('gameplay:profile')); if (p && (p.username || p.displayName)) return String(p.username || p.displayName).slice(0, 16); } catch (e) {}
    return 'Player';
  };
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function makeParty(api, cfg) {
    const P = { me: null, hub: false, r: null, hooked: false };
    P.hook = () => {
      if (P.hooked) return;
      P.hooked = true;
      api.net.on('data', (d, from) => {
        if (!d || typeof d.t !== 'string' || !api.alive) return;
        if (api.net.role === 'host') cfg.onHost(d, from); else cfg.onClient(d);
      });
      api.net.on('leave', p => { if (api.net.role === 'host' && p) cfg.onLeave(p); });
      api.net.on('rejoin', p => { if (api.net.role === 'host' && p) cfg.onRejoin(p); });
      api.net.on('lobby', () => { if (api.net.role !== 'host') cfg.onLobby(); });
      api.net.on('close', why => cfg.onClose(why));
    };
    P.open = async () => {
      P.hook();
      const r = await api.net.room(cfg.room);
      if (!api.alive || !r) return null;
      P.r = r; P.me = r.id; P.hub = r.role === 'host';
      return r;
    };
    P.local = msg => queueMicrotask(() => { if (api.alive) cfg.onClient(msg); });
    P.bcast = (msg, fast) => { api.net.send(msg, fast); if (P.hub) P.local(msg); };
    P.to = (id, msg, fast) => { if (id === P.me) P.local(msg); else api.net.sendTo(id, msg, fast); };
    P.up = (msg, fast) => { if (P.hub) queueMicrotask(() => { if (api.alive) cfg.onHost(msg, P.me); }); else api.net.send(msg, fast); };
    P.leader = () => api.net.leader;
    P.isLeader = () => api.net.leader === P.me;
    P.players = () => api.net.players || [];
    return P;
  }

  const AD = ['bald', 'sleepy', 'angry', 'tiny', 'giant', 'dizzy', 'fancy', 'grumpy', 'sparkly', 'soggy', 'hairy', 'nervous', 'shy', 'fluffy', 'cursed', 'royal', 'zombie', 'ninja', 'cheesy', 'radioactive', 'invisible', 'jolly', 'sneaky', 'clumsy', 'sweaty', 'golden', 'enormous', 'confused', 'elegant', 'spooky', 'hungry', 'dramatic'];
  const SB = ['tiger', 'penguin', 'grandma', 'robot', 'pirate', 'wizard', 'potato', 'dragon', 'cat', 'octopus', 'banana', 'snowman', 'alien', 'dinosaur', 'unicorn', 'plumber', 'chef', 'ghost', 'cowboy', 'squirrel', 'taco', 'astronaut', 'llama', 'vampire', 'hamster', 'knight', 'mermaid', 'broccoli', 'duck', 'detective', 'giraffe', 'pigeon'];
  const VB = ['drinking tea', 'riding a bike', 'eating spaghetti', 'playing guitar', 'washing dishes', 'flying a kite', 'juggling pizzas', 'taking a selfie', 'dancing the tango', 'fishing', 'skateboarding', 'doing yoga', 'reading a book', 'baking a cake', 'painting a wall', 'singing karaoke', 'walking a dog', 'playing chess', 'building a sandcastle', 'brushing teeth', 'running late', 'winning a trophy'];
  const PL = ['on the moon', 'in a bathtub', 'at the beach', 'in a haunted house', 'under the sea', 'on a rollercoaster', 'in the jungle', 'at a birthday party', 'in traffic', 'on a mountain', 'in space', '', '', ''];
  const randPrompt = () => { const p = pick(PL), s = pick(AD) + ' ' + pick(SB) + ' ' + pick(VB) + (p ? ' ' + p : ''); return s[0].toUpperCase() + s.slice(1); };

  const GMODES = {
    normal: { n: 'Normal', d: 'Write a sentence, then take turns drawing it and describing the drawing, passing every chain around the table until the album reveal.' },
    knock: { n: 'Knock-Off', d: 'Everybody draws a prompt. Then copy the drawing you are given, again and again, while the clock gets faster and faster.' },
    anim: { n: 'Animation', d: 'Build short animations together: every player draws the next frame, with the previous one fading in as a guide.' },
    story: { n: 'Story', d: 'No drawing at all. Continue the story using only the previous sentence and watch it go off the rails.' },
    sandwich: { n: 'Sandwich', d: 'Write first, draw in the middle, describe at the end. Quick three step chains.' },
    master: { n: 'Masterpiece', d: 'One turn, no time limit. Everyone draws a random prompt and takes all the time they want.' }
  };
  const GM_IC = {
    normal: '<rect x="14" y="10" width="26" height="34" rx="3" fill="#7fe3bd"/><path d="M19 20h16M19 26h16M19 32h10" stroke="#2b1248" stroke-width="2.4" stroke-linecap="round"/><path d="M36 44l14-20 5 4-14 20-7 2z" fill="#ffd447" stroke="#2b1248" stroke-width="2.4" stroke-linejoin="round"/>',
    knock: '<rect x="8" y="14" width="26" height="26" rx="3" fill="#fff" stroke="#2b1248" stroke-width="2.4" transform="rotate(-10 21 27)"/><rect x="20" y="14" width="26" height="26" rx="3" fill="#fff" stroke="#2b1248" stroke-width="2.4"/><path d="M27 33l6-10 6 10z" fill="#ff5d73"/><path d="M42 42l12-14 4 4-12 14z" fill="#ffd447" stroke="#2b1248" stroke-width="2.4" stroke-linejoin="round"/>',
    anim: '<circle cx="14" cy="38" r="5" fill="none" stroke="#2b1248" stroke-width="2.4" stroke-dasharray="3 3"/><circle cx="30" cy="26" r="6" fill="#ff7bb8" stroke="#2b1248" stroke-width="2.4"/><circle cx="48" cy="14" r="7" fill="#ff5d73" stroke="#2b1248" stroke-width="2.4"/><path d="M18 35l8-6M36 22l6-5" stroke="#2b1248" stroke-width="2.4" stroke-linecap="round"/>',
    story: '<path d="M14 12h30a4 4 0 014 4v28H18a4 4 0 01-4-4z" fill="#f4e7c0" stroke="#2b1248" stroke-width="2.4"/><path d="M20 22h22M20 29h22M20 36h14" stroke="#2b1248" stroke-width="2.2" stroke-linecap="round"/><path d="M40 46l12-18 4 3-12 18-6 1z" fill="#ff7bb8" stroke="#2b1248" stroke-width="2.4" stroke-linejoin="round"/>',
    sandwich: '<path d="M8 22q0-10 24-10t24 10z" fill="#f1b45b" stroke="#2b1248" stroke-width="2.4"/><path d="M8 26h48l-4 4H12z" fill="#62d26f" stroke="#2b1248" stroke-width="2.4" stroke-linejoin="round"/><rect x="10" y="32" width="44" height="6" rx="2" fill="#ff5d73" stroke="#2b1248" stroke-width="2.4"/><path d="M8 42h48q0 8-24 8T8 42z" fill="#f1b45b" stroke="#2b1248" stroke-width="2.4"/>',
    master: '<rect x="12" y="8" width="40" height="48" rx="3" fill="#ffc861" stroke="#2b1248" stroke-width="2.6"/><rect x="18" y="14" width="28" height="36" fill="#6fc3e8" stroke="#2b1248" stroke-width="2"/><circle cx="32" cy="28" r="6" fill="#c9885a"/><path d="M20 50q12-18 24 0z" fill="#3f6f4b"/><path d="M52 8l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#fff" stroke="#2b1248" stroke-width="1.6"/>'
  };
  const SPD = { fast: [30, 60], normal: [50, 110], slow: [90, 200], regress: [60, 150], progress: [60, 150], inf: [0, 0] };
  const SPD_N = { fast: 'Fast', normal: 'Normal', slow: 'Slow', regress: 'Regressive', progress: 'Progressive', inf: 'Infinite' };
  const OPT_DEF = { speed: 'normal', turns: 'all', album: 'manual' };

  function gPlan(mode, N, opt) {
    const turns = opt.turns === 'all' ? N : Math.min(N, Math.max(2, +opt.turns || N));
    let R, kinds;
    if (mode === 'sandwich') { R = Math.min(3, N); kinds = ['w', 'd', 'w']; }
    else if (mode === 'master') { R = 1; kinds = ['d']; }
    else if (mode === 'story') { R = turns; kinds = Array(R).fill('w'); }
    else if (mode === 'knock') { R = Math.min(turns, 8); kinds = Array.from({ length: R }, (_, i) => i ? 'c' : 'd'); }
    else if (mode === 'anim') { R = Math.min(turns, 6); kinds = Array(R).fill('f'); }
    else { R = turns; kinds = Array.from({ length: R }, (_, i) => i % 2 ? 'd' : 'w'); }
    const [bw, bd] = SPD[opt.speed] || SPD.normal;
    return kinds.map((k, r) => {
      let base = k === 'w' ? bw : bd;
      if (mode === 'master' || opt.speed === 'inf') return { k, time: 0 };
      if (mode === 'knock') base = Math.max(10, Math.round(bd * Math.pow(.8, r)));
      if (mode === 'anim') base = Math.round(bd * .6);
      if (opt.speed === 'regress') base *= 1.6 - 1.05 * (r / Math.max(1, R - 1));
      if (opt.speed === 'progress') base *= .55 + 1.05 * (r / Math.max(1, R - 1));
      return { k, time: Math.max(8, Math.round(base)) };
    });
  }

  function cleanOp(o) {
    if (!Array.isArray(o)) return null;
    const t = o[0] | 0, col = hexOk(String(o[1]));
    if (t === 5) return [5];
    if (t === 0) return [0, col, clamp(o[2] | 0, 1, 60), typeof o[3] === 'string' ? o[3].slice(0, 40000) : ''];
    if (t === 1) return [1, col, o[2] | 0, o[3] | 0];
    if (t === 2) return [2, col, clamp(o[2] | 0, 1, 60), o[3] | 0, o[4] | 0, o[5] | 0, o[6] | 0];
    if (t === 3 || t === 4) return [t, col, clamp(o[2] | 0, 1, 60), o[3] ? 1 : 0, o[4] | 0, o[5] | 0, o[6] | 0, o[7] | 0];
    return null;
  }
  const cleanOps = a => {
    if (!Array.isArray(a)) return [];
    const r = [];
    for (let i = 0; i < a.length && r.length < 3000; i++) { const o = cleanOp(a[i]); if (o) r.push(o); }
    return r;
  };

  const GP_LOGO = `<svg class="gp-logo" viewBox="0 0 300 120" aria-label="Gartic Phone"><path d="M22 42Q22 14 54 14h192q32 0 32 28v36q0 8-8 10l-4 18H34l-4-18q-8-2-8-10z" fill="#2b1248" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><rect x="92" y="2" width="116" height="30" rx="15" fill="#2b1248" stroke="#fff" stroke-width="5"/><text x="150" y="25" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="25" fill="#2b1248" stroke="#fff" stroke-width="6" paint-order="stroke" stroke-linejoin="round">Gartic</text><text x="146" y="84" text-anchor="middle" font-family="${FONT}" font-weight="900" font-size="58" fill="#fff" stroke="#2b1248" stroke-width="3" letter-spacing="-1">PHONE</text><circle cx="64" cy="66" r="3" fill="#2b1248"/><rect x="82" y="96" width="136" height="16" rx="8" fill="#2b1248" stroke="#fff" stroke-width="4"/></svg>`;
  const HOW = [
    ['1. WRITE A SENTENCE', 'Everybody starts by writing a bizarre sentence for someone else to draw.', '<rect x="20" y="14" width="46" height="58" rx="4" fill="#fff"/><path d="M28 28h30M28 38h30M28 48h18" stroke="#6a38d8" stroke-width="4" stroke-linecap="round"/><path d="M58 76l22-34 8 5-22 34-11 3z" fill="#ffd447" stroke="#2b1248" stroke-width="3" stroke-linejoin="round"/>'],
    ['2. PASS IT ON', 'Your sentence goes to the next player. Yours arrives from the player before you.', '<rect x="10" y="26" width="38" height="46" rx="4" fill="#fff"/><rect x="52" y="20" width="38" height="46" rx="4" fill="#7fe3bd" stroke="#2b1248" stroke-width="3"/><path d="M60 40h22M60 50h14" stroke="#2b1248" stroke-width="4" stroke-linecap="round"/>'],
    ['3. TIME TO DRAW', 'You get a sentence from another player. Draw it before the timer runs out!', '<rect x="16" y="14" width="54" height="50" rx="4" fill="#fff"/><path d="M26 52q10-30 24-4t14-20" stroke="#ff3d6e" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M60 78l18-26 8 5-18 26-10 2z" fill="#ffd447" stroke="#2b1248" stroke-width="3" stroke-linejoin="round"/>'],
    ['4. DESCRIBE IT', 'Now someone else sees only the drawing and must write what they think it is.', '<rect x="14" y="16" width="44" height="38" rx="4" fill="#fff"/><path d="M22 44q8-22 20-2" stroke="#4b6fe0" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="42" y="46" width="48" height="26" rx="8" fill="#7fe3bd" stroke="#2b1248" stroke-width="3"/><path d="M52 56h28M52 63h18" stroke="#2b1248" stroke-width="3.4" stroke-linecap="round"/>'],
    ['5. KEEP PASSING', 'Drawings and descriptions alternate until every chain has visited every player.', '<circle cx="50" cy="44" r="26" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="26 10"/><path d="M72 28l8 2-2 9" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
    ['6. THE ALBUM', 'Watch every chain being replayed stroke by stroke and see how it all went wrong.', '<rect x="14" y="12" width="40" height="22" rx="6" fill="#fff"/><rect x="36" y="40" width="50" height="30" rx="6" fill="#fff"/><path d="M22 36q10-16 20 0" stroke="#ff3d6e" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M45 56h32" stroke="#6a38d8" stroke-width="5" stroke-linecap="round"/>']
  ];

  const GP_CSS = `
.gm-gartic-phone{display:block;position:relative;min-height:600px;padding:0;gap:0;border-radius:20px;overflow:hidden;color:#fff;font-family:${FONT};text-align:left;background:#5b2bb8;transition:background .5s}
.gm-gartic-phone .gp{position:relative;min-height:600px;padding:16px 18px;display:flex;flex-direction:column;background-image:radial-gradient(rgba(255,255,255,.07) 1.6px,transparent 1.8px),var(--bg);background-size:14px 14px,100% 100%;transition:background .5s}
.gm-gartic-phone .gp{--bg:linear-gradient(165deg,#8b43e2 0%,#6a2cc6 50%,#4a1f9f 100%)}
.gm-gartic-phone[data-ph=write] .gp{--bg:linear-gradient(165deg,#7a45e0,#4f27ad)}
.gm-gartic-phone[data-ph=draw] .gp{--bg:linear-gradient(165deg,#e85a63,#b5174c 70%,#8d1250)}
.gm-gartic-phone[data-ph=wait] .gp{--bg:linear-gradient(165deg,#5a45d8,#3a2aa0)}
.gm-gartic-phone[data-ph=album] .gp{--bg:linear-gradient(165deg,#5c76e6 0%,#6a3bd0 55%,#2f9cd8 100%)}
.gm-gartic-phone *{box-sizing:border-box}
.gm-gartic-phone h1,.gm-gartic-phone h2,.gm-gartic-phone h3,.gm-gartic-phone p{margin:0}
.gm-gartic-phone .gp-tb{position:absolute;left:0;right:0;top:0;height:7px;z-index:6;background:rgba(0,0,0,.25)}
.gm-gartic-phone .gp-tb i{display:block;height:100%;width:100%;transform-origin:0 0;background:linear-gradient(90deg,#61ffc9,#ffe36a);border-radius:0 6px 6px 0}
.gm-gartic-phone .gp-tb.low i{background:linear-gradient(90deg,#ff5d73,#ff9a5d)}
.gm-gartic-phone .gp-btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:52px;padding:0 26px;border:0;border-radius:11px;background:#fff;color:#321466;font:900 18px/1 ${FONT};letter-spacing:.03em;text-transform:uppercase;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.28);transition:transform .12s,box-shadow .12s,filter .15s}
.gm-gartic-phone .gp-btn:hover{transform:translateY(-2px);box-shadow:0 7px 0 rgba(0,0,0,.28)}
.gm-gartic-phone .gp-btn:active{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.28)}
.gm-gartic-phone .gp-btn:disabled{opacity:.45;cursor:default;transform:none;box-shadow:0 5px 0 rgba(0,0,0,.28)}
.gm-gartic-phone .gp-btn.ghost{background:rgba(255,255,255,.1);color:#fff;border:2px solid rgba(255,255,255,.35);box-shadow:none;height:42px;font-size:14px;padding:0 16px}
.gm-gartic-phone .gp-btn.ghost:hover{background:rgba(255,255,255,.2);transform:none;box-shadow:none}
.gm-gartic-phone .gp-btn.sm{height:42px;font-size:15px;padding:0 18px}
.gm-gartic-phone .gp-btn.go{background:#5df0b5;color:#0b3d2c}
.gm-gartic-phone .gp-h{font:900 22px/1 ${FONT};letter-spacing:.02em;text-transform:uppercase;color:#61ffc9;-webkit-text-stroke:5px #1f0b4e;paint-order:stroke fill;text-align:center}
.gm-gartic-phone .gp-panel{background:rgba(38,10,92,.5);border:2px solid rgba(255,255,255,.13);border-radius:16px;padding:14px;min-width:0}
.gm-gartic-phone .gp-logo{display:block;width:min(260px,56%);height:auto;margin:0 auto;filter:drop-shadow(0 6px 0 rgba(0,0,0,.2))}
.gm-gartic-phone .gp-title{display:flex;flex-direction:column;gap:18px;flex:1;justify-content:center}
.gm-gartic-phone .gp-tcols{display:grid;grid-template-columns:1.1fr 1fr;gap:16px}
.gm-gartic-phone .gp-prof{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}
.gm-gartic-phone .gp-avbtn{position:relative;border:0;background:none;padding:0;cursor:pointer;line-height:0;transition:transform .2s}
.gm-gartic-phone .gp-avbtn:hover{transform:scale(1.05) rotate(-2deg)}
.gm-gartic-phone .gp-avbtn .gp-rr{position:absolute;right:-4px;bottom:-4px;width:38px;height:38px;border-radius:50%;background:#fff;color:#2b1248;display:grid;place-items:center;border:3px solid #2b1248}
.gm-gartic-phone .gp-nm{font:900 24px/1.1 ${FONT};text-transform:uppercase;letter-spacing:.02em}
.gm-gartic-phone .gp-sub{font-weight:700;opacity:.8;font-size:14px;line-height:1.4;max-width:32ch}
.gm-gartic-phone .gp-prof .gp-btn{width:min(280px,100%)}
.gm-gartic-phone .gp-how{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center}
.gm-gartic-phone .gp-slide{display:flex;flex-direction:column;align-items:center;gap:8px;min-height:190px;animation:gpIn .45s}
.gm-gartic-phone .gp-slide svg{width:130px;height:104px}
.gm-gartic-phone .gp-slide b{font:900 17px/1.1 ${FONT};letter-spacing:.02em}
.gm-gartic-phone .gp-slide span{font-weight:700;font-size:14px;line-height:1.4;opacity:.9;max-width:30ch}
.gm-gartic-phone .gp-dots{display:flex;gap:12px}
.gm-gartic-phone .gp-dots i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.35);cursor:pointer}
.gm-gartic-phone .gp-dots i.on{background:#fff;box-shadow:0 0 0 3px rgba(255,255,255,.3)}
@keyframes gpIn{from{opacity:0;transform:translateY(8px)}}
.gm-gartic-phone .gp-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:56px;position:relative}
.gm-gartic-phone .gp-top .gp-logo{position:absolute;left:50%;top:0;transform:translateX(-50%);width:120px}
.gm-gartic-phone .gp-lcols{display:grid;grid-template-columns:minmax(210px,.8fr) 1.7fr;gap:14px;margin:14px 0;flex:1;min-height:0}
.gm-gartic-phone .gp-plist{display:flex;flex-direction:column;gap:8px;margin-top:12px;max-height:370px;overflow:auto;padding-right:2px}
.gm-gartic-phone .gp-pr{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:30px;background:rgba(210,200,240,.92);color:#2b1248;font:900 15px/1 ${FONT};text-transform:uppercase;min-width:0}
.gm-gartic-phone .gp-pr span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-gartic-phone .gp-pr.me{background:#9cf5d2}
.gm-gartic-phone .gp-pr.gone{opacity:.45}
.gm-gartic-phone .gp-pr .crown{width:26px;height:26px;border-radius:50%;background:#6e4bc5;color:#fff;display:grid;place-items:center;flex:none}
.gm-gartic-phone .gp-pr.empty{background:rgba(255,255,255,.08);color:rgba(255,255,255,.5);border:2px dashed rgba(255,255,255,.18)}
.gm-gartic-phone .av{display:block;flex:none;border-radius:50%}
.gm-gartic-phone .gp-tabs{display:flex;gap:4px;margin:-14px -14px 12px;border-radius:14px 14px 0 0;overflow:hidden}
.gm-gartic-phone .gp-tabs b{flex:1;text-align:center;padding:14px 8px;font:900 18px/1 ${FONT};letter-spacing:.03em;background:rgba(20,5,60,.35);color:rgba(255,255,255,.75);cursor:pointer}
.gm-gartic-phone .gp-tabs b.on{background:transparent;color:#61ffc9}
.gm-gartic-phone .gp-presets{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.gm-gartic-phone .gp-pre{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 6px 8px;border:3px solid transparent;border-radius:10px;background:rgba(212,204,238,.92);color:#2b1248;font:900 14px/1.1 ${FONT};text-transform:uppercase;cursor:pointer;transition:transform .15s}
.gm-gartic-phone .gp-pre svg{width:56px;height:56px}
.gm-gartic-phone .gp-pre:hover:not(:disabled){transform:translateY(-2px)}
.gm-gartic-phone .gp-pre.on{background:#f0eefc;border-color:#3de6a2}
.gm-gartic-phone .gp-pre:disabled{cursor:default}
.gm-gartic-phone .gp-mdesc{margin-top:10px;font-weight:700;font-size:13.5px;line-height:1.45;opacity:.9}
.gm-gartic-phone .gp-set{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}
.gm-gartic-phone .gp-set label{display:flex;flex-direction:column;gap:6px;font:900 13px/1 ${FONT};letter-spacing:.05em;text-transform:uppercase;color:#9df6d6}
.gm-gartic-phone .gp-set select{height:44px;border-radius:10px;border:2px solid rgba(255,255,255,.3);background:rgba(20,5,60,.5);color:#fff;font:800 15px ${FONT};padding:0 10px}
.gm-gartic-phone .gp-set select:disabled{opacity:.6}
.gm-gartic-phone .gp-foot{display:flex;justify-content:center;gap:16px;flex-wrap:wrap}
.gm-gartic-phone .gp-foot .gp-btn{min-width:200px}
.gm-gartic-phone .gp-hint{align-self:center;font-weight:800;font-size:14px;opacity:.85}
.gm-gartic-phone .gp-task{position:relative;flex:1;display:flex;flex-direction:column;justify-content:center}
.gm-gartic-phone .gp-step{position:absolute;left:0;top:-4px;font:900 34px/1 ${FONT};text-shadow:0 3px 0 rgba(0,0,0,.25);z-index:2}
.gm-gartic-phone .gp-clock{position:absolute;right:0;top:-6px;width:58px;height:58px;z-index:2}
.gm-gartic-phone .gp-clock svg{width:100%;height:100%}
.gm-gartic-phone .gp-clock b{position:absolute;inset:0;display:grid;place-items:center;font:900 15px ${FONT};color:#3a0f4a}
.gm-gartic-phone .gp-leave{position:absolute;left:0;bottom:-4px;z-index:3;opacity:.8}
.gm-gartic-phone .np{background:#3c1b78;border-radius:10px;box-shadow:0 8px 0 rgba(0,0,0,.25);padding-bottom:6px;min-width:0}
.gm-gartic-phone .np-head{position:relative;background:#4b1d90;border-radius:10px 10px 0 0;padding:14px 12px 12px;text-align:center;border-bottom:4px solid #2b1052}
.gm-gartic-phone .np-head .ring{position:absolute;top:-14px;width:14px;height:36px;border-radius:9px;background:linear-gradient(90deg,#fff,#cfd3ff);border:2px solid #2b1052}
.gm-gartic-phone .np-head .ring.l{left:22%}.gm-gartic-phone .np-head .ring.r{right:22%}
.gm-gartic-phone .np-head small{display:block;font:900 13px/1 ${FONT};letter-spacing:.05em;color:#61ffc9;text-transform:uppercase}
.gm-gartic-phone .np-head h2{font:900 clamp(15px,2.4vw,22px)/1.15 ${FONT};text-transform:uppercase;letter-spacing:.02em;margin-top:4px;word-break:break-word}
.gm-gartic-phone .np-body{display:flex;gap:8px;padding:6px 6px 0;align-items:flex-start}
.gm-gartic-phone .np-body .dp-cv{flex:1;border-radius:2px;box-shadow:0 4px 0 #ddd,0 7px 0 #bbb}
.gm-gartic-phone .np-ref{flex:0 0 34%;min-width:0}
.gm-gartic-phone .np-ref small{display:block;font:900 11px ${FONT};letter-spacing:.06em;margin-bottom:3px;color:#61ffc9;text-transform:uppercase}
.gm-gartic-phone .np-ref .dp-cv{width:100%;box-shadow:none;border-radius:2px}
.gm-gartic-phone .np-write{padding:14px 12px 10px;display:flex;flex-direction:column;gap:12px;align-items:stretch}
.gm-gartic-phone .np-write .dp-cv{max-width:560px;margin:0 auto}
.gm-gartic-phone .gp-wrow{display:flex;gap:10px;align-items:stretch}
.gm-gartic-phone .gp-in{flex:1;min-width:0;height:60px;border-radius:10px;border:3px solid #7c5bd6;background:#fff;color:#2b1248;font:800 20px ${FONT};padding:0 16px;outline:0}
.gm-gartic-phone .gp-in::placeholder{color:#9a86c8}
.gm-gartic-phone .gp-in:focus{border-color:#3de6a2}
.gm-gartic-phone .gp-in.shake{animation:gpShake .35s}
@keyframes gpShake{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
.gm-gartic-phone .gp-dice{width:60px;border-radius:10px;border:3px solid #7c5bd6;background:#ece6ff;color:#4b1d90;cursor:pointer;display:grid;place-items:center}
.gm-gartic-phone .gp-dice:hover{background:#fff}
.gm-gartic-phone .gp-prompt{background:#f5f0ff;color:#2b1248;border-radius:12px;padding:16px 18px;font:900 clamp(18px,2.8vw,26px)/1.25 ${FONT};text-align:center;text-transform:none}
.gm-gartic-phone .gp-donebar{display:flex;justify-content:flex-end}
.gm-gartic-phone .dp-act.gp-btn{width:100%;justify-content:flex-start;gap:14px;background:#f4d9ea;height:54px;color:#321466}
.gm-gartic-phone .dp-act.gp-btn svg{width:34px;height:34px;padding:5px;border-radius:50%;background:#2b1248;color:#61ffc9;flex:none}
.gm-gartic-phone .dp-act.gp-btn span{flex:1;text-align:center}
.gm-gartic-phone .gp-wait{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center}
.gm-gartic-phone .gp-wait .gp-h{font-size:30px}
.gm-gartic-phone .gp-wgrid{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;max-width:640px}
.gm-gartic-phone .gp-wp{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;width:84px;font:900 12px/1.1 ${FONT};text-transform:uppercase;text-align:center}
.gm-gartic-phone .gp-wp .av{opacity:.45;transition:opacity .3s,transform .3s}
.gm-gartic-phone .gp-wp.ok .av{opacity:1;transform:scale(1.06)}
.gm-gartic-phone .gp-wp em{position:absolute;right:10px;top:34px;width:26px;height:26px;border-radius:50%;background:#3de6a2;color:#0b3d2c;display:none;place-items:center;border:3px solid #2b1248}
.gm-gartic-phone .gp-wp.ok em{display:grid}
.gm-gartic-phone .gp-wp span{max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-gartic-phone .gp-ov{position:absolute;inset:0;z-index:8;display:grid;place-items:center;background:rgba(40,10,90,.92);animation:gpFade .3s}
@keyframes gpFade{from{opacity:0}}
.gm-gartic-phone .gp-burst{position:absolute;inset:-60%;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.13) 0 9deg,transparent 9deg 18deg);animation:gpSpin 12s linear infinite}
@keyframes gpSpin{to{transform:rotate(360deg)}}
.gm-gartic-phone .gp-card{position:relative;display:flex;align-items:center;gap:26px;animation:gpPop .5s cubic-bezier(.2,1.4,.4,1)}
@keyframes gpPop{from{transform:scale(.6) rotate(-4deg);opacity:0}}
.gm-gartic-phone .gp-card .tag{display:inline-block;background:#fff;color:#2b1248;font:900 22px ${FONT};padding:8px 20px;border-radius:6px 14px 14px 6px;box-shadow:6px 6px 0 #ffd447;letter-spacing:.04em}
.gm-gartic-phone .gp-card h2{font:900 clamp(26px,5vw,44px)/1.05 ${FONT};text-transform:uppercase;margin-top:14px;text-shadow:0 4px 0 #1f0b4e}
.gm-gartic-phone .gp-card h2 em{font-style:normal;color:#61ffc9}
.gm-gartic-phone .gp-cd{position:relative;width:130px;height:130px;display:grid;place-items:center;font:900 72px ${FONT};transform:rotate(45deg);background:#fff;color:#2b1248;border-radius:22px;box-shadow:8px 8px 0 #ff5d73;animation:gpPop .4s}
.gm-gartic-phone .gp-cd b{transform:rotate(-45deg)}
.gm-gartic-phone .al-cols{display:grid;grid-template-columns:minmax(190px,.7fr) 2fr;gap:14px;flex:1;min-height:0;margin-top:8px}
.gm-gartic-phone .al-list{display:flex;flex-direction:column;gap:8px;overflow:auto;max-height:470px}
.gm-gartic-phone .al-pl{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:30px;border:0;background:rgba(255,255,255,.16);color:#fff;font:900 14px/1 ${FONT};text-transform:uppercase;cursor:pointer;text-align:left;min-width:0}
.gm-gartic-phone .al-pl span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gm-gartic-phone .al-pl.on{background:#9cf5d2;color:#2b1248}
.gm-gartic-phone .al-pl.seen::after{content:'';width:9px;height:9px;border-radius:50%;background:#61ffc9;flex:none}
.gm-gartic-phone .al-pl.on.seen::after{background:#2b8c68}
.gm-gartic-phone .al-main{display:flex;flex-direction:column;gap:10px;min-width:0;min-height:0}
.gm-gartic-phone .al-box{flex:1;overflow:auto;max-height:430px;padding:14px;border-radius:14px;background:rgba(36,20,110,.55);scroll-behavior:smooth}
.gm-gartic-phone .al-row{display:flex;gap:10px;margin-bottom:18px;animation:gpIn .4s}
.gm-gartic-phone .al-bd{flex:1;min-width:0}
.gm-gartic-phone .al-bd>b{display:block;font:900 12.5px/1 ${FONT};text-transform:uppercase;letter-spacing:.03em;color:#e2d6ff;margin:2px 0 5px}
.gm-gartic-phone .al-bub{position:relative;background:#fff;color:#2b1248;border-radius:3px 10px 10px 10px;padding:10px 14px;font:800 clamp(15px,2.2vw,19px)/1.3 ${FONT};max-width:min(100%,560px);word-wrap:break-word;box-shadow:0 3px 0 rgba(0,0,0,.2)}
.gm-gartic-phone .al-bub.art{padding:0;overflow:hidden;line-height:0;width:min(100%,560px)}
.gm-gartic-phone .al-sep{display:flex;align-items:center;gap:12px;margin:6px 0 16px;font:900 12px ${FONT};letter-spacing:.08em;color:rgba(255,255,255,.7)}
.gm-gartic-phone .al-sep::before,.gm-gartic-phone .al-sep::after{content:'';flex:1;height:2px;background:rgba(255,255,255,.3)}
.gm-gartic-phone .al-ctl{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:center}
.gm-gartic-phone .al-fps{display:flex;gap:6px;margin-top:8px}
.gm-gartic-phone .al-fps button{border:0;border-radius:8px;padding:6px 10px;font:900 12px ${FONT};background:rgba(255,255,255,.2);color:#fff;cursor:pointer}
.gm-gartic-phone .al-fps button.on{background:#fff;color:#2b1248}
.gm-gartic-phone .gp-msg{flex:1;display:flex;flex-direction:column;gap:16px;align-items:center;justify-content:center;text-align:center}
.gm-gartic-phone .gp-msg p{font-weight:800;font-size:16px;max-width:36ch;opacity:.9}
@media (max-width:700px){
.gm-gartic-phone .gp{padding:12px 10px}
.gm-gartic-phone .gp-tcols,.gm-gartic-phone .gp-lcols,.gm-gartic-phone .al-cols{grid-template-columns:minmax(0,1fr)}
.gm-gartic-phone .gp-presets{grid-template-columns:repeat(2,1fr)}
.gm-gartic-phone .gp-step{font-size:26px}
.gm-gartic-phone .gp-clock{width:46px;height:46px}
.gm-gartic-phone .al-list{flex-direction:row;max-height:none}
.gm-gartic-phone .al-pl{flex:none}
.gm-gartic-phone .gp-set{grid-template-columns:1fr}
.gm-gartic-phone .gp-card{flex-direction:column;text-align:center}
.gm-gartic-phone .np-ref{flex-basis:30%}
}
${padCss('.gm-gartic-phone')}`;

  const sysAv = px => `<svg class="av" viewBox="0 0 100 100" width="${px}" height="${px}"><circle cx="50" cy="50" r="49" fill="#fff"/><circle cx="50" cy="50" r="45" fill="#ffb54a"/><g stroke="${OUT}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M24 70V44q0-12 14-12h24q14 0 14 12v26z" fill="#9a5be0"/><rect x="32" y="40" width="36" height="22" rx="6" fill="#7fe3bd"/><circle cx="50" cy="51" r="6" fill="#fff"/><path d="M20 74h60v6H20z" fill="#5b2bb8"/></g><circle cx="50" cy="50" r="45" fill="none" stroke="${OUT}" stroke-width="3"/></svg>`;
  const hashAv = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % AV_N; };
  const CROWN = '<i class="crown"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/></svg></i>';
  const CHECK = '<em><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></em>';
  const DICE = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><circle cx="15" cy="15" r="1.4" fill="currentColor"/><circle cx="15" cy="9" r="1.4" fill="currentColor"/><circle cx="9" cy="15" r="1.4" fill="currentColor"/></svg>';
  const pie = f => {
    if (f >= .999) return 'M18 3a15 15 0 1 0 .01 0z';
    if (f <= .001) return '';
    const a = f * TAU - Math.PI / 2;
    return `M18 18L18 3A15 15 0 ${f > .5 ? 1 : 0} 1 ${(18 + 15 * Math.cos(a)).toFixed(2)} ${(18 + 15 * Math.sin(a)).toFixed(2)}Z`;
  };
  const CLOCK = '<div class="gp-clock"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="17" fill="#fff"/><circle cx="18" cy="18" r="15" fill="#e7d4f2"/><path class="pie" d="M18 3a15 15 0 1 0 .01 0z" fill="#d44f9a"/></svg><b></b></div>';

  function mountGartic(root, api) {
    const M = {
      scene: 'title', tok: 0, seat: -1, pl: [], N: 0, mode: 'normal', opt: { ...OPT_DEF }, lob: null, rd: null, sent: false, pad: null, online: false,
      done: [], albums: [], alN: 0, alMode: 'normal', al: { cur: -1, host: 0, follow: true, seen: {}, rv: 0, skip: false, done: false, rp: null, timer: 0 },
      av: lsGet('gartic:av', Math.floor(Math.random() * AV_N)), dl: 0, dur: 0, low: false, tick: -1, tab: 'pre', how: 0, drawn: (api.load() || {}).drawn | 0, pr: null
    };
    const H = { phase: 'lobby', mode: 'normal', opt: { ...OPT_DEF }, av: {}, players: [], chains: [], plan: [], R: 0, r: -1, sub: new Set(), dl: 0, adv: false, seeded: false, show: 0, N: 0 };
    let P;
    const scr = (ph, html) => {
      M.tok++; M.scene = ph; stopAl();
      if (M.pad) M.pad = null;
      root.dataset.ph = ph === 'lobby' || ph === 'title' || ph === 'msg' ? 'title' : ph;
      if (M.gp) M.gp.remove();
      M.gp = mk('div', 'gp', `<div class="gp-tb"><i></i></div>${html}`);
      root.prepend(M.gp);
      M.dl = 0;
      const tb = q(root, '.gp-tb'); if (tb) tb.style.visibility = 'hidden';
    };
    const stopAl = () => { M.al.rv++; if (M.al.rp) { M.al.rp.stop(); M.al.rp = null; } clearInterval(M.al.timer); clearTimeout(M.al.auto); };
    const sleep = ms => new Promise(r => api.timeout(r, ms));

    function title() {
      M.online = false;
      scr('title', `<div class="gp-title">${GP_LOGO}<div class="gp-tcols">
<div class="gp-panel gp-prof"><button class="gp-avbtn" data-a="av" aria-label="Change character">${avG(M.av, 150)}<span class="gp-rr"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 11-2.6-5.9M20 4v5h-5"/></svg></span></button>
<div class="gp-nm">${esc(myName())}</div><p class="gp-sub">Tap your character to pick another one. Gather 3 to 16 friends and play the telephone game.</p>
<button class="gp-btn" data-a="online">Play online</button><button class="gp-btn ghost" data-a="practice" style="width:min(280px,100%)">Practice drawing</button></div>
<div class="gp-panel gp-how"><h3 class="gp-h">HOW TO PLAY</h3><div class="gp-slide"></div><div class="gp-dots">${HOW.map((x, i) => `<i data-a="how" data-i="${i}"></i>`).join('')}</div></div></div></div>`);
      const paintHow = () => {
        const s = HOW[M.how % HOW.length], sl = q(root, '.gp-slide');
        if (!sl) return;
        sl.innerHTML = `<svg viewBox="0 0 100 90">${s[2]}</svg><b>${s[0]}</b><span>${s[1]}</span>`;
        qa(root, '.gp-dots i').forEach((d, i) => d.classList.toggle('on', i === M.how % HOW.length));
      };
      M.paintHow = paintHow; paintHow();
    }

    async function startOnline() {
      M.online = true;
      scr('msg', '<div class="gp-msg"><h2 class="gp-h">Opening the party…</h2></div>');
      const tok = M.tok;
      const r = await P.open();
      if (!api.alive || tok !== M.tok) return;
      if (!r) { title(); return; }
      H.phase = 'lobby'; H.av[P.me] = M.av;
      scr('msg', '<div class="gp-msg"><h2 class="gp-h">Joining the game…</h2></div>');
      P.up({ t: 'hello', av: M.av });
      if (P.hub) pushLob();
    }
    const lobPlayers = () => P.players().filter(p => p.inGame !== false).map(p => ({ id: p.id, n: p.name, av: H.av[p.id] != null ? H.av[p.id] : hashAv(p.id), lead: p.id === P.leader() }));
    function pushLob() {
      if (!P.hub || H.phase !== 'lobby') return;
      P.bcast({ t: 'lob', pl: lobPlayers(), mode: H.mode, opt: H.opt, size: P.r ? P.r.size : 16, lead: P.leader() });
    }

    function lobby() {
      const L = M.lob;
      if (!L) return;
      const lead = L.lead === P.me, mode = L.mode, o = L.opt;
      const empties = Math.min(Math.max(0, L.size - L.pl.length), 4);
      const sel = (k, opts) => `<select data-set="${k}" ${lead ? '' : 'disabled'}>${opts.map(([v, n]) => `<option value="${v}" ${String(o[k]) === String(v) ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
      const can = lead && L.pl.length >= 3;
      scr('lobby', `<div class="gp-top"><button class="gp-btn ghost" data-a="back">‹ ${P.hub ? 'Party' : 'Leave'}</button>${GP_LOGO}<span></span></div>
<div class="gp-lcols"><div class="gp-panel"><h3 class="gp-h">PLAYERS ${L.pl.length}/${L.size}</h3><div class="gp-plist">${L.pl.map(p => `<div class="gp-pr ${p.id === P.me ? 'me' : ''}">${avG(p.av, 40)}<span>${esc(p.n)}</span>${p.lead ? CROWN : ''}</div>`).join('')}${Array.from({ length: empties }, () => '<div class="gp-pr empty"><span>EMPTY</span></div>').join('')}</div></div>
<div class="gp-panel"><div class="gp-tabs"><b data-a="tab" data-v="pre" class="${M.tab === 'pre' ? 'on' : ''}">PRESETS</b><b data-a="tab" data-v="cus" class="${M.tab === 'cus' ? 'on' : ''}">CUSTOM SETTINGS</b></div>
${M.tab === 'pre' ? `<div class="gp-presets">${Object.keys(GMODES).map(k => `<button class="gp-pre ${k === mode ? 'on' : ''}" data-a="mode" data-v="${k}" ${lead ? '' : 'disabled'}><svg viewBox="0 0 64 64">${GM_IC[k]}</svg>${GMODES[k].n}</button>`).join('')}</div>`
        : `<div class="gp-set"><label>Time${sel('speed', Object.keys(SPD_N).map(k => [k, SPD_N[k]]))}</label><label>Turns${sel('turns', [['all', 'All'], ...[3, 4, 5, 6, 8, 10].map(n => [n, n + ' turns'])])}</label><label>Album${sel('album', [['manual', 'Leader picks next'], ['auto', 'Automatic']])}</label><label>Mode${sel('mode', Object.keys(GMODES).map(k => [k, GMODES[k].n]))}</label></div>`}
<p class="gp-mdesc"><b>${GMODES[mode].n}.</b> ${GMODES[mode].d}</p></div></div>
<div class="gp-foot"><button class="gp-btn" data-a="invite">Invite</button>${lead ? `<button class="gp-btn go" data-a="start" ${can ? '' : 'disabled'}>Start</button>` : '<span class="gp-hint">Waiting for the leader to start…</span>'}</div>`);
    }

    function begin() {
      const pl = lobPlayers();
      if (pl.length < 3 || H.phase !== 'lobby') return;
      H.phase = 'play'; H.mode = H.mode in GMODES ? H.mode : 'normal';
      H.players = pl.map(p => ({ id: p.id, n: p.n, av: p.av, gone: false }));
      H.N = pl.length; H.plan = gPlan(H.mode, H.N, H.opt); H.R = H.plan.length; H.r = -1;
      H.seeded = H.mode === 'knock' || H.mode === 'anim' || H.mode === 'master';
      H.chains = Array.from({ length: H.N }, () => H.seeded ? [{ by: -1, k: 't', v: randPrompt() }] : []);
      H.players.forEach((p, i) => P.to(p.id, { t: 'go', seat: i, pl: H.players.map(x => ({ n: x.n, av: x.av })), mode: H.mode, opt: H.opt, N: H.N, R: H.R }));
      api.timeout(() => { if (H.phase === 'play' && H.r < 0) startRound(); }, 3900);
    }
    const seatOf = id => H.players.findIndex(p => p.id === id);
    const chainOf = (s, r) => ((s - r) % H.N + H.N) % H.N;
    const off = () => H.seeded ? 1 : 0;
    function roundMsg(s) {
      const r = H.r, rd = H.plan[r], ch = H.chains[chainOf(s, r)], prev = ch[r - 1 + off()];
      const m = { t: 'rd', r, R: H.R, k: rd.k, time: rd.time, mode: H.mode };
      if (rd.k === 'w') { if (prev) m[prev.k === 't' ? 'text' : 'ops'] = prev.v; }
      else if (rd.k === 'd') { if (prev) m.text = prev.v; }
      else if (rd.k === 'c') { m.ops = prev ? prev.v : []; }
      else if (rd.k === 'f') { m.text = ch[0] ? ch[0].v : ''; if (prev && prev.k === 'd') m.ops = prev.v; }
      return m;
    }
    function autoFill(s) {
      const r = H.r, rd = H.plan[r], c = chainOf(s, r), ch = H.chains[c];
      if (ch[r + off()]) return;
      ch[r + off()] = { by: s, k: rd.k === 'w' ? 't' : 'd', v: rd.k === 'w' ? (r === 0 ? randPrompt() : '…') : [] };
      H.sub.add(s);
    }
    function startRound() {
      H.r++;
      if (H.r >= H.R) return finish();
      const rd = H.plan[H.r];
      H.sub = new Set(); H.adv = false;
      H.dl = rd.time ? Date.now() + 1900 + rd.time * 1000 : 0;
      H.players.forEach((p, s) => { if (p.gone) autoFill(s); else P.to(p.id, roundMsg(s)); });
      P.bcast({ t: 'dn', d: [...H.sub] });
      checkAll();
    }
    function checkAll() {
      if (H.phase !== 'play' || H.adv) return;
      if (H.players.every((p, s) => p.gone || H.sub.has(s))) { H.adv = true; api.timeout(() => { if (H.phase === 'play') startRound(); }, 700); }
    }
    function onSub(d, from) {
      const s = seatOf(from);
      if (H.phase !== 'play' || s < 0 || d.r !== H.r || H.sub.has(s)) return;
      const rd = H.plan[H.r], c = chainOf(s, H.r);
      const v = rd.k === 'w' ? tame(cleanText(d.v, 100)) || (H.r === 0 ? randPrompt() : '…') : cleanOps(d.v);
      H.chains[c][H.r + off()] = { by: s, k: rd.k === 'w' ? 't' : 'd', v };
      H.sub.add(s);
      P.bcast({ t: 'dn', d: [...H.sub] });
      checkAll();
    }
    function hostTick() {
      if (H.phase !== 'play' || H.adv || !H.dl || Date.now() < H.dl + 3800) return;
      H.players.forEach((p, s) => autoFill(s));
      checkAll();
    }
    function finish() {
      H.phase = 'album'; H.show = 0;
      const pl = H.players.map(p => ({ n: p.n, av: p.av, gone: p.gone }));
      P.bcast({ t: 'alb0', pl, mode: H.mode, opt: H.opt, n: H.N });
      H.chains.forEach((ch, i) => P.bcast({ t: 'alb', i, e: ch.map(e => [e.by, e.k, e.v]) }));
      P.bcast({ t: 'show', c: 0 });
    }
    function snapFor(id) {
      const s = seatOf(id);
      if (H.phase === 'lobby') return pushLob();
      if (s < 0) return;
      P.to(id, { t: 'go', seat: s, pl: H.players.map(x => ({ n: x.n, av: x.av })), mode: H.mode, opt: H.opt, N: H.N, R: H.R, re: 1 });
      if (H.phase === 'play' && H.r >= 0) {
        const m = roundMsg(s);
        m.re = 1; m.time = H.dl ? Math.max(5, Math.round((H.dl - Date.now()) / 1000)) : 0; m.sub = H.sub.has(s);
        P.to(id, m);
        P.to(id, { t: 'dn', d: [...H.sub] });
      } else if (H.phase === 'album') {
        P.to(id, { t: 'alb0', pl: H.players.map(p => ({ n: p.n, av: p.av, gone: p.gone })), mode: H.mode, opt: H.opt, n: H.N });
        H.chains.forEach((ch, i) => P.to(id, { t: 'alb', i, e: ch.map(e => [e.by, e.k, e.v]) }));
        P.to(id, { t: 'show', c: H.show });
      }
    }
    function onHost(d, from) {
      const lead = from === P.leader();
      if (d.t === 'hello') { H.av[from] = ((d.av | 0) % AV_N + AV_N) % AV_N; pushLob(); if (H.phase !== 'lobby') snapFor(from); }
      else if (d.t === 'set' && lead && H.phase === 'lobby') {
        if (GMODES[d.mode]) H.mode = d.mode;
        const o = d.opt || {};
        if (SPD[o.speed]) H.opt.speed = o.speed;
        if (o.turns === 'all' || (+o.turns >= 2 && +o.turns <= 16)) H.opt.turns = o.turns === 'all' ? 'all' : +o.turns;
        if (o.album === 'auto' || o.album === 'manual') H.opt.album = o.album;
        pushLob();
      }
      else if (d.t === 'start' && lead) begin();
      else if (d.t === 'sub') onSub(d, from);
      else if (d.t === 'show' && lead && H.phase === 'album' && d.c >= 0 && d.c < H.N) { H.show = d.c | 0; P.bcast({ t: 'show', c: H.show }); }
      else if (d.t === 'again' && lead && H.phase === 'album') { H.phase = 'lobby'; pushLob(); }
    }
    function onLeave(p) {
      if (H.phase === 'lobby') { delete H.av[p.id]; return pushLob(); }
      const s = seatOf(p.id);
      if (s < 0 || H.players[s].gone) return;
      H.players[s].gone = true;
      P.bcast({ t: 'gone', s });
      if (H.phase === 'play') {
        if (H.players.filter(x => !x.gone).length < 2) { H.players.forEach((x, i) => autoFill(i)); H.adv = true; api.timeout(() => { H.r = H.R; finish(); }, 300); return; }
        autoFill(s); P.bcast({ t: 'dn', d: [...H.sub] }); checkAll();
      }
    }

    function clockTick() {
      if (!M.dl) return;
      const rem = Math.max(0, (M.dl - performance.now()) / 1000), f = M.dur ? rem / M.dur : 1;
      const tb = q(root, '.gp-tb'), pe = q(root, '.pie'), b = q(root, '.gp-clock b');
      if (tb) { tb.style.visibility = 'visible'; tb.firstChild.style.transform = `scaleX(${f.toFixed(4)})`; tb.classList.toggle('low', rem < 10); }
      if (pe) pe.setAttribute('d', pie(f));
      if (b) b.textContent = Math.ceil(rem);
      const ts = Math.ceil(rem);
      if (rem < 6 && ts !== M.tick && rem > 0) { M.tick = ts; api.sfx('tick'); }
      if (rem <= 0 && M.rd && !M.sent && M.scene !== 'wait') submit(true);
      if (rem <= 0) M.dl = 0;
    }
    api.loop(() => clockTick());

    function cardText(d) {
      if (d.k === 'w') return d.r === 0 ? [d.mode === 'story' ? 'STORY TIME' : 'STEP 1', d.mode === 'story' ? 'START A <em>STORY</em>' : 'EVERYONE <em>WRITES</em> A SENTENCE'] : d.mode === 'story' ? ['KEEP GOING', 'CONTINUE THE <em>STORY</em>'] : ['DESCRIBE!', 'WRITE WHAT YOU <em>SEE</em>'];
      if (d.k === 'c') return ['KNOCK-OFF', '<em>COPY</em> THE DRAWING'];
      if (d.k === 'f') return ['ANIMATE!', 'DRAW THE NEXT <em>FRAME</em>'];
      return ['STEP ' + (d.r + 1), 'TIME TO <em>DRAW!</em>'];
    }
    async function cardScene(d) {
      const [tag, h] = cardText(d);
      scr('card', `<div class="gp-ov" style="background:transparent"><div class="gp-burst"></div><div class="gp-card"><div>${avG(M.av, 150)}</div><div><span class="tag">${tag}</span><h2>${h}</h2></div></div></div>`);
      root.dataset.ph = d.k === 'w' ? 'write' : 'draw';
      api.sfx('pop');
    }
    function startTimer(d) {
      M.dur = d.time || 0; M.dl = d.time ? performance.now() + d.time * 1000 : 0; M.tick = -1;
      const b = q(root, '.gp-clock b'); if (b && !d.time) b.textContent = '∞';
    }
    const head = (small, big) => `<div class="np-head"><i class="ring l"></i><i class="ring r"></i><small>${small}</small><h2>${big}</h2></div>`;
    const stepHtml = d => d.practice ? '' : `<div class="gp-step">${d.r + 1}/${d.R}</div>${CLOCK}`;
    const leaveBtn = () => M.online ? '<button class="gp-btn ghost gp-leave sm" data-a="leave">Leave</button>' : '';

    function writeScene(d) {
      const prevTxt = d.text != null, prevArt = !!d.ops;
      const hs = d.r === 0 ? 'STEP 1' : 'STEP ' + (d.r + 1), ttl = d.r === 0 ? (d.mode === 'story' ? 'START A STORY' : 'WRITE A WEIRD SENTENCE') : prevArt ? 'DESCRIBE THIS DRAWING' : 'CONTINUE THE STORY';
      scr('write', `<div class="gp-task">${stepHtml(d)}<div class="np">${head(hs, ttl)}<div class="np-write">${prevArt ? '<div class="wv"></div>' : prevTxt ? `<div class="gp-prompt">${esc(d.text)}</div>` : '<div class="gp-prompt" style="font-size:16px;font-weight:800">Write something funny for the next player to draw.<br>Be creative: weird, specific and silly sentences work best!</div>'}
<div class="gp-wrow"><input class="gp-in" maxlength="100" autocomplete="off" spellcheck="true" placeholder="${prevArt ? 'Type your description for this scene here...' : d.mode === 'story' ? 'Write what happens next...' : 'Type your sentence here...'}"><button class="gp-dice" data-a="dice" title="Random sentence" aria-label="Random sentence">${DICE}</button></div>
<div class="gp-donebar"><button class="gp-btn" data-a="done">Done!</button></div></div></div>${leaveBtn()}</div>`);
      if (prevArt) { const v = viewer(800, 450, 1); v.board.setOps(cleanOps(d.ops)); q(root, '.wv').replaceWith(v.el); v.el.classList.add('dp-view'); }
      const inp = q(root, '.gp-in');
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(false); } e.stopPropagation(); });
      inp.addEventListener('keyup', e => e.stopPropagation());
      setTimeout(() => { if (api.alive) inp.focus({ preventScroll: true }); }, 60);
      startTimer(d);
    }
    function drawScene(d) {
      const k = d.k, copy = k === 'c', frame = k === 'f';
      const pad = createPad({ w: 800, h: 450, sc: 2, layout: 'g', sizes: [2, 5, 9, 16, 28], tools: ['pen', 'eraser', 'rect', 'ell', 'rectF', 'ellF', 'line', 'fill', 'undo', 'redo'] }, api);
      const ttl = frame ? 'FRAME ' + (d.r + 1) + ' OF ' + d.R : copy ? 'COPY THE DRAWING' : d.practice ? 'FREE DRAWING' : 'HEY, IT\'S TIME TO DRAW!';
      const big = copy ? 'MAKE IT LOOK THE SAME' : esc(d.text || '');
      scr('draw', `<div class="gp-task">${stepHtml(d)}<div class="gp-padhost"></div>${leaveBtn()}</div>`);
      const np = mk('div', 'np', head(ttl, big)), body = mk('div', 'np-body');
      if (copy) {
        const rf = mk('div', 'np-ref', '<small>Copy this</small>'), v = viewer(800, 450, 1);
        v.board.setOps(cleanOps(d.ops)); rf.append(v.el); body.append(rf);
      }
      body.append(pad.cvw); np.append(body); pad.stage.append(np);
      if (frame && d.ops) pad.ghost(cleanOps(d.ops));
      const done = mk('button', 'gp-btn dp-act', icon('check') + '<span>Done!</span>');
      done.dataset.a = 'done'; pad.el.append(done);
      q(root, '.gp-padhost').append(pad.el);
      M.pad = pad; pad.refresh();
      startTimer(d);
    }
    function waitScene() {
      scr('wait', `<div class="gp-wait"><h2 class="gp-h">WAITING FOR THE OTHERS…</h2><div class="gp-wgrid">${M.pl.map((p, i) => `<div class="gp-wp ${M.done.includes(i) ? 'ok' : ''}">${avG(p.av, 62)}${CHECK}<span>${esc(p.n)}</span></div>`).join('')}</div><p class="gp-sub">${M.rd && M.rd.time ? 'The round ends when everybody is done or time is up.' : 'Take your time. The round ends when everybody is done.'}</p></div><div class="gp-top" style="position:absolute;right:18px;top:12px">${CLOCK}</div>${leaveBtn()}`);
    }
    function taskScene(d) {
      M.rd = d; M.sent = !!d.sub;
      if (d.sub) { waitScene(); return; }
      if (d.k === 'w') writeScene(d); else drawScene(d);
    }
    function submit(auto) {
      const d = M.rd;
      if (!d || M.sent) return;
      let v;
      if (d.practice) return practiceDone();
      if (d.k === 'w') {
        const inp = q(root, '.gp-in');
        v = cleanText(inp ? inp.value : '', 100);
        if (!v && !auto) { inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); api.sfx('bad'); return; }
      } else { v = M.pad ? M.pad.ops.slice() : []; M.drawn++; api.score(M.drawn); api.save({ drawn: M.drawn }); api.submit(M.drawn); }
      M.sent = true;
      api.sfx('good');
      P.up({ t: 'sub', r: d.r, v });
      const dl = M.dl, dur = M.dur;
      waitScene();
      M.dl = dl; M.dur = dur;
    }

    function practice(prompt) {
      const d = { practice: true, k: 'd', text: prompt || randPrompt(), r: 0, R: 1, time: 0 };
      M.rd = d; M.sent = false;
      drawScene(d);
      const bar = mk('div', 'gp-wrow'); bar.style.cssText = 'justify-content:center;margin-top:10px';
      bar.innerHTML = '<button class="gp-btn ghost" data-a="newp">New prompt</button><button class="gp-btn ghost" data-a="menu">Menu</button>';
      q(root, '.gp-padhost').append(bar);
    }
    function practiceDone() {
      const ops = M.pad ? M.pad.ops.slice() : [], text = M.rd.text;
      scr('wait', `<div class="gp-wait"><h2 class="gp-h">${esc(text)}</h2><div class="al-bub art" style="width:min(100%,620px)"></div><div class="gp-wrow"><button class="gp-btn" data-a="psave">Save image</button><button class="gp-btn ghost" data-a="prep">Replay</button><button class="gp-btn ghost" data-a="newp">New prompt</button><button class="gp-btn ghost" data-a="menu">Menu</button></div></div>`);
      const v = viewer(800, 450, 2); q(root, '.al-bub').append(v.el);
      M.pr = { v, ops };
      M.pr.rp = playReplay(v.board, ops, { maxSec: 6 });
      api.sfx('win');
    }

    const isLead = () => !!P && api.net.leader === P.me;
    const plOf = by => by < 0 ? { n: 'GARTIC', svg: sysAv(44) } : { n: (M.pl[by] || {}).n || '?', svg: avG((M.pl[by] || {}).av | 0, 44) };

    function startAlbum() {
      Object.assign(M.al, { cur: -1, seen: {}, skip: false, done: false, follow: true, fps: M.al.fps || 2 });
      scr('album', `<div class="gp-top"><button class="gp-btn ghost" data-a="leave">‹ Home</button>${GP_LOGO}<span></span></div>
<div class="al-cols"><div><h3 class="gp-h">PLAYERS</h3><div class="al-list" style="margin-top:10px">${M.pl.map((p, i) => `<button class="al-pl" data-a="alc" data-i="${i}">${avG(p.av, 38)}<span>${esc(p.n)}</span></button>`).join('')}</div></div>
<div class="al-main"><h3 class="gp-h al-title"></h3><div class="al-box"></div><div class="al-ctl"></div></div></div>`);
      openChain(M.al.host);
    }
    function paintCtl() {
      const ctl = q(root, '.al-ctl');
      if (!ctl) return;
      const c = M.al.cur, lead = isLead(), last = c >= M.N - 1;
      let h = '';
      if (!M.al.done) h += '<button class="gp-btn ghost" data-a="skip">Skip</button>';
      else {
        h += '<button class="gp-btn ghost" data-a="save">Save image</button><button class="gp-btn ghost" data-a="rep">Replay</button>';
        if (!lead && !M.al.follow) h += '<button class="gp-btn sm" data-a="follow">Follow the host</button>';
        if (lead) h += last ? '<button class="gp-btn go" data-a="again">Play again</button>' : '<button class="gp-btn go" data-a="next">Next album ▶</button>';
        else if (last && M.al.follow) h += '<span class="gp-hint">Waiting for the leader…</span>';
      }
      ctl.innerHTML = h;
    }
    async function openChain(c) {
      if (c < 0 || c >= M.N || !M.albums[c]) return;
      stopAl();
      const tok = ++M.al.rv;
      Object.assign(M.al, { cur: c, skip: false, done: false, wake: null });
      M.al.seen[c] = true;
      qa(root, '.al-pl').forEach((b, i) => { b.classList.toggle('on', i === c); b.classList.toggle('seen', !!M.al.seen[i]); });
      const title = q(root, '.al-title'), box = q(root, '.al-box');
      if (!box) return;
      title.textContent = ((M.pl[c] || {}).n || '') + '\'S ALBUM';
      box.innerHTML = ''; paintCtl();
      const nap = ms => new Promise(res => {
        if (M.al.skip) return res();
        const t = setTimeout(res, ms);
        M.al.wake = () => { clearTimeout(t); res(); };
      });
      const ent = M.albums[c];
      for (let i = 0; i < ent.length; i++) {
        const [by, k, v] = ent[i], who = plOf(by), row = mk('div', 'al-row'), bd = mk('div', 'al-bd', `<b>${esc(who.n)}</b>`), bub = mk('div', 'al-bub');
        row.innerHTML = who.svg; bd.append(bub); row.append(bd);
        let vw = null;
        if (k === 't') bub.textContent = String(v == null ? '' : v).slice(0, 120);
        else { bub.classList.add('art'); vw = viewer(800, 450, 1); bub.append(vw.el); }
        box.append(row); box.scrollTop = box.scrollHeight;
        api.sfx('pop');
        if (k === 't') await nap(900 + String(v).length * 22);
        else {
          const ops = cleanOps(v);
          await new Promise(res => { M.al.rp = playReplay(vw.board, ops, { maxSec: M.al.skip ? .01 : 6, onDone: res, onFrame: () => { box.scrollTop = box.scrollHeight; } }); });
          if (tok !== M.al.rv) return;
          await nap(650);
        }
        if (tok !== M.al.rv) return;
      }
      if (M.alMode === 'anim') {
        const frames = ent.filter(e => e[1] === 'd').map(e => { const b = new Board(800, 450, 1); b.setOps(cleanOps(e[2])); return b; });
        if (frames.length) {
          const sep = mk('div', 'al-sep', 'ANIMATION'), cv = mk('canvas', 'dp-main'), wrap = mk('div', 'dp-cv dp-view');
          cv.width = 800; cv.height = 450; wrap.style.aspectRatio = '800 / 450'; wrap.append(cv);
          const ctx = cv.getContext('2d'), bub = mk('div', 'al-bub art'), fps = mk('div', 'al-fps');
          bub.append(wrap);
          let n = 0;
          const run = () => { clearInterval(M.al.timer); M.al.timer = setInterval(() => { ctx.drawImage(frames[n++ % frames.length].cv, 0, 0); }, 1000 / M.al.fps); fps.innerHTML = [1, 2, 4, 8].map(f => `<button data-a="fps" data-f="${f}" class="${f === M.al.fps ? 'on' : ''}">${f} fps</button>`).join(''); };
          M.al.run = run; run();
          const host = mk('div', 'al-row'); const bd = mk('div', 'al-bd'); bd.append(bub, fps); host.append(bd);
          box.append(sep, host); box.scrollTop = box.scrollHeight;
        }
      }
      M.al.done = true; paintCtl(); api.sfx('good');
      if (c === M.N - 1) api.sfx('win');
      if (isLead() && M.opt.album === 'auto' && c < M.N - 1) M.al.auto = setTimeout(() => { if (M.al.cur === c && api.alive) P.up({ t: 'show', c: c + 1 }); }, 4500);
    }

    async function saveAlbum(c) {
      const ent = M.albums[c] || [], W = 880, pad = 24, aw = 52, bw = 560;
      const rows = ent.map(e => ({ e, h: e[1] === 't' ? 74 : Math.round(bw * 450 / 800) + 36 }));
      const H2 = 110 + rows.reduce((s, r) => s + r.h + 14, 0) + pad;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H2;
      const g = cv.getContext('2d');
      const gr = g.createLinearGradient(0, 0, W, H2); gr.addColorStop(0, '#5c76e6'); gr.addColorStop(.55, '#6a3bd0'); gr.addColorStop(1, '#2f9cd8');
      g.fillStyle = gr; g.fillRect(0, 0, W, H2);
      g.fillStyle = '#fff'; g.font = `900 30px ${FONT}`; g.textBaseline = 'top';
      g.fillText(((M.pl[c] || {}).n || '').toUpperCase() + '\'S ALBUM  ·  Gartic Phone', pad, 30);
      const img = svg => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); });
      let y = 100;
      for (const { e, h } of rows) {
        const who = plOf(e[0]), im = await img(e[0] < 0 ? sysAv(aw) : avG((M.pl[e[0]] || {}).av | 0, aw));
        if (im) g.drawImage(im, pad, y, aw, aw);
        g.fillStyle = '#e2d6ff'; g.font = `900 14px ${FONT}`; g.fillText(who.n.toUpperCase(), pad + aw + 12, y);
        const bx = pad + aw + 12, by = y + 20;
        g.fillStyle = '#fff';
        if (e[1] === 't') {
          g.beginPath(); g.roundRect(bx, by, bw, 46, 10); g.fill();
          g.fillStyle = '#2b1248'; g.font = `800 20px ${FONT}`; g.fillText(String(e[2]).slice(0, 52), bx + 14, by + 12);
        } else {
          const b = new Board(800, 450, 1); b.setOps(cleanOps(e[2]));
          g.fillRect(bx, by, bw, h - 36); g.drawImage(b.cv, bx, by, bw, h - 36);
        }
        y += h + 14;
      }
      savePng(cv, 'gartic-phone-album-' + (c + 1) + '.png');
    }

    const copyLink = () => copyLinkFor(api);

    const ACT = {
      av() { M.av = (M.av + 1 + Math.floor(Math.random() * 7)) % AV_N; lsSet('gartic:av', M.av); title(); },
      how(b) { M.how = +b.dataset.i; M.paintHow(); },
      online() { startOnline(); },
      practice() { practice(); },
      newp() { practice(); },
      menu() { title(); },
      psave() { if (M.pr) savePng(M.pr.v.board.cv, 'gartic-practice.png'); },
      prep() { if (!M.pr) return; if (M.pr.rp) M.pr.rp.stop(); M.pr.rp = playReplay(M.pr.v.board, M.pr.ops, { maxSec: 6 }); },
      tab(b) { M.tab = b.dataset.v; lobby(); },
      mode(b) { P.up({ t: 'set', mode: b.dataset.v }); },
      start() { P.up({ t: 'start' }); },
      back() { if (P.hub) startOnline(); else { api.net.close(); title(); } },
      leave() { api.net.close(); title(); },
      invite: copyLink,
      dice() { const i = q(root, '.gp-in'); if (i) { i.value = randPrompt(); i.focus(); } },
      done() { submit(false); },
      alc(b) { const i = +b.dataset.i; if (isLead()) P.up({ t: 'show', c: i }); else { M.al.follow = false; openChain(i); } },
      skip() { M.al.skip = true; if (M.al.wake) M.al.wake(); if (M.al.rp) M.al.rp.finish(); },
      rep() { openChain(M.al.cur); },
      save() { saveAlbum(M.al.cur); },
      next() { P.up({ t: 'show', c: M.al.cur + 1 }); },
      again() { P.up({ t: 'again' }); },
      follow() { M.al.follow = true; openChain(M.al.host); },
      fps(b) { M.al.fps = +b.dataset.f; if (M.al.run) M.al.run(); }
    };
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (!b || !M.gp || !M.gp.contains(b) || !ACT[b.dataset.a]) return;
      if (b.dataset.a !== 'done') api.sfx('tap');
      ACT[b.dataset.a](b);
    });
    root.addEventListener('change', e => {
      const s = e.target.closest('[data-set]');
      if (!s) return;
      const k = s.dataset.set;
      if (k === 'mode') P.up({ t: 'set', mode: s.value });
      else P.up({ t: 'set', opt: { [k]: k === 'turns' && s.value !== 'all' ? +s.value : s.value } });
    });

    async function countdown() {
      for (let n = 3; n >= 1; n--) {
        scr('card', `<div class="gp-ov" style="background:transparent"><div class="gp-burst"></div><div class="gp-cd"><b>${n}</b></div></div>`);
        root.dataset.ph = 'title';
        api.sfx('tick');
        const tok = M.tok;
        await sleep(900);
        if (tok !== M.tok) return;
      }
    }
    async function roundIn(d) {
      if (d.re) { taskScene(d); return; }
      cardScene(d);
      const tok = M.tok;
      await sleep(1700);
      if (tok !== M.tok) return;
      taskScene(d);
    }
    function onClient(d) {
      switch (d.t) {
        case 'lob':
          M.lob = d; M.mode = d.mode; M.opt = d.opt;
          if (M.scene === 'play' || M.scene === 'draw' || M.scene === 'write') break;
          lobby(); break;
        case 'go':
          M.seat = d.seat; M.pl = d.pl.map(x => ({ n: x.n, av: x.av, gone: false })); M.N = d.N; M.mode = d.mode; M.opt = d.opt; M.R = d.R; M.done = []; M.albums = []; M.rd = null;
          if (!d.re) countdown();
          break;
        case 'rd': roundIn(d); break;
        case 'dn':
          M.done = Array.isArray(d.d) ? d.d : [];
          if (M.scene === 'wait') qa(root, '.gp-wp').forEach((e, i) => e.classList.toggle('ok', M.done.includes(i)));
          break;
        case 'gone': if (M.pl[d.s]) M.pl[d.s].gone = true; break;
        case 'alb0':
          M.pl = d.pl; M.N = d.n; M.alN = d.n; M.alMode = d.mode; M.opt = d.opt; M.albums = []; M.rd = null; M.dl = 0;
          scr('msg', '<div class="gp-msg"><h2 class="gp-h">Gathering the albums…</h2></div>');
          break;
        case 'alb':
          if (!Array.isArray(d.e) || !(d.i >= 0 && d.i < M.alN)) break;
          M.albums[d.i] = d.e;
          if (M.albums.filter(Boolean).length === M.alN && M.scene !== 'album') startAlbum();
          break;
        case 'show':
          M.al.host = d.c | 0;
          if (M.scene === 'album' && (M.al.follow || isLead())) openChain(M.al.host);
          break;
      }
    }

    P = makeParty(api, {
      room: { title: 'Gartic Phone', sizes: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], defaultSize: 8, min: 3, max: 16, bots: false },
      onHost, onClient, onLeave,
      onRejoin: p => snapFor(p.id),
      onLobby: () => { if (M.online) startOnline(); },
      onClose: why => {
        if (!M.online) return;
        M.dl = 0;
        const t = why === 'kicked' ? ['You were removed', 'The host removed you from this party.'] : why === 'host-left' ? ['The host left', 'The party has ended.'] : ['Connection lost', 'The connection to the party was lost.'];
        scr('msg', `<div class="gp-msg"><h2 class="gp-h">${t[0]}</h2><p>${t[1]}</p><button class="gp-btn" data-a="online">New party</button><button class="gp-btn ghost" data-a="menu">Menu</button></div>`);
      }
    });
    api.interval(hostTick, 400);
    api.interval(() => { if (M.scene === 'title' && M.paintHow && !document.hidden) { M.how++; M.paintHow(); } }, 4200);
    root._gp = { M, H, P, ACT, startOnline };
    if (api.net.invite) startOnline(); else title();
    return { destroy() {} };
  }

  Ameplay.register({
    id: 'gartic-phone',
    title: 'Gartic Phone',
    category: 'Board',
    tint: '#7a3fd8',
    blurb: 'The telephone game with drawings: write a sentence, pass it on, draw what you get, describe what you see, then watch every chain unravel in the album. Six modes, 3 to 16 players online.',
    help: 'Type and press <kbd>Enter</kbd> or tap Done · draw with mouse, touch or pen · <kbd>B</kbd> pencil <kbd>E</kbd> eraser <kbd>F</kbd> fill <kbd>L</kbd> line · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo · <kbd>[</kbd> <kbd>]</kbd> brush size',
    better: 'high',
    format: v => v + ' drawings',
    width: 960,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 22q0-9 10-9h24q10 0 10 9v10q0 3-3 3l-2 10H15l-2-10q-3 0-3-3z"/><circle cx="32" cy="30" r="5"/><path d="M22 48h20"/></svg>',
    css: GP_CSS,
    mount: mountGartic
  });

  Ameplay.covers['gartic-phone'] = `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="gpc-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b43e2"/><stop offset=".55" stop-color="#6a2cc6"/><stop offset="1" stop-color="#3e1a96"/></linearGradient></defs><rect width="400" height="300" fill="url(#gpc-g)"/><g fill="#fff" opacity=".07"><circle cx="40" cy="40" r="3"/><circle cx="90" cy="70" r="3"/><circle cx="330" cy="50" r="3"/><circle cx="360" cy="240" r="3"/><circle cx="60" cy="250" r="3"/></g><g stroke="#2b1248" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><rect x="62" y="62" width="130" height="92" rx="14" fill="#fff" transform="rotate(-6 127 108)"/><path d="M84 124q16-48 36-6t44-22" fill="none" stroke="#ff3d6e" stroke-width="8" transform="rotate(-6 127 108)"/><rect x="170" y="120" width="170" height="64" rx="16" fill="#7fe3bd"/><path d="M190 142h120M190 162h80" stroke="#2b1248" stroke-width="7"/></g><g transform="translate(150 190)"><path d="M10 40Q10 14 40 14h120q30 0 30 26v22q0 8-8 8l-4 18H22l-4-18q-8 0-8-8z" fill="#2b1248" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><text x="100" y="68" text-anchor="middle" font-family="Nunito,Arial,sans-serif" font-weight="900" font-size="42" fill="#fff">PHONE</text></g></svg>`;

})();
