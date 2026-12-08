
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const FONT = 'Nunito, system-ui, sans-serif';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const damp = (k, dt) => 1 - Math.exp(-k * dt);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

  const uiScale = (canvas, w) => 1 / clamp((canvas.clientWidth || w) / w, 0.5, 1);

  function dot(ctx, x, y, r, color) {
    if (!(r > 0)) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill();
  }
  function ring(ctx, x, y, r, color, lw) {
    if (!(r > 0)) return;
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke();
  }
  function txt(ctx, s, x, y, size, color, align = 'center', outline) {
    ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (outline) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = outline; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function shaker() {
    let a = 0;
    return {
      kick(v) { a = Math.max(a, v); },
      apply(ctx, dt) { a = Math.max(0, a - dt * 9); if (a) ctx.translate(rand(-a, a), rand(-a, a)); }
    };
  }
  function layer(w, h, draw) {
    const c = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr); draw(g, w, h);
    return c;
  }

  function burst(list, x, y, cols, n = 10, sp = 220) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.3, 0.3), v = rand(0.5, 1) * sp;
      list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rand(0.4, 0.7), col: cols[i % cols.length], s: rand(2.2, 4.2) });
    }
  }
  function stepParts(list, dt, grav = 0) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      if ((p.t += dt) >= p.life) { list.splice(i, 1); continue; }
      if (p.vx !== undefined) { const d = Math.exp(-3 * dt); p.vy += grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= d; p.vy *= d; }
    }
  }
  function drawParts(ctx, list, ui = 1) {
    for (const p of list) {
      const k = p.t / p.life;
      if (p.s !== undefined && p.text === undefined) { ctx.globalAlpha = 1 - k; dot(ctx, p.x, p.y, p.s * (1 - k * 0.4), p.col); continue; }
      ctx.globalAlpha = k < 0.12 ? k / 0.12 : 1 - Math.max(0, k - 0.5) / 0.5;
      txt(ctx, p.text, p.x, p.y - 26 * easeOut(k), (p.size || 22) * Math.min(ui, 1.4), p.col, 'center', 'rgba(20,20,40,.45)');
    }
    ctx.globalAlpha = 1;
  }
  const popText = (list, x, y, text, col, size, life = 0.9) => list.push({ x, y, text, col, size, t: 0, life });


  const BK_COLORS = ['#ff5d73', '#ff8f4d', '#ffc53d', '#7ed957', '#35d0c0', '#4cb3ff', '#7c7cf8', '#c86ff0'];
  const BK_LEVELS = [
    ['2222222222', '1111111111', '1111111111', '1111111111', '1111111111'],
    ['....22....', '...2112...', '..211112..', '.21111112.', '2111111112'],
    ['2.2.2.2.2.', '.2.2.2.2.2', '1.1.1.1.1.', '.1.1.1.1.1', '1.1.1.1.1.', '.1.1.1.1.1'],
    ['222.22.222', '111.11.111', '111.11.111', '111.11.111', '111.11.111', '111.11.111'],
    ['....11....', '...1221...', '..122221..', '.12233221.', '..122221..', '...1221...', '....11....'],
    ['X22222222X', 'X11111111X', 'X11.XX.11X', 'X11111111X', '1111111111'],
    ['..1....1..', '...1..1...', '..222222..', '.22.22.22.', '2222222222', '2.222222.2', '2.2....2.2', '...22.22..'],
    ['3333333333', '..........', '2222222222', '..........', '1111111111', '1111111111'],
    ['.11....11.', '1221..1221', '1222112221', '1222222221', '.12222221.', '..122221..', '...1221...', '....11....'],
    ['3333333333', '2222222222', 'X.XX..XX.X', '1111111111', '1111111111', '1111111111']
  ];
  const BK_POW = { multi: ['3', '#a855f7', 'Multi-ball!'], wide: ['W', '#22b07d', 'Wide paddle!'], laser: ['L', '#ef4f4f', 'Lasers! Hold to fire'], slow: ['S', '#3d8bfd', 'Slow ball'], life: ['+', '#ff6fae', 'Extra ball!'] };
  const BK_BAG = ['multi', 'multi', 'multi', 'wide', 'wide', 'wide', 'laser', 'laser', 'slow', 'slow', 'life'];

  Ameplay.register({
    id: 'breakout',
    title: 'Breakout',
    category: 'Arcade',
    blurb: 'Smash the wall, catch power-ups and keep the ball in play.',
    help: 'Move the mouse or drag to steer · <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd> · click, tap or <kbd>Space</kbd> to launch and fire lasers',
    better: 'high',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="10" width="14" height="7" rx="2"/><rect x="25" y="10" width="14" height="7" rx="2"/><rect x="42" y="10" width="14" height="7" rx="2"/><rect x="8" y="21" width="14" height="7" rx="2" opacity=".3"/><rect x="42" y="21" width="14" height="7" rx="2" opacity=".3"/><circle cx="35" cy="39" r="3.5" fill="currentColor" stroke="none"/><path d="M22 52h20" stroke-width="4"/></svg>',
    css: '.gm-breakout .g-canvas{cursor:none;box-shadow:0 14px 34px -18px rgba(40,30,110,.8)}' +

      '@media (pointer:coarse){.gm-breakout{touch-action:none;justify-content:flex-start;gap:0}.gm-breakout::after{content:"Drag here to steer";display:flex;align-items:center;justify-content:center;width:100%;height:96px;margin-top:10px;border:2px dashed var(--line-2);border-radius:var(--r);font:800 13px/1 var(--sans);color:var(--muted);text-align:center;padding:0 12px}}',
    mount(root, api) {
      const W = 800, H = 560, COLS = 10, ROWS = 8, GAP = 4, MX = 22, TOP = 64, CEIL = 42, BH = 24, PH = 16, PY = H - 46, R = 8, PW0 = 112;
      const BW = (W - MX * 2 - GAP * (COLS - 1)) / COLS;
      const { canvas, ctx, toLocal } = api.canvas(W, H);
      const keys = api.keys, sh = shaker(), sprites = new Map(), fx = [], frags = [];
      const PAD_COL = ['#b8fff4', '#2ec4b6', '#13867c', 'rgba(53,208,192,.18)', '#35d0c0'];
      const newPad = (i, x) => ({ i, x, tg: x, v: 0, w: PW0, wideT: 0, laserT: 0, fireCd: 0, squash: 0, held: false });
      let state = 'ready', grid = [], live = 0, balls = [], drops = [], bolts = [];
      let idleT = 0, lives = 3, level = 1, score = 0, base = 370, cap = 610, speed = 370, pads = [newPad(0, W / 2)];
      let slowT = 0, banner = 0, clock = 0, wait = 0;
      const lmax = () => 5;

      const bgL = layer(W + 12, H + 12, g => {
        g.translate(6, 6);
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, '#302c6e'); gr.addColorStop(1, '#16153a');
        g.fillStyle = gr; g.fillRect(-6, -6, W + 12, H + 12);
        for (const [x, y, r, c] of [[W * 0.18, H * 0.3, 260, 'rgba(168,85,247,.22)'], [W * 0.86, H * 0.78, 300, 'rgba(255,93,143,.16)'], [W * 0.6, H * 0.05, 200, 'rgba(76,179,255,.14)']]) {
          const rg = g.createRadialGradient(x, y, 0, x, y, r);
          rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = rg; g.fillRect(-6, -6, W + 12, H + 12);
        }
        g.fillStyle = 'rgba(255,255,255,.07)';
        for (let x = 13; x < W; x += 26) for (let y = CEIL + 13; y < H; y += 26) g.fillRect(x - 1, y - 1, 2, 2);
        g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(-6, -6, W + 12, CEIL + 6);
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(-6, CEIL - 2, W + 12, 2);
      });
      function brickArt(g, col, hp, steel) {
        const top = steel ? '#eef1f7' : mix(col, '#ffffff', 0.4), mid = steel ? '#a7b1c2' : col, bot = steel ? '#6c778a' : mix(col, '#000000', 0.2);
        g.fillStyle = steel ? '#4b5566' : mix(col, '#000000', 0.4);
        g.beginPath(); g.roundRect(0, 2, BW, BH - 2, 6); g.fill();
        const lg = g.createLinearGradient(0, 0, 0, BH - 3);
        lg.addColorStop(0, top); lg.addColorStop(0.55, mid); lg.addColorStop(1, bot);
        g.fillStyle = lg; g.beginPath(); g.roundRect(0, 0, BW, BH - 3, 6); g.fill();
        g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.roundRect(6, 3, BW - 12, 4.5, 2.25); g.fill();
        if (steel) {
          g.fillStyle = '#596476';
          for (const [x, y] of [[6, 7], [BW - 6, 7], [6, BH - 9], [BW - 6, BH - 9]]) { g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); }
        } else if (hp >= 2) {
          g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.roundRect(4.5, 4.5, BW - 9, BH - 12, 4); g.stroke();
        }
        if (hp >= 3 && !steel) {
          g.fillStyle = 'rgba(255,255,255,.9)';
          for (const [x, y] of [[9, 9], [BW - 9, 9], [9, BH - 10], [BW - 9, BH - 10]]) { g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill(); }
        }
      }
      function sprite(b) {
        const key = b.steel ? 'steel' : b.col + b.hp;
        let s = sprites.get(key);
        if (!s) { s = layer(BW, BH, g => brickArt(g, b.col, b.hp, b.steel)); sprites.set(key, s); }
        return s;
      }
      const newBall = (x, y, vx, vy, own = 0) => ({ x, y, vx, vy, own, tr: new Float32Array(24), ti: 0, tn: 0 });
      function renorm() {
        for (const b of balls) { const m = Math.hypot(b.vx, b.vy); if (m) { b.vx *= speed / m; b.vy *= speed / m; } }
      }
      function steep(b) {
        const s = Math.hypot(b.vx, b.vy), min = 0.4 * s;
        if (s && Math.abs(b.vy) < min) { b.vy = (b.vy <= 0 ? -1 : 1) * min; b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(s * s - min * min); }
      }

      function build() {
        const L = BK_LEVELS[(level - 1) % BK_LEVELS.length], loop = Math.floor((level - 1) / BK_LEVELS.length);
        grid = new Array(COLS * ROWS).fill(null); live = 0;
        L.forEach((row, r) => {
          for (let c = 0; c < COLS; c++) {
            const ch = row[c];
            if (ch === '.') continue;
            const steel = ch === 'X';
            let hp = steel ? 1 : +ch;
            if (!steel && loop && Math.random() < 0.25 * loop) hp = Math.min(3, hp + 1);
            grid[r * COLS + c] = { c, r, x: MX + c * (BW + GAP), y: TOP + r * (BH + GAP), hp, max: hp, steel, col: BK_COLORS[r % 8], flash: 0, crack: null, born: clock + 0.1 + r * 0.05 + c * 0.02 };
            if (!steel) live++;
          }
        });
        base = Math.min(560, 370 + 26 * (level - 1)); cap = Math.min(840, base + 240); speed = base;
        drops = []; bolts = [];
      }
      function serve() { state = 'serve'; balls = [newBall(pads[0].x, PY - R - 1, 0, 0, 0)]; }
      function begin() {
        lives = 3; level = 1; score = 0; frags.length = 0; fx.length = 0;
        slowT = 0; pads[0].wideT = pads[0].laserT = 0; pads[0].held = false;
        build(); serve(); banner = 1.8;
        api.score(0);
      }
      function launch() {
        state = 'play'; idleT = 0;
        const a = (Math.random() < 0.5 ? -1 : 1) * rand(0.12, 0.38) + clamp(pads[0].v / 3000, -0.25, 0.25), b = balls[0];
        b.vx = Math.sin(a) * speed; b.vy = -Math.cos(a) * speed;
        api.sfx('tap');
      }
      function fire(p) {
        if (p.laserT <= 0 || p.fireCd > 0 || state !== 'play') return;
        p.fireCd = 0.2;
        bolts.push({ x: p.x - p.w / 2 + 12, y: PY - 6, own: p.i }, { x: p.x + p.w / 2 - 12, y: PY - 6, own: p.i });
        api.sfx('tick');
      }
      function brickAt(x, y, r) {
        const c0 = Math.max(0, Math.floor((x - r - MX) / (BW + GAP))), c1 = Math.min(COLS - 1, Math.floor((x + r - MX) / (BW + GAP)));
        const r0 = Math.max(0, Math.floor((y - r - TOP) / (BH + GAP))), r1 = Math.min(ROWS - 1, Math.floor((y + r - TOP) / (BH + GAP)));
        for (let rr = r0; rr <= r1; rr++) for (let c = c0; c <= c1; c++) {
          const b = grid[rr * COLS + c];
          if (!b) continue;
          const dx = x - clamp(x, b.x, b.x + BW), dy = y - clamp(y, b.y, b.y + BH);
          if (dx * dx + dy * dy < r * r) return b;
        }
        return null;
      }
      function crack(b) {
        const x0 = b.x + rand(BW * 0.3, BW * 0.7), main = [[x0, b.y]];
        for (let i = 1; i <= 3; i++) main.push([x0 + rand(-9, 9), b.y + (BH - 3) * i / 3]);
        const s = Math.random() < 0.5 ? -1 : 1, m = main[1];
        return [main, [m, [m[0] + s * rand(8, 14), m[1] + rand(3, 6)]]];
      }
      function damage(b, own) {
        b.flash = 1;
        if (b.steel) { api.sfx('tick'); return; }
        idleT = 0;
        if (--b.hp > 0) { b.crack = crack(b); api.sfx('tick'); return; }
        grid[b.r * COLS + b.c] = null; live--;
        score += 10 * b.max; api.score(score);
        speed = Math.min(cap, speed + 4); renorm();
        for (let i = 0; i < 9; i++) frags.push({ x: b.x + rand(4, BW - 4), y: b.y + rand(3, BH - 3), vx: rand(-160, 160), vy: rand(-220, 20), w: rand(5, 12), h: rand(4, 8), r: rand(0, TAU), vr: rand(-9, 9), life: 1, col: b.col });
        if (Math.random() < 0.15 && drops.length < 3) {
          const k = BK_BAG[(Math.random() * BK_BAG.length) | 0];
          if (k !== 'life' || lives < lmax()) drops.push({ x: b.x + BW / 2, y: b.y + BH / 2, k, t: 0 });
        }
        api.sfx('pop');
        if (!live) {
          state = 'clear'; wait = 1.4;
          drops = []; bolts = [];
          score += 100 * level; api.score(score); popText(fx, W / 2, H / 2 + 20, `Level clear! +${100 * level}`, '#ffd166', 30, 1.3);
          api.sfx('win');
        }
      }
      function power(k, p) {
        const [, col, name] = BK_POW[k];
        score += 25; api.score(score);
        api.sfx('good');
        popText(fx, p.x, PY - 36, name, col, 20, 1.1);
        burst(fx, p.x, PY, [col, '#fff'], 12, 200);
        if (k === 'multi') {
          for (const b of balls.slice(0, 3)) {
            for (const turn of [-0.45, 0.45]) {
              if (balls.length >= 8) break;
              const a = Math.atan2(b.vx, -b.vy) + turn, nb = newBall(b.x, b.y, Math.sin(a) * speed, -Math.cos(a) * speed, b.own);
              steep(nb); balls.push(nb);
            }
          }
        } else if (k === 'wide') p.wideT = 14;
        else if (k === 'laser') p.laserT = 10;
        else if (k === 'slow') slowT = 10;
        else lives = Math.min(lmax(), lives + 1);
      }
      function lose() {
        lives--; sh.kick(5); slowT = 0; for (const p of pads) p.wideT = p.laserT = 0; drops = []; bolts = [];
        if (lives > 0) { api.sfx('bad'); speed = Math.max(base, speed * 0.85); serve(); return; }
        state = 'over';
        api.sfx('lose');
        const nb = api.submit(score);
        api.timeout(() => api.overlay({
          kicker: nb ? 'New best!' : 'Game over', title: 'Out of balls',
          stats: [['Score', score], ['Level', level], ['Best', api.best ?? '—']],
          button: 'Play again', onAction: begin
        }), 700);
      }
      function physics(dt) {
        const sf = slowT > 0 ? 0.62 : 1;
        if ((idleT += dt) > 10) {
          idleT = 7;
          for (const b of balls) { const a = rand(-.14, .14), c = Math.cos(a), s = Math.sin(a), vx = b.vx * c - b.vy * s; b.vy = b.vx * s + b.vy * c; b.vx = vx; }
        }
        for (let j = balls.length - 1; j >= 0; j--) {
          const b = balls[j], n = Math.max(1, Math.ceil(speed * sf * dt / 4)), h = dt * sf / n;
          for (let i = 0; i < n; i++) {
            let br;
            b.x += b.vx * h;
            if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); }
            else if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx); }
            else if ((br = brickAt(b.x, b.y, R))) { b.x -= b.vx * h; b.vx = -b.vx; damage(br, b.own); }
            b.y += b.vy * h;
            if (b.y < CEIL + R) { b.y = CEIL + R; b.vy = Math.abs(b.vy); }
            else if ((br = brickAt(b.x, b.y, R))) { b.y -= b.vy * h; b.vy = -b.vy; damage(br, b.own); }
            if (state !== 'play') return;
            const pd = b.vy > 0 && b.y + R >= PY && b.y < PY + PH ? pads.find(q => Math.abs(b.x - q.x) < q.w / 2 + R * 0.75) : null;
            if (pd) {
              const a = clamp((b.x - pd.x) / (pd.w / 2), -1, 1) * 1.05;
              b.vx = Math.sin(a) * speed; b.vy = -Math.cos(a) * speed; b.y = PY - R;
              pd.squash = 1; b.own = pd.i; api.sfx('tap');
            }
            if (b.y - R > H) { balls.splice(j, 1); break; }
          }
        }
        if (!balls.length) lose();
      }

      api.on(window, 'pointermove', e => {
        pads[0].tg = toLocal(e).x;
      });
      root.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault();
        const x = toLocal(e).x, p = pads[0];
        p.tg = x; p.held = true;
        if (state === 'serve') launch(); else fire(p);
      });
      const unhold = () => { pads[0].held = false; };
      api.on(window, 'pointerup', unhold);
      api.on(window, 'pointercancel', unhold);
      api.on(window, 'keydown', e => {
        if (!(e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) return;
        if (state === 'serve') { if (!e.repeat) launch(); } else fire(pads[0]);
      });

      api.loop(dt => {
        clock += dt;
        if (state !== 'over') {
          pads[0].tg += ((keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0)) * 900 * dt;
        }
        for (const p of pads) {
          p.w += ((p.wideT > 0 ? 172 : PW0) - p.w) * damp(12, dt);
          p.tg = clamp(p.tg, p.w / 2, W - p.w / 2);
          p.v = dt ? (p.tg - p.x) / dt : 0; p.x = p.tg;
          p.squash = Math.max(0, p.squash - dt * 5);
          p.fireCd -= dt;
          if (p.held) fire(p);
        }
        if (state === 'serve' || state === 'ready') { const b = balls[0]; if (b) { b.x = pads[0].x; b.y = PY - R - 1; } }
        else if (state === 'play') {
          for (const p of pads) { p.wideT -= dt; p.laserT -= dt; }
          slowT -= dt;
          physics(dt);
          for (let i = bolts.length - 1; i >= 0; i--) {
            const z = bolts[i];
            if (!z) break;
            const br = (z.y -= 950 * dt) < CEIL ? null : brickAt(z.x, z.y, 3);
            if (z.y < CEIL || br) { bolts.splice(i, 1); if (br) { damage(br, z.own); burst(fx, z.x, z.y, ['#ff6b6b', '#ffd166'], 5, 120); } }
          }
          for (let i = drops.length - 1; i >= 0; i--) {
            const d = drops[i];
            d.t += dt; d.y += 165 * dt;
            const pd = d.y + 11 >= PY && d.y - 11 <= PY + PH ? pads.find(q => Math.abs(d.x - q.x) < q.w / 2 + 18) : null;
            if (pd) { drops.splice(i, 1); power(d.k, pd); }
            else if (d.y > H + 20) drops.splice(i, 1);
          }
        } else if (state === 'clear' && (wait -= dt) <= 0) {
          level++; build(); serve(); banner = 1.8;
        }
        for (const b of balls) { b.tr[b.ti * 2] = b.x; b.tr[b.ti * 2 + 1] = b.y; b.ti = (b.ti + 1) % 12; b.tn = Math.min(12, b.tn + 1); }
        banner = Math.max(0, banner - dt);
        for (let i = frags.length - 1; i >= 0; i--) {
          const f = frags[i];
          f.vy += 1100 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt;
          if ((f.life -= dt * 1.4) <= 0) frags.splice(i, 1);
        }
        stepParts(fx, dt);
        render(dt);
      });

      function drawBall(b) {
        for (let i = 1; i < b.tn; i++) {
          const j = (b.ti - 1 - i + 24) % 12;
          ctx.globalAlpha = 0.32 * (1 - i / b.tn);
          dot(ctx, b.tr[j * 2], b.tr[j * 2 + 1], R * (1 - i / 14), slowT > 0 ? '#7cc4ff' : '#ffd166');
        }
        ctx.globalAlpha = 0.16; dot(ctx, b.x, b.y, R * 2, '#fff'); ctx.globalAlpha = 1;
        dot(ctx, b.x, b.y, R, '#fff');
        dot(ctx, b.x + 1.5, b.y + 1.8, R * 0.62, '#dfe3ff');
        dot(ctx, b.x - 2.4, b.y - 2.6, R * 0.32, '#fff');
      }
      function render(dt) {
        const ui = uiScale(canvas, W), s = Math.min(ui, 1.4);
        ctx.clearRect(0, 0, W, H);
        ctx.save();
        sh.apply(ctx, dt);
        ctx.drawImage(bgL, -6, -6, W + 12, H + 12);
        for (let i = 0; i < Math.max(3, lives); i++) {
          const x = MX + 8 * s + i * 20 * s;
          if (i < lives) { dot(ctx, x, 21, 6.5 * s, '#fff'); dot(ctx, x + 1, 22, 4 * s, '#dfe3ff'); } else ring(ctx, x, 21, 5.5 * s, 'rgba(255,255,255,.3)', 2);
        }
        txt(ctx, 'LEVEL ' + level, W - MX, 21, 15 * s, 'rgba(255,255,255,.85)', 'right');
        let px = W / 2 - 75;
        for (const [k, t, max] of [['wide', pads[0].wideT, 14], ['laser', pads[0].laserT, 10], ['slow', slowT, 10]]) {
          if (t <= 0 || state !== 'play') continue;
          const [ch, col] = BK_POW[k];
          dot(ctx, px, 21, 11, col); txt(ctx, ch, px, 21.5, 12, '#fff');
          ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(px, 21, 14.5, -Math.PI / 2, -Math.PI / 2 + TAU * (t / max)); ctx.stroke();
          px += 75;
        }

        for (const b of grid) {
          if (!b) continue;
          const k = clamp((clock - b.born) / 0.45, 0, 1);
          if (!k) continue;
          const e = easeOut(k), y = b.y - (1 - e) * 14;
          ctx.globalAlpha = e;
          ctx.drawImage(sprite(b), b.x, y, BW, BH);
          if (b.crack) {
            ctx.beginPath();
            for (const line of b.crack) line.forEach(([qx, qy], i) => (i ? ctx.lineTo(qx, qy + y - b.y) : ctx.moveTo(qx, qy + y - b.y)));
            ctx.strokeStyle = 'rgba(40,20,40,.45)'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
          }
          if (b.flash > 0) {
            ctx.globalAlpha = b.flash * 0.55; ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.roundRect(b.x, y, BW, BH - 3, 6); ctx.fill();
            b.flash = Math.max(0, b.flash - dt * 6);
          }
        }
        ctx.globalAlpha = 1;
        for (const f of frags) {
          ctx.globalAlpha = Math.max(0, f.life);
          ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r);
          ctx.fillStyle = f.col; ctx.beginPath(); ctx.roundRect(-f.w / 2, -f.h / 2, f.w, f.h, 1.5); ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        for (const d of drops) {
          const [ch, col] = BK_POW[d.k], wob = Math.sin(d.t * 8) * 0.12;
          ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(wob);
          ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.roundRect(-20, -8, 40, 20, 10); ctx.fill();
          ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-20, -11, 40, 22, 11); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.roundRect(-14, -8, 28, 5, 2.5); ctx.fill();
          txt(ctx, ch, 0, 1, 14, '#fff');
          ctx.restore();
        }
        ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (const z of bolts) { ctx.globalAlpha = 0.35; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x, z.y + 16); ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(z.x, z.y); ctx.lineTo(z.x, z.y + 16); ctx.stroke(); }

        for (const p of pads) {
          const c = PAD_COL, pw = p.w * (1 + p.squash * 0.06), ph = PH * (1 - p.squash * 0.25), x0 = p.x - pw / 2, y0 = PY + PH - ph;
          ctx.fillStyle = p.wideT > 0 ? 'rgba(126,217,87,.25)' : c[3]; ctx.beginPath(); ctx.roundRect(x0 - 6, y0 - 5, pw + 12, ph + 10, (ph + 10) / 2); ctx.fill();
          if (p.laserT > 0) {
            ctx.fillStyle = '#ef4f4f';
            ctx.beginPath(); ctx.roundRect(x0 + 6, y0 - 7, 12, 10, 3); ctx.roundRect(x0 + pw - 18, y0 - 7, 12, 10, 3); ctx.fill();
          }
          const pg = ctx.createLinearGradient(0, y0, 0, y0 + ph);
          pg.addColorStop(0, c[0]); pg.addColorStop(0.5, c[1]); pg.addColorStop(1, c[2]);
          ctx.fillStyle = pg; ctx.beginPath(); ctx.roundRect(x0, y0, pw, ph, ph / 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.roundRect(x0 + 10, y0 + 2.5, pw - 20, 3.5, 1.75); ctx.fill();
        }
        if (state !== 'over' && state !== 'clear') for (const b of balls) drawBall(b);

        drawParts(ctx, fx, ui);
        if (state === 'serve') {
          ctx.globalAlpha = 0.7 + 0.3 * Math.sin(clock * 3);
          txt(ctx, 'Click, tap or press Space to launch', W / 2, PY - 70, 15 * s, 'rgba(255,255,255,.9)');
          ctx.globalAlpha = 1;
        }
        if (banner > 0) {
          ctx.globalAlpha = Math.min(1, banner / 0.4, (1.8 - banner) / 0.3);
          txt(ctx, 'Level ' + level, W / 2, 330, 50 * s, '#fff', 'center', 'rgba(108,92,231,.7)');
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      const intro = () => api.overlay({
        kicker: 'Arcade', title: 'Breakout',
        text: 'Smash every brick to clear the level, using the mouse, drag, ← → or A D, and Space to launch. Where the ball meets the paddle sets its angle. Catch falling capsules: 3 multi-ball, W wide paddle, L lasers, S slow ball, + extra ball.',
        button: 'Play', onAction: begin
      });
      function menu() {
        lives = 3; level = 1; score = 0; slowT = 0; pads[0].wideT = pads[0].laserT = 0; pads[0].held = false;
        frags.length = 0; fx.length = 0; banner = 0;
        build(); balls = [newBall(pads[0].x, PY - R - 1, 0, 0)]; state = 'ready';
        api.score('—');
        intro();
      }

      build(); balls = [newBall(pads[0].x, PY - R - 1, 0, 0)];
      intro();
    }
  });
})();

