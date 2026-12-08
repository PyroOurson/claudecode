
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
  function segBar(parent, groups, sel, onPick) {
    const bar = document.createElement('div');
    bar.className = 'seg-bar';
    bar.innerHTML = groups.map(([k, items]) => `<div class="seg" data-g="${k}">${items.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`).join('');
    const sync = () => bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(sel[b.dataset.k] === b.dataset.v)));
    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      b.blur();
      if (sel[b.dataset.k] === b.dataset.v) return;
      sel[b.dataset.k] = b.dataset.v;
      sync(); onPick(b.dataset.k);
    });
    sync(); parent.append(bar);
    return bar;
  }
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


  const AIM = { classic: 'Classic', precision: 'Precision', tracking: 'Tracking' };
  const AIM_D = {
    easy: { name: 'Easy', size: 1.22, life: 1.3, speed: 0.7 },
    normal: { name: 'Normal', size: 1, life: 1, speed: 1 },
    hard: { name: 'Hard', size: 0.8, life: 0.76, speed: 1.35 }
  };
  const AIM_TXT = {
    classic: 'Targets pop up, then shrink away. Gold centre 3, white ring 2, red edge 1.',
    precision: 'Small targets, bigger rewards: gold 5, white 3, red 1. Every missed click costs a point.',
    tracking: 'Targets glide around the range. Hit them on the move: gold 3, white 2, red 1.'
  };
  Ameplay.register({
    id: 'aim',
    title: 'Aim Trainer',
    category: 'Skill',
    blurb: 'Thirty seconds of targets. Hit the gold, waste no clicks.',
    help: 'Click or tap targets · gold centre scores most · modes: Classic, Precision, Tracking · Easy / Normal / Hard',
    better: 'high',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="19"/><circle cx="32" cy="32" r="10" opacity=".3"/><circle cx="32" cy="32" r="3.5" fill="currentColor"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8"/></svg>',
    css: segCss('aim') + `
.gm-aim{gap:12px}
.gm-aim .am-hud{gap:8px 36px}
.gm-aim .g-canvas{cursor:crosshair;box-shadow:0 10px 30px -18px rgba(108,92,231,.6)}
@media (max-width:520px){.gm-aim .am-hud{gap:6px 20px}}
`,
    mount(root, api) {
      const saved = api.load() || {}, bests = saved.bests || {};
      const sel = { mode: AIM[saved.mode] ? saved.mode : 'classic', diff: AIM_D[saved.diff] ? saved.diff : 'normal' };
      const store = () => api.save({ mode: sel.mode, diff: sel.diff, bests });
      segBar(root, [['mode', Object.entries(AIM)], ['diff', Object.entries(AIM_D).map(([k, d]) => [k, d.name])]], sel, () => { store(); ready(); });
      const narrow = root.clientWidth < 560;
      const W = narrow ? 480 : 800, H = narrow ? 600 : 500, ROUND = 30, IN = 0.2, TOP = 34;
      const hudEl = document.createElement('div');
      hudEl.className = 'g-hud am-hud';
      hudEl.innerHTML = ['Time', 'Hits', 'Accuracy', 'Streak'].map(k => `<div class="g-stat"><span class="k">${k}</span><span class="v"></span></div>`).join('');
      root.append(hudEl);
      const [tEl, hEl, aEl, sEl] = hudEl.querySelectorAll('.v');
      const cv = api.canvas(W, H), { canvas, ctx } = cv;
      const bg = layer(W, H, g => {
        const gr = g.createLinearGradient(0, 0, W, H);
        gr.addColorStop(0, '#e6f1ff'); gr.addColorStop(0.55, '#efe9ff'); gr.addColorStop(1, '#ffe9f1');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.55)';
        for (const [x, y, r] of [[W * 0.12, H * 0.82, 120], [W * 0.9, H * 0.18, 90], [W * 0.62, H * 0.95, 70]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(108,92,231,.13)';
        for (let x = 16; x < W; x += 24) for (let y = TOP + 8; y < H; y += 24) g.fillRect(x - 1, y - 1, 2, 2);
      });
      const targets = [], fx = [];
      let mode = 'ready', D = AIM_D[sel.diff], time = 0, score = 0, hits = 0, stray = 0, escaped = 0, reactSum = 0, spawnT = 0, streak = 0, topStreak = 0, shown = '', clock = 0;

      const baseR = () => ({ classic: narrow ? 38 : 32, precision: narrow ? 19 : 15, tracking: narrow ? 31 : 26 })[sel.mode] * D.size;
      const sizeOf = t => {
        if (t.age < IN) return t.R * backOut(t.age / IN);
        if (sel.mode === 'classic') return t.R * Math.max(0, 1 - Math.pow((t.age - IN) / (t.life - IN), 2.2));
        return t.R * clamp((t.life - t.age) / 0.25, 0, 1);
      };
      function hud() {
        const s = `${Math.max(0, ROUND - time).toFixed(1)}|${hits}|${pct(hits, hits + stray + escaped)}|${streak}`;
        if (s === shown) return;
        shown = s;
        [tEl.textContent, hEl.textContent, aEl.textContent, sEl.textContent] = s.split('|');
      }
      function spawn(p) {
        const R = baseR() * (sel.mode === 'classic' ? lerp(1, 0.8, p) : 1);
        for (let k = 0; k < 40; k++) {
          const x = rand(R + 16, W - R - 16), y = rand(R + TOP + 10, H - R - 16);
          if (targets.every(t => Math.hypot(t.x - x, t.y - y) > t.R + R + 24)) {
            const life = (sel.mode === 'classic' ? lerp(2.5, 1.5, p) : sel.mode === 'precision' ? lerp(2.8, 1.9, p) : lerp(3.4, 2.4, p)) * D.life * rand(0.9, 1.1);
            targets.push({ x, y, R, age: 0, life, sp: sel.mode === 'tracking' ? lerp(130, 290, p) * D.speed : 0, a: rand(0, TAU), turn: rand(-1.6, 1.6) });
            return;
          }
        }
      }
      function burst(x, y, r, pts, zone) {
        const col = zone === 0 ? '#ffb627' : zone === 1 ? '#6c5ce7' : '#f2476f';
        fx.push({ k: 'ring', x, y, r, a: 0, life: 0.5, col });
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * TAU + rand(-0.2, 0.2), sp = rand(160, 300);
          fx.push({ k: 'dot', x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, a: 0, life: rand(0.4, 0.65), col: C.hues[i % 6], s: rand(2, 3.6) });
        }
        fx.push({ k: 'txt', x, y: y - r - 8, a: 0, life: 0.8, col, s: '+' + pts });
      }
      function ready() {
        mode = 'ready'; D = AIM_D[sel.diff];
        time = score = hits = stray = escaped = streak = topStreak = reactSum = 0; shown = '';
        targets.length = 0; fx.length = 0;
        api.score('—'); hud();
      }
      function begin() {
        ready();
        mode = 'play'; spawnT = 0;
        api.score(0);
      }
      function end() {
        mode = 'end';
        targets.forEach(t => fx.push({ k: 'fade', x: t.x, y: t.y, r: sizeOf(t), a: 0, life: 0.35 }));
        targets.length = 0;
        const nb = api.submit(score), key = sel.mode + '-' + sel.diff;
        if (score > (bests[key] || 0)) { bests[key] = score; store(); }
        api.sfx(nb ? 'win' : 'good');
        api.timeout(() => api.overlay({
          kicker: nb ? 'New best!' : `${AIM[sel.mode]} · ${D.name}`,
          title: plural(score, 'point'),
          text: `${plural(escaped, 'target')} got away, ${plural(stray, 'stray click')}. Longest streak ${topStreak}.`,
          stats: [['Hits', hits], ['Accuracy', pct(hits, hits + stray + escaped)], ['Reaction', hits ? Math.round((reactSum / hits) * 1000) + ' ms' : '—'], ['Mode best', bests[key] || '—']],
          button: 'Play again', onAction: begin,
          secondary: 'Change mode', onSecondary: ready
        }), 550);
      }

      canvas.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault();
        if (mode === 'ready') { begin(); return; }
        if (mode !== 'play') return;
        const { x, y } = cv.toLocal(e), slop = e.pointerType === 'touch' ? 12 : 3;
        for (let i = targets.length - 1; i >= 0; i--) {
          const t = targets[i], r = sizeOf(t), d = Math.hypot(x - t.x, y - t.y);
          if (d > r + slop) continue;
          const zone = d <= r * 0.3 + 1.5 ? 0 : d <= r * 0.64 ? 1 : 2;
          let pts = (sel.mode === 'precision' ? [5, 3, 1] : [3, 2, 1])[zone];
          targets.splice(i, 1);
          hits++; streak++; topStreak = Math.max(topStreak, streak); reactSum += t.age;
          if (streak % 10 === 0) { pts += 5; fx.push({ k: 'txt', x: W / 2, y: H / 2, a: 0, life: 1, col: '#ff8a3d', s: `Streak ${streak}! +5`, big: 1 }); }
          score += pts;
          burst(t.x, t.y, r, pts, zone);
          api.sfx(zone === 0 ? 'good' : 'pop'); api.score(score); hud();
          return;
        }
        stray++; streak = 0;
        if (sel.mode === 'precision' && score > 0) { score--; api.score(score); }
        fx.push({ k: 'x', x, y, a: 0, life: 0.6 });
        hud();
      });
      api.on(window, 'keydown', e => { if (mode === 'ready' && !e.repeat && (e.code === 'Space' || e.code === 'Enter')) begin(); });

      const disc = (x, y, r, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
      const ring = (x, y, r, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); };
      const seg = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      function target(x, y, r, a = 1) {
        if (r < 0.5) return;
        ctx.globalAlpha = a * 0.16; disc(x + r * 0.08 + 2, y + r * 0.14 + 3, r, '#3b1b4a');
        ctx.globalAlpha = a;
        disc(x, y, r, '#d9305a'); disc(x, y, r * 0.9, '#f5527a');
        disc(x, y, r * 0.64, '#ffffff'); ring(x, y, r * 0.47, 'rgba(245,82,122,.35)', Math.max(1, r * 0.04));
        disc(x, y, r * 0.3, '#f59e0b'); disc(x, y, r * 0.24, '#ffd04a');
        ctx.globalAlpha = a * 0.4; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.44, r * 0.3, r * 0.14, -0.6, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }

      function draw() {
        const ui = uiScale(canvas, W);
        ctx.drawImage(bg, 0, 0, W, H);
        const rem = mode === 'ready' ? 1 : 1 - time / ROUND;
        ctx.lineCap = 'round'; ctx.lineWidth = 8;
        ctx.strokeStyle = 'rgba(108,92,231,.15)'; seg(20, 17, W - 20, 17);
        if (rem > 0.002) { ctx.strokeStyle = rem > 0.5 ? '#7c6cf0' : rem > 0.2 ? '#ffa94d' : '#ef4f4f'; seg(20, 17, 20 + (W - 40) * rem, 17); }

        if (mode === 'ready') {
          target(W / 2, H / 2 + 6, (narrow ? 50 : 44) * (1 + Math.sin(clock * 3) * 0.04));
          txt(ctx, `${AIM[sel.mode]} · ${AIM_D[sel.diff].name}`, W / 2, H / 2 - 82 * Math.min(ui, 1.3), 26 * Math.min(ui, 1.3), C.ink);
          txt(ctx, 'Click or tap the target to start', W / 2, H / 2 + 86 * Math.min(ui, 1.3), 17 * Math.min(ui, 1.3), C.muted);
        }
        for (const t of targets) {
          const r = sizeOf(t);
          if (t.sp) { ctx.globalAlpha = 0.18; disc(t.x - Math.cos(t.a) * r * 0.7, t.y - Math.sin(t.a) * r * 0.7, r * 0.85, '#f5527a'); ctx.globalAlpha = 1; }
          target(t.x, t.y, r);
        }
        for (const f of fx) {
          const k = f.a / f.life, e = cubicOut(k);
          ctx.globalAlpha = 1 - k;
          if (f.k === 'ring') ring(f.x, f.y, f.r + 34 * e, f.col, 3 * (1 - k) + 0.5);
          else if (f.k === 'dot') disc(f.x, f.y, f.s * (1 - k * 0.5), f.col);
          else if (f.k === 'gone') ring(f.x, f.y, 4 + 16 * e, '#f5527a', 2);
          else if (f.k === 'fade') target(f.x, f.y, f.r * (1 - e), 1 - k);
          else if (f.k === 'txt') {
            ctx.globalAlpha = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
            const sz = (f.big ? 34 : 26) * Math.min(ui, 1.4);
            txt(ctx, f.s, f.x, f.y - 24 * e, sz, f.col, 'center', '#fff');
          } else if (f.k === 'x') {
            const s = 5 + 3 * e;
            ctx.globalAlpha = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7;
            ctx.strokeStyle = C.bad; ctx.lineWidth = 3;
            seg(f.x - s, f.y - s, f.x + s, f.y + s); seg(f.x + s, f.y - s, f.x - s, f.y + s);
          }
        }
        ctx.globalAlpha = 1;
      }

      api.loop(dt => {
        clock += dt;
        if (mode === 'play') {
          time = Math.min(ROUND, time + dt);
          const p = time / ROUND;
          for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            t.age += dt;
            if (t.sp) {
              t.a += t.turn * dt;
              if (Math.random() < dt * 0.8) t.turn = rand(-1.8, 1.8);
              t.x += Math.cos(t.a) * t.sp * dt; t.y += Math.sin(t.a) * t.sp * dt;
              if (t.x < t.R + 8 || t.x > W - t.R - 8) { t.x = clamp(t.x, t.R + 8, W - t.R - 8); t.a = Math.PI - t.a; }
              if (t.y < t.R + TOP || t.y > H - t.R - 8) { t.y = clamp(t.y, t.R + TOP, H - t.R - 8); t.a = -t.a; }
            }
            if (t.age >= t.life) { targets.splice(i, 1); escaped++; streak = 0; fx.push({ k: 'gone', x: t.x, y: t.y, a: 0, life: 0.45 }); }
          }
          const max = sel.mode === 'classic' ? 3 : 2, gap = sel.mode === 'classic' ? lerp(0.85, 0.4, p) : sel.mode === 'precision' ? lerp(1, 0.6, p) : lerp(1.1, 0.7, p);
          spawnT -= dt;
          if (!targets.length || (spawnT <= 0 && targets.length < max)) { spawn(p); spawnT = gap; }
          hud();
          if (time >= ROUND) end();
        }
        for (let i = fx.length - 1; i >= 0; i--) {
          const f = fx[i];
          f.a += dt;
          if (f.a >= f.life) { fx.splice(i, 1); continue; }
          if (f.k === 'dot') { const d = Math.exp(-5 * dt); f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= d; f.vy *= d; }
        }
        draw();
      });

      ready();
      api.overlay({
        kicker: 'Skill', title: 'Aim Trainer',
        text: `30 seconds per round. ${AIM_TXT[sel.mode]} Pick a mode and difficulty above the range.`,
        button: 'Play', onAction: begin
      });
    }
  });
})();

