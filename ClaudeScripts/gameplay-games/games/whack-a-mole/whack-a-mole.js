
(() => {
  'use strict';
  const C = Ameplay.colors;
  const TAU = Math.PI * 2;
  const FONT = 'Nunito, system-ui, sans-serif';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const cubicOut = x => 1 - Math.pow(1 - x, 3);
  const backOut = x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + '%' : '—');
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const uiScale = (canvas, w) => 1 / clamp((canvas.clientWidth || w) / w, 0.5, 1);

  const segCss = id => `
.gm-${id} .seg-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gm-${id} .seg{display:inline-flex;gap:2px;padding:4px;border-radius:999px;background:var(--sunk)}
.gm-${id} .seg[hidden]{display:none}
.gm-${id} .seg button{height:32px;padding:0 14px;border:0;border-radius:999px;background:none;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap}
.gm-${id} .seg button:hover{color:var(--ink)}
.gm-${id} .seg button[aria-pressed="true"]{background:#fff;color:var(--accent);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 12px -6px rgba(108,92,231,.55)}
@media (max-width:520px){.gm-${id} .seg button{height:30px;padding:0 10px;font-size:12px}}
@media (pointer:coarse){.gm-${id} .seg button{height:40px}}`;
  function layer(w, h, draw) {
    const c = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr); draw(g, w, h);
    return c;
  }
  function txt(ctx, s, x, y, size, color, align = 'center', outline) {
    ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (outline) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.22; ctx.strokeStyle = outline; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  }


  const WM_NUM = [7, 8, 9, 4, 5, 6, 1, 2, 3], WM_LET = ['KeyQ', 'KeyW', 'KeyE', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyX', 'KeyC'];
  const WM_KEYS = {};
  WM_NUM.forEach((n, i) => { WM_KEYS['Digit' + n] = i; WM_KEYS['Numpad' + n] = i; WM_KEYS[WM_LET[i]] = i; });
  Ameplay.register({
    id: 'whack',
    title: 'Whack-a-Mole',
    category: 'Reflex',
    blurb: 'Bop the moles, grab the golden one and never touch a bomb.',
    help: 'Click or tap the moles · keys <kbd>1</kbd>–<kbd>9</kbd> (numpad layout) or <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> / <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> / <kbd>Z</kbd> <kbd>X</kbd> <kbd>C</kbd> · golden mole +5 · bombs −5',
    better: 'high',
    width: 640,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="32" cy="50" rx="23" ry="6"/><path d="M19 50V36a13 13 0 0 1 26 0v14"/><circle cx="27" cy="35" r="2" fill="currentColor" stroke="none"/><circle cx="37" cy="35" r="2" fill="currentColor" stroke="none"/><path d="M21 12l3 5M32 8v6M43 12l-3 5" opacity=".3"/></svg>',
    css: segCss('whack') + `
.gm-whack{gap:12px}
.gm-whack .wm-hud{gap:8px 34px}
.gm-whack .g-canvas{cursor:pointer;box-shadow:0 12px 30px -18px rgba(60,110,30,.8)}
@media (max-width:520px){.gm-whack .wm-hud{gap:6px 20px}}
`,
    mount(root, api) {
      const W = 600, H = 560, TOP = 46, CW = W / 3, CH = (H - TOP) / 3, LEVEL_T = 25, HRX = 58, HRY = 17;
      const hudEl = document.createElement('div');
      hudEl.className = 'g-hud wm-hud';
      hudEl.innerHTML = ['Level', 'Time', 'Goal', 'Combo'].map(k => `<div class="g-stat"><span class="k">${k}</span><span class="v"></span></div>`).join('');
      root.append(hudEl);
      const vEls = [...hudEl.querySelectorAll('.v')];
      const cv = api.canvas(W, H), { canvas, ctx } = cv;
      const mkHoles = (cols, cw) => Array.from({ length: cols * 3 }, (_, i) => ({ x: cw * (i % cols + 0.5), y: TOP + CH * Math.floor(i / cols) + CH * 0.68, st: 0, t: 0, dur: 0, kind: 'mole', rise: 0, r0: 0, blink: rand(1, 4), own: (i % cols) * 2 < cols ? 0 : 1, who: 0 }));
      const holes = mkHoles(3, CW);
      const fx = [], mallets = [];
      let mode = 'ready', level = 1, time = 0, score = 0, lvlPts = 0, hits = 0, swings = 0, bombs = 0, combo = 0, maxCombo = 0, spawnT = 0, bannerT = 0, shake = 0, clock = 0, shown = '';

      const quota = (L = level) => 8 + 4 * L;
      const tier = () => ({
        dur: Math.max(0.48, 1.2 * Math.pow(0.88, level - 1)),
        gap: Math.max(0.26, 0.78 * Math.pow(0.88, level - 1)),
        max: Math.min(4, 1 + Math.ceil(level / 2)),
        bomb: Math.min(0.3, 0.1 + 0.03 * level)
      });


      const buildBg = (holes, HRX, HRY) => layer(W, H, g => {
        const gr = g.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, '#b4e46a'); gr.addColorStop(1, '#6cb43c');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.08)';
        for (let i = 0; i < 9; i += 2) g.fillRect(0, TOP + i * (H - TOP) / 9, W, (H - TOP) / 9);
        g.fillStyle = 'rgba(40,80,20,.18)'; g.fillRect(0, 0, W, TOP);
        let seed = 7;
        const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        g.strokeStyle = '#5c9c33'; g.lineWidth = 2.2; g.lineCap = 'round';
        for (let i = 0; i < 70; i++) {
          const x = rnd() * W, y = TOP + 10 + rnd() * (H - TOP - 10);
          g.beginPath(); g.moveTo(x - 4, y - 7); g.lineTo(x, y); g.lineTo(x + 1, y - 10); g.moveTo(x, y); g.lineTo(x + 5, y - 6); g.stroke();
        }
        for (let i = 0; i < 16; i++) {
          const x = rnd() * W, y = TOP + 10 + rnd() * (H - TOP - 10), col = ['#fff', '#ffd166', '#ff8fab'][i % 3];
          g.fillStyle = col;
          for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.256) * 3.2, y + Math.sin(k * 1.256) * 3.2, 2.4, 0, TAU); g.fill(); }
          g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill();
        }
        for (const h of holes) {
          g.fillStyle = 'rgba(40,70,20,.25)'; g.beginPath(); g.ellipse(h.x + 3, h.y + 9, HRX + 18, HRY + 12, 0, 0, TAU); g.fill();
          const mg = g.createLinearGradient(0, h.y - 26, 0, h.y + 26);
          mg.addColorStop(0, '#b37a45'); mg.addColorStop(1, '#7d4d28');
          g.fillStyle = mg; g.beginPath(); g.ellipse(h.x, h.y + 3, HRX + 16, HRY + 10, 0, 0, TAU); g.fill();
          const hg = g.createLinearGradient(0, h.y - HRY, 0, h.y + HRY);
          hg.addColorStop(0, '#1f120a'); hg.addColorStop(1, '#4a2e1a');
          g.fillStyle = hg; g.beginPath(); g.ellipse(h.x, h.y, HRX, HRY, 0, 0, TAU); g.fill();
        }
      });

      const buildFront = (holes, HRX, HRY) => layer(W, H, g => {
        for (const h of holes) {
          g.fillStyle = '#8f5b31';
          g.beginPath(); g.ellipse(h.x, h.y + 3, HRX + 16, HRY + 10, 0, 0, Math.PI); g.ellipse(h.x, h.y, HRX, HRY, 0, Math.PI, 0, true); g.fill();
          g.fillStyle = 'rgba(255,255,255,.12)';
          g.beginPath(); g.ellipse(h.x, h.y + 3, HRX + 16, HRY + 10, 0, 0.15, Math.PI - 0.15); g.ellipse(h.x, h.y + 6, HRX + 8, HRY + 4, 0, Math.PI - 0.15, 0.15, true); g.fill();
          g.fillStyle = '#6f4321';
          for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(h.x + k * 22, h.y + HRY + 7 + (k & 1) * 2, 3, 0, TAU); g.fill(); }
        }
      });

      const bg = buildBg(holes, HRX, HRY), front = buildFront(holes, HRX, HRY);

      function hud() {
        const next = `${level}|${Math.max(0, Math.ceil(LEVEL_T - time))}|${lvlPts}/${quota()}|${combo > 1 ? '×' + combo : '—'}`;
        if (next === shown) return;
        shown = next;
        next.split('|').forEach((s, i) => { vEls[i].textContent = s; });
      }
      const pop = (x, y, s, col, big) => fx.push({ k: 'txt', x, y, s, col, t: 0, life: 0.8, big });
      function stars(x, y, n, cols) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + rand(-0.3, 0.3), sp = rand(140, 280);
          fx.push({ k: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, t: 0, life: rand(0.45, 0.7), col: cols[i % cols.length], s: rand(4, 7), r: rand(0, TAU) });
        }
      }
      function spawnIn(h, p) {
        const T = tier(), r = Math.random(), bombOk = time > 2;
        h.kind = bombOk && r < T.bomb ? 'bomb' : r > 0.94 ? 'gold' : 'mole';
        h.st = 1; h.t = 0;
        h.dur = T.dur * lerp(1, 0.85, p) * rand(0.85, 1.15) * (h.kind === 'bomb' ? 1.3 : h.kind === 'gold' ? 0.72 : 1);
      }
      function whack(i, px, py) {
        const h = holes[i];
        mallets.push({ x: px == null ? h.x + 30 : px, y: py == null ? h.y - 70 : py, t: 0 });
        if (mode !== 'play') return;
        swings++;
        if (h.st !== 1) { combo = 0; hud(); api.sfx('tick'); return; }
        const age = h.t;
        h.st = 2; h.t = 0;
        if (h.kind === 'bomb') {
          bombs++; combo = 0; score = Math.max(0, score - 5); lvlPts = Math.max(0, lvlPts - 5);
          shake = 9; h.st = 0; h.rise = 0;
          stars(h.x, h.y - 50, 16, ['#ff8a3d', '#ffd166', '#ef4f4f', '#3a3a48']);
          pop(h.x, h.y - 110, '−5', C.bad, true);
          api.sfx('bad');
        } else {
          const pts = h.kind === 'gold' ? 5 : age < 0.4 ? 2 : 1;
          score += pts; lvlPts += pts; hits++; combo++; maxCombo = Math.max(maxCombo, combo);
          stars(h.x, h.y - 60, h.kind === 'gold' ? 14 : 8, h.kind === 'gold' ? ['#ffd166', '#fff3b0', '#ffb627'] : ['#fff', '#ffd166', '#ff8fab']);
          pop(h.x, h.y - 112, '+' + pts, h.kind === 'gold' ? '#f59e0b' : pts === 2 ? C.accent : '#fff', h.kind === 'gold');
          api.sfx(h.kind === 'gold' ? 'good' : 'hit');
          if (lvlPts >= quota() && lvlPts - pts < quota()) { pop(W / 2, TOP + 24, 'Goal reached!', '#22b07d', true); api.sfx('good'); }
        }
        api.score(score); hud();
      }
      function startLevel(L) {
        level = L; time = 0; lvlPts = 0; spawnT = 0.6; mode = 'play';
        hud();
      }
      function begin() {
        score = hits = swings = bombs = combo = maxCombo = 0;
        holes.forEach(h => { h.st = 0; h.t = 0; h.rise = 0; });
        fx.length = 0; mallets.length = 0;
        api.score(0); startLevel(1);
      }
      function levelEnd() {
        holes.forEach(h => { if (h.st === 1) { h.st = 3; h.t = 0; h.r0 = h.rise; } });
        if (lvlPts >= quota()) { mode = 'between'; bannerT = 2; api.sfx('win'); return; }
        mode = 'end';
        const nb = api.submit(score);
        api.sfx(nb ? 'win' : 'lose');
        api.timeout(() => api.overlay({
          kicker: nb ? 'New best!' : 'Time’s up',
          title: plural(score, 'point'),
          text: `Level ${level} needed ${quota()} and you got ${lvlPts}. Longest combo ${maxCombo}${bombs ? `, ${plural(bombs, 'bomb')} hit` : ''}.`,
          stats: [['Level', level], ['Hits', hits], ['Accuracy', pct(hits, swings)], ['Best', api.best ?? '—']],
          button: 'Play again', onAction: begin
        }), 650);
      }

      canvas.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault();
        const { x, y } = cv.toLocal(e);
        const c = clamp(Math.floor(x / CW), 0, 2), r = clamp(Math.floor((y - TOP) / CH), 0, 2);
        whack(r * 3 + c, x, y);
      });
      api.on(window, 'keydown', e => {
        const i = WM_KEYS[e.code];
        if (i == null || e.repeat) return;
        whack(i);
      });

      function layout() {
        mode = 'ready'; time = 0; level = 1; shake = 0;
        holes.forEach(h => { h.st = 0; h.t = 0; h.rise = 0; });
        fx.length = 0; mallets.length = 0;
        api.score('—'); hud();
        holes[4].st = 1; holes[4].kind = 'mole'; holes[4].dur = Infinity;
      }

      function mole(h) {
        const gold = h.kind === 'gold', hit = h.st === 2, sq = hit ? 1 - 0.22 * Math.min(1, h.t / 0.06) : 1;
        ctx.save();
        ctx.translate(h.x, h.y + 10 + (1 - h.rise) * 112);
        ctx.scale(hit ? 1.1 : 1, sq);
        if (h.kind === 'bomb') {
          const bg2 = ctx.createRadialGradient(-12, -62, 4, 0, -46, 42);
          bg2.addColorStop(0, '#6a6a80'); bg2.addColorStop(1, '#15151f');
          ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(0, -46, 38, 0, TAU); ctx.fill();
          ctx.fillStyle = '#ef4f4f'; ctx.fillRect(-38, -50, 76, 9);
          ctx.fillStyle = '#4a4a5c'; ctx.beginPath(); ctx.roundRect(-10, -92, 20, 12, 3); ctx.fill();
          ctx.strokeStyle = '#c99a5b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, -92); ctx.quadraticCurveTo(10, -108, 22, -104); ctx.stroke();
          const fl = 7 + Math.sin(clock * 40) * 2.5;
          ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(23, -105, fl, 0, TAU); ctx.fill();
          ctx.fillStyle = '#ff8a3d'; ctx.beginPath(); ctx.arc(23, -105, fl * 0.55, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-15, -66, 11, 6, -0.6, 0, TAU); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.moveTo(-20, -34); ctx.lineTo(-6, -30); ctx.lineTo(-20, -26); ctx.fill();
          ctx.beginPath(); ctx.moveTo(20, -34); ctx.lineTo(6, -30); ctx.lineTo(20, -26); ctx.fill();
          ctx.restore();
          return;
        }
        const bodyG = ctx.createLinearGradient(-42, 0, 42, 0);
        bodyG.addColorStop(0, gold ? '#ffe27a' : '#a8714a'); bodyG.addColorStop(1, gold ? '#e3a008' : '#76462a');
        ctx.fillStyle = gold ? '#d48f00' : '#6b3f24';
        ctx.beginPath(); ctx.arc(-31, -80, 10, 0, TAU); ctx.arc(31, -80, 10, 0, TAU); ctx.fill();
        ctx.fillStyle = bodyG;
        ctx.beginPath(); ctx.moveTo(-42, 30); ctx.lineTo(-42, -52); ctx.bezierCurveTo(-42, -108, 42, -108, 42, -52); ctx.lineTo(42, 30); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.ellipse(-20, -80, 11, 7, -0.6, 0, TAU); ctx.fill();
        ctx.fillStyle = gold ? '#fff3c4' : '#f2c9a0';
        ctx.beginPath(); ctx.ellipse(0, -30, 24, 18, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(239,71,111,.35)';
        ctx.beginPath(); ctx.arc(-28, -36, 7, 0, TAU); ctx.arc(28, -36, 7, 0, TAU); ctx.fill();
        if (hit) {
          ctx.strokeStyle = '#1d1b26'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
          for (const s of [-1, 1]) {
            const ex = 15 * s, ey = -60;
            ctx.beginPath(); ctx.moveTo(ex - 5, ey - 5); ctx.lineTo(ex + 5, ey + 5); ctx.moveTo(ex + 5, ey - 5); ctx.lineTo(ex - 5, ey + 5); ctx.stroke();
          }
        } else if (h.blink < 0.12) {
          ctx.strokeStyle = '#1d1b26'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-20, -60); ctx.lineTo(-10, -60); ctx.moveTo(10, -60); ctx.lineTo(20, -60); ctx.stroke();
        } else {
          ctx.fillStyle = '#1d1b26';
          ctx.beginPath(); ctx.ellipse(-15, -60, 5.5, 7, 0, 0, TAU); ctx.ellipse(15, -60, 5.5, 7, 0, 0, TAU); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(-13.5, -62.5, 2, 0, TAU); ctx.arc(16.5, -62.5, 2, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = '#ef476f'; ctx.beginPath(); ctx.ellipse(0, -42, 10, 7, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-3, -44, 3.5, 2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(-7, -32, 14, 10, 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -32); ctx.lineTo(0, -22); ctx.stroke();
        if (gold) {
          ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#d48f00'; ctx.lineWidth = 2; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(-18, -92); ctx.lineTo(-20, -112); ctx.lineTo(-9, -102); ctx.lineTo(0, -116); ctx.lineTo(9, -102); ctx.lineTo(20, -112); ctx.lineTo(18, -92); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ef476f'; ctx.beginPath(); ctx.arc(0, -100, 3, 0, TAU); ctx.fill();
        }
        if (hit) {
          for (let k = 0; k < 3; k++) {
            const a = clock * 6 + (k * TAU) / 3;
            star(Math.cos(a) * 30, -100 + Math.sin(a) * 8, 6, '#ffd166', a);
          }
        }
        ctx.restore();
      }
      function star(x, y, s, col, rot) {
        ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
        ctx.fillStyle = col; ctx.beginPath();
        for (let k = 0; k < 10; k++) { const r = k & 1 ? s * 0.45 : s, a = (k * Math.PI) / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.fill(); ctx.restore();
      }
      function mallet(m) {
        const k = m.t / 0.22, sw = k < 0.45 ? lerp(-1.1, 0.25, cubicOut(k / 0.45)) : 0.25;
        ctx.save();
        ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
        ctx.translate(m.x + 46, m.y + 10); ctx.rotate(sw);
        ctx.fillStyle = '#e9b872'; ctx.beginPath(); ctx.roundRect(-6, -4, 70, 9, 4); ctx.fill();
        ctx.translate(-14, 0);
        ctx.fillStyle = m.c || '#ef476f'; ctx.beginPath(); ctx.roundRect(-18, -26, 36, 52, 9); ctx.fill();
        ctx.fillStyle = m.c2 || '#c9305a'; ctx.beginPath(); ctx.roundRect(4, -26, 14, 52, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(-18, -17, 36, 6); ctx.fillRect(-18, 11, 36, 6);
        ctx.restore();
      }

      function draw(dt) {
        ctx.save();
        if (shake > 0) { ctx.translate(rand(-shake, shake), rand(-shake, shake)); shake = Math.max(0, shake - dt * 40); }
        ctx.drawImage(bg, 0, 0, W, H);

        const q = quota(), f = clamp(lvlPts / q, 0, 1), bx = 16, bw = W - 32;
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.roundRect(bx, 13, bw, 20, 10); ctx.fill();
        if (f > 0) { ctx.fillStyle = f >= 1 ? '#22c76f' : '#ffd166'; ctx.beginPath(); ctx.roundRect(bx, 13, Math.max(20, bw * f), 20, 10); ctx.fill(); }
        txt(ctx, mode === 'ready' ? 'Hit the goal before time runs out' : f >= 1 ? `Goal reached · ${lvlPts}/${q}` : `Level ${level} goal · ${lvlPts}/${q}`, W / 2, 24, 13 * Math.min(uiScale(canvas, W), 1.3), '#1d3b12');
        for (const h of holes) {
          if (h.rise <= 0.001) continue;
          ctx.save();
          ctx.beginPath(); ctx.rect(h.x - CW / 2, h.y - 150, CW, 150); ctx.moveTo(h.x + HRX, h.y); ctx.ellipse(h.x, h.y, HRX, HRY, 0, 0, Math.PI); ctx.clip();
          mole(h);
          ctx.restore();
        }
        ctx.drawImage(front, 0, 0, W, H);
        for (const p of fx) {
          const k = p.t / p.life;
          ctx.globalAlpha = 1 - k;
          if (p.k === 'star') star(p.x, p.y, p.s, p.col, p.r);
          else {
            ctx.globalAlpha = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
            txt(ctx, p.s, p.x, p.y - 30 * cubicOut(k), p.big ? 34 : 28, p.col, 'center', 'rgba(30,40,20,.55)');
          }
        }
        ctx.globalAlpha = 1;
        for (const m of mallets) mallet(m);
        if (mode === 'between') {
          const a = Math.min(1, (2 - bannerT) / 0.25, bannerT / 0.3);
          ctx.globalAlpha = a * 0.55; ctx.fillStyle = '#1d3b12'; ctx.fillRect(0, H / 2 - 70, W, 140);
          ctx.globalAlpha = a;
          txt(ctx, `Level ${level + 1}`, W / 2, H / 2 - 18, 52, '#fff', 'center', 'rgba(0,0,0,.25)');
          txt(ctx, `Goal ${quota(level + 1)} · the moles get quicker!`, W / 2, H / 2 + 32, 18, '#ffd166');
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      api.loop(dt => {
        clock += dt;
        if (mode === 'play') {
          time = Math.min(LEVEL_T, time + dt);
          const p = time / LEVEL_T, T = tier();
          spawnT -= dt;
          let active = 0;
          for (const h of holes) if (h.st === 1 || h.st === 2) active++;
          if (spawnT <= 0 && active < T.max) {
            const free = holes.filter(h => h.st === 0);
            if (free.length) { spawnIn(free[(Math.random() * free.length) | 0], p); spawnT = T.gap * lerp(1, 0.8, p) * rand(0.7, 1.3); }
          }
          if (time >= LEVEL_T) levelEnd();
          hud();
        } else if (mode === 'between' && (bannerT -= dt) <= 0) startLevel(level + 1);
        for (const h of holes) {
          h.blink -= dt;
          if (h.blink < 0) h.blink = rand(1.5, 4);
          if (!h.st) continue;
          h.t += dt;
          if (h.st === 1) {
            h.rise = backOut(Math.min(1, h.t / 0.14));
            if (h.t >= h.dur) {
              if (h.kind !== 'bomb' && mode === 'play') { combo = 0; hud(); }
              h.st = 3; h.t = 0; h.r0 = h.rise;
            }
          } else if (h.st === 2) { if (h.t >= 0.3) { h.st = 3; h.t = 0; h.r0 = h.rise; } }
          else if (h.st === 3) {
            h.rise = h.r0 * (1 - Math.min(1, h.t / 0.14));
            if (h.t >= 0.14) { h.st = 0; h.rise = 0; }
          }
        }
        for (let i = fx.length - 1; i >= 0; i--) {
          const p = fx[i];
          if ((p.t += dt) >= p.life) { fx.splice(i, 1); continue; }
          if (p.k === 'star') { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 6; }
        }
        for (let i = mallets.length - 1; i >= 0; i--) if ((mallets[i].t += dt) >= 0.22) mallets.splice(i, 1);
        draw(dt);
      });

      const intro = () => {
        api.overlay({
          kicker: 'Reflex', title: 'Whack-a-Mole',
          text: 'Bop moles as they pop up (a quick bop scores double). Golden moles are worth 5, bombs cost 5. Reach each level’s goal before the 25 seconds run out to move on.',
          button: 'Play', onAction: () => { layout(); begin(); }
        });
      };
      layout();
      intro();
    }
  });
})();

