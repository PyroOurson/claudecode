
(() => {
  'use strict';

  const ICON = inner => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const SVG = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const I_BULB = SVG('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>');
  const I_CW = SVG('<path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v4.5h-4.5"/>');
  const I_CCW = SVG('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>');
  const I_DICE = SVG('<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>');

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stat = (k, v, cls = '') => `<div class="g-stat ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const mods = e => e.ctrlKey || e.metaKey || e.altKey;
  const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function press(api, node, sel, fn) {
    api.on(node, 'pointerdown', e => { const b = e.target.closest(sel); if (!b || b.disabled || e.button) return; e.preventDefault(); fn(b, e); });
    api.on(node, 'click', e => { const b = e.target.closest(sel); if (b && !b.disabled && e.detail === 0) fn(b, e); });
  }
  function particles() {
    const list = [];
    return {
      list,
      burst(x, y, n, colors, spd = 180, life = .8, size = 4, grav = 420) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, s = spd * (.3 + Math.random() * .7);
          list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * .35, life: life * (.6 + Math.random() * .4), max: life, c: colors[i % colors.length], r: size * (.6 + Math.random() * .8), g: grav, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, sq: Math.random() < .5 });
        }
      },
      step(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life -= dt;
          if (p.life <= 0) { list[i] = list[list.length - 1]; list.pop(); continue; }
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.2; p.rot += p.vr * dt;
        }
      },
      draw(ctx) {
        for (const p of list) {
          ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2);
          ctx.fillStyle = p.c;
          if (p.sq) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); ctx.restore(); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }
    };
  }
  const CONFETTI = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#a06cd5', '#ff9f43'];

  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const rnd = n => Math.floor(Math.random() * n);

  const rotM = (m, k) => { k &= 3; return ((m << k) | (m >> (4 - k))) & 15; };
  const POP4 = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];
  function pipeGen(n) {
    for (;;) {
      const N = n * n, sol = new Uint8Array(N), seen = new Uint8Array(N);
      const c = n >> 1, src = (c + rnd(3) - 1) * n + c + rnd(3) - 1;
      const active = [src]; seen[src] = 1; let count = 1;
      while (active.length) {
        const ai = Math.random() < .6 ? active.length - 1 : rnd(active.length), i = active[ai];
        const x = i % n, y = (i / n) | 0, opts = [];
        if (POP4[sol[i]] < 3) for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < n && ny < n && !seen[ny * n + nx]) opts.push(d); }
        if (!opts.length) { active.splice(ai, 1); continue; }
        const d = opts[rnd(opts.length)], j = i + DX[d] + DY[d] * n;
        sol[i] |= 1 << d; sol[j] |= 1 << ((d + 2) & 3); seen[j] = 1; active.push(j); count++;
      }
      if (count === N) return { n, src, sol };
    }
  }
  function pipeFlow(n, cur, src) {
    const N = n * n, dist = new Int16Array(N).fill(-1), par = new Int8Array(N).fill(-1), q = [src];
    dist[src] = 0; let leaks = 0;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % n, y = (i / n) | 0, m = cur[i];
      for (let d = 0; d < 4; d++) if (m & (1 << d)) {
        const nx = x + DX[d], ny = y + DY[d], j = ny * n + nx;
        if (nx < 0 || ny < 0 || nx >= n || ny >= n || !(cur[j] & (1 << ((d + 2) & 3)))) { leaks++; continue; }
        if (dist[j] < 0) { dist[j] = dist[i] + 1; par[j] = (d + 2) & 3; q.push(j); }
      }
    }
    return { dist, par, count: q.length, leaks, solved: q.length === N && leaks === 0 };
  }
  function pipeScramble(base) {
    const rot = new Uint8Array(base.length);
    let off = 0;
    for (let i = 0; i < base.length; i++) { rot[i] = rnd(4); if (rotM(base[i], rot[i]) !== base[i]) off++; }
    return off >= base.length * .5 ? rot : pipeScramble(base);
  }

  Ameplay.register({
    id: 'pipe-connect',
    title: 'Pipe Connect',
    category: 'Puzzle',
    better: 'high',
    width: 640,
    blurb: 'Spin the pipes until water flows from the tank to every drain.',
    help: 'Click or tap a tile to rotate · right-click, or flip the Turn button, to turn the other way · <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> + <kbd>Space</kbd> / <kbd>Q</kbd> · <kbd>H</kbd> or the Hint button fixes one pipe',
    icon: ICON('<path d="M6 22h16a10 10 0 0 1 10 10v26"/><path d="M6 34h10"/><path d="M44 6v14a8 8 0 0 0 8 8h6"/><path d="M48 38c-4 6-6 9-6 12a6 6 0 0 0 12 0c0-3-2-6-6-12z"/>'),
    css: `
.gm-pipe-connect{gap:14px}
.gm-pipe-connect .bar{width:min(480px,100%);display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap}
.gm-pipe-connect .g-hud{gap:4px 22px}
.gm-pipe-connect .g-stat{align-items:flex-start;min-width:0}
.gm-pipe-connect .g-btn svg{width:17px;height:17px}
.gm-pipe-connect .dir{min-width:118px}
.gm-pipe-connect .dir.on{background:#e6f4ff;border-color:#0096c7;color:#006f94}
@media (pointer:coarse){.gm-pipe-connect .g-btn.sm{height:40px}}
.gm-pipe-connect .g-canvas{background:#1b2440;box-shadow:0 18px 40px -22px rgba(20,40,90,.8);cursor:pointer;border-radius:22px}
`,
    mount(root, api) {
      const saved = api.load() || {};
      let level = Number.isInteger(saved.level) && saved.level >= 1 ? saved.level : 1;
      let solvedCount = Number.isInteger(saved.solved) && saved.solved >= 0 ? saved.solved : 0;
      const bar = el('div', 'bar', `<div class="g-hud">${stat('Level', level, 'lv')}${stat('Time', '0:00', 'tm')}${stat('Moves', 0, 'mv')}</div><div class="g-row" style="gap:8px"><button type="button" class="g-btn ghost sm dir" data-a="dir" aria-label="Turn direction" title="Tap direction (right-click turns back)"></button><button type="button" class="g-btn ghost sm" data-a="hint">${I_BULB}Hint</button><button type="button" class="g-btn ghost sm" data-a="new">${I_DICE}New</button></div>`);
      root.append(bar);
      const { canvas, ctx, w: W, h: H, toLocal } = api.canvas(480, 480);
      const lvV = bar.querySelector('.lv .v'), tmV = bar.querySelector('.tm .v'), mvV = bar.querySelector('.mv .v');
      const fx = particles(), PAD = 14;
      let n, src, base, rot, cur, tgt, ang, press0, flow, T, moves, time, started, won, flowF, hit, maxD, shown, newBest, leaves, cx = 0, cy = 0, kb = false, hover = -1, shownSec = -1, clock0 = 0;

      const persist = () => api.save({ level, solved: solvedCount });
      function hud() { lvV.textContent = won ? level - 1 : level; mvV.textContent = moves; tmV.textContent = clock(time); }
      function newLevel() {
        n = Math.min(9, 5 + ((level - 1) >> 1));
        const g = pipeGen(n);
        src = g.src; base = g.sol; rot = pipeScramble(base);
        cur = base.map((m, i) => rotM(m, rot[i]));
        tgt = Float32Array.from(rot); ang = Float32Array.from(rot, r => r - 1 - Math.random() * 1.5); press0 = new Float32Array(n * n);
        T = (W - PAD * 2) / n; moves = 0; time = 0; started = false; won = false; flowF = -1; hit = new Uint8Array(n * n); shown = false; newBest = false; shownSec = -1;
        leaves = []; for (let i = 0; i < n * n; i++) if (i !== src && POP4[base[i]] === 1) leaves.push(i);
        cx = src % n; cy = (src / n) | 0;
        flow = pipeFlow(n, cur, src);
        if (flow.solved) { newLevel(); return; }
        fx.list.length = 0; hud();
        api.sfx('pop');
      }
      function rotate(i, dir) {
        if (won) return;
        started = true;
        tgt[i] += dir; rot[i] = (rot[i] + dir + 4) & 3; cur[i] = rotM(base[i], rot[i]); press0[i] = 1;
        moves++; api.sfx('tick');
        flow = pipeFlow(n, cur, src);
        if (flow.solved) win();
        hud();
      }
      function win() {
        won = true; solvedCount++; level++;
        persist();
        api.score(solvedCount);
        newBest = api.submit(solvedCount);
        flowF = -.35; maxD = 0;
        for (let i = 0; i < n * n; i++) maxD = Math.max(maxD, flow.dist[i]);
      }
      function hint() {
        if (won) return;
        const wrong = [];
        for (let i = 0; i < n * n; i++) if (cur[i] !== base[i]) wrong.push(i);
        if (!wrong.length) return;
        const i = wrong[(Math.random() * wrong.length) | 0];
        for (let k = 0; k < 4 && !won && cur[i] !== base[i]; k++) rotate(i, 1);
        kb = true; cx = i % n; cy = (i / n) | 0;
        fx.burst(PAD + (cx + .5) * T, PAD + (cy + .5) * T, 10, ['#ffe066', '#94cdf2']);
      }
      const dirBtn = bar.querySelector('[data-a="dir"]');
      let back = false;
      const paintDir = () => { dirBtn.innerHTML = back ? `${I_CCW}Turn left` : `${I_CW}Turn right`; dirBtn.classList.toggle('on', back); };
      paintDir();
      press(api, bar, '[data-a]', b => { if (b === dirBtn) { back = !back; paintDir(); api.sfx('tick'); } else if (b.dataset.a === 'hint') hint(); else if (!won) newLevel(); });

      api.on(canvas, 'contextmenu', e => e.preventDefault());
      const cellAt = e => { const p = toLocal(e), x = Math.floor((p.x - PAD) / T), y = Math.floor((p.y - PAD) / T); return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
      api.on(canvas, 'pointerdown', e => {
        const i = cellAt(e);
        if (i < 0) return;
        e.preventDefault();
        kb = false; cx = i % n; cy = (i / n) | 0;
        rotate(i, (e.button === 2 || e.shiftKey) !== back ? -1 : 1);
      });
      api.on(canvas, 'pointermove', e => { hover = e.pointerType === 'mouse' ? cellAt(e) : -1; });
      api.on(canvas, 'pointerleave', () => { hover = -1; });
      api.on(window, 'keydown', e => {
        if (won || mods(e)) return;
        const d = KEYDIR[e.code];
        if (d !== undefined) { e.preventDefault(); kb = true; cx = Math.max(0, Math.min(n - 1, cx + DX[d])); cy = Math.max(0, Math.min(n - 1, cy + DY[d])); api.sfx('tick'); return; }
        if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); kb = true; rotate(cy * n + cx, 1); }
        else if (e.code === 'KeyQ') { e.preventDefault(); kb = true; rotate(cy * n + cx, -1); }
        else if (e.code === 'KeyH') { e.preventDefault(); hint(); }
      });

      const arms = (m, len) => { ctx.beginPath(); for (let d = 0; d < 4; d++) if (m & (1 << d)) { ctx.moveTo(0, 0); ctx.lineTo(DX[d] * len, DY[d] * len); } };
      const layer = (m, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; arms(m, T / 2 + .5); ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, 7); ctx.fill(); };
      function pipe(m, conn) {
        ctx.lineCap = 'butt';
        layer(m, T * .44, '#0b1328');
        layer(m, T * .36, conn ? '#d3ecff' : '#a9b5ca');
        ctx.fillStyle = conn ? '#94cdf2' : '#7c88a2';
        for (let d = 0; d < 4; d++) if (m & (1 << d)) {
          if (DX[d]) ctx.fillRect(DX[d] * T * .41 - T * .045, -T * .245, T * .09, T * .49);
          else ctx.fillRect(-T * .245, DY[d] * T * .41 - T * .045, T * .49, T * .09);
        }
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = T * .05; ctx.beginPath();
        for (let d = 0; d < 4; d++) if (m & (1 << d)) { const ox = DY[d] ? -T * .1 : 0, oy = DX[d] ? -T * .1 : 0; ctx.moveTo(ox, oy); ctx.lineTo(DX[d] * T * .34 + ox, DY[d] * T * .34 + oy); }
        ctx.stroke();
        layer(m, T * .15, conn ? '#3fb2ff' : '#313c5a');
      }

      api.loop((dt, tms) => {
        const t = tms / 1000;
        if (started && !won) { time += dt; const s = Math.floor(time); if (s !== shownSec) { shownSec = s; tmV.textContent = clock(s); } }
        for (let i = 0; i < n * n; i++) {
          const d = tgt[i] - ang[i];
          ang[i] += Math.abs(d) < 1e-3 ? d : d * Math.min(1, dt * 16);
          if (press0[i] > 0) press0[i] = Math.max(0, press0[i] - dt * 5);
        }
        if (won) {
          flowF += dt * 7.5;
          let pops = 0;
          for (const i of leaves) if (!hit[i] && flowF - flow.dist[i] >= 1) {
            hit[i] = 1;
            fx.burst(PAD + (i % n + .5) * T, PAD + (((i / n) | 0) + .5) * T, 12, ['#7fd3ff', '#ffffff', '#3fb2ff'], 150, .7, T * .06, 320);
            if (!pops++) api.sfx('pop');
          }
          if (flowF > maxD + 1.4 && !shown) {
            shown = true; api.sfx('win');
            fx.burst(W / 2, H / 2, 70, CONFETTI, 420, 1.4, 6, 420);
            api.timeout(() => api.overlay({
              kicker: newBest ? 'New best!' : `Level ${level - 1} solved`,
              title: 'Water flows!',
              text: `Every drain is filling. Next up: a ${Math.min(9, 5 + ((level - 1) >> 1))}×${Math.min(9, 5 + ((level - 1) >> 1))} grid.`,
              stats: [['Time', clock(time)], ['Moves', moves], ['Solved', solvedCount]],
              button: 'Next level', onAction: newLevel
            }), 650);
          }
        }
        fx.step(dt);

        const bgG = ctx.createLinearGradient(0, 0, 0, H);
        bgG.addColorStop(0, '#26335e'); bgG.addColorStop(1, '#172042');
        ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
        const gap = Math.max(2, T * .05);
        for (let i = 0; i < n * n; i++) {
          const x0 = PAD + (i % n) * T, y0 = PAD + ((i / n) | 0) * T, conn = flow.dist[i] >= 0;
          const s = 1 - Math.sin(press0[i] * Math.PI) * .06;
          ctx.save(); ctx.translate(x0 + T / 2, y0 + T / 2); ctx.scale(s, s);
          ctx.fillStyle = won ? '#2d5b8c' : conn ? '#2e4a7c' : '#2a3760';
          rr(ctx, -T / 2 + gap, -T / 2 + gap, T - gap * 2, T - gap * 2, T * .17); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.06)'; rr(ctx, -T / 2 + gap, -T / 2 + gap, T - gap * 2, T * .3, T * .17); ctx.fill();
          if (i === hover && !won) { ctx.fillStyle = 'rgba(255,255,255,.08)'; rr(ctx, -T / 2 + gap, -T / 2 + gap, T - gap * 2, T - gap * 2, T * .17); ctx.fill(); }
          ctx.restore();
        }
        for (let i = 0; i < n * n; i++) {
          const x0 = PAD + (i % n) * T + T / 2, y0 = PAD + ((i / n) | 0) * T + T / 2;
          const s = 1 - Math.sin(press0[i] * Math.PI) * .06;
          ctx.save(); ctx.translate(x0, y0); ctx.scale(s, s); ctx.rotate(ang[i] * Math.PI / 2);
          pipe(base[i], flow.dist[i] >= 0);
          ctx.restore();
        }
        if (won) {
          ctx.lineCap = 'butt';
          for (let pass = 0; pass < 2; pass++) {
            ctx.strokeStyle = pass ? 'rgba(225,246,255,.9)' : '#1688ff'; ctx.lineWidth = pass ? T * .05 : T * .15;
            ctx.setLineDash(pass ? [T * .1, T * .17] : []); ctx.lineDashOffset = -t * T * 1.1;
            for (let i = 0; i < n * n; i++) {
              const q = Math.max(0, Math.min(1, flowF - flow.dist[i]));
              if (q <= 0) continue;
              const px = PAD + (i % n) * T + T / 2, py = PAD + ((i / n) | 0) * T + T / 2, L2 = T / 2 + .5, pd = flow.par[i];
              const k1 = pd < 0 ? 1 : Math.min(1, q * 2), k2 = pd < 0 ? q : Math.max(0, q * 2 - 1);
              ctx.beginPath();
              if (pd >= 0) { ctx.moveTo(px + DX[pd] * L2, py + DY[pd] * L2); ctx.lineTo(px + DX[pd] * L2 * (1 - k1), py + DY[pd] * L2 * (1 - k1)); }
              if (k2 > 0) for (let d = 0; d < 4; d++) if (d !== pd && cur[i] & (1 << d)) { ctx.moveTo(px, py); ctx.lineTo(px + DX[d] * L2 * k2, py + DY[d] * L2 * k2); }
              ctx.stroke();
            }
          }
          ctx.setLineDash([]);
        }
        for (const i of leaves) {
          const px = PAD + (i % n) * T + T / 2, py = PAD + ((i / n) | 0) * T + T / 2, conn = flow.dist[i] >= 0, full = hit[i];
          ctx.fillStyle = '#0b1328'; ctx.beginPath(); ctx.arc(px, py, T * .27, 0, 7); ctx.fill();
          ctx.fillStyle = conn ? '#d3ecff' : '#b4bfd2'; ctx.beginPath(); ctx.arc(px, py, T * .235, 0, 7); ctx.fill();
          ctx.fillStyle = full ? '#1688ff' : conn ? '#3fb2ff' : '#1b2238'; ctx.beginPath(); ctx.arc(px, py, T * .165, 0, 7); ctx.fill();
          ctx.strokeStyle = full ? 'rgba(220,245,255,.85)' : 'rgba(150,165,190,.55)'; ctx.lineWidth = T * .035; ctx.lineCap = 'round';
          ctx.beginPath(); for (const o of [-.08, 0, .08]) { ctx.moveTo(px + o * T, py - T * .1); ctx.lineTo(px + o * T, py + T * .1); } ctx.stroke();
          if (full) {
            const r = ((t * 1.4 + i * .37) % 1);
            ctx.strokeStyle = `rgba(160,225,255,${1 - r})`; ctx.lineWidth = T * .03;
            ctx.beginPath(); ctx.arc(px, py, T * (.2 + r * .25), 0, 7); ctx.stroke();
          } else if (!conn) {
            ctx.fillStyle = `rgba(255,120,120,${.5 + .5 * Math.sin(t * 4 + i)})`;
            ctx.beginPath(); ctx.arc(px + T * .2, py - T * .2, T * .055, 0, 7); ctx.fill();
          }
        }
        {
          const px = PAD + (src % n) * T + T / 2, py = PAD + ((src / n) | 0) * T + T / 2, pl = .5 + .5 * Math.sin(t * 3);
          ctx.fillStyle = `rgba(255,200,70,${.18 + pl * .14})`; ctx.beginPath(); ctx.arc(px, py, T * (.38 + pl * .04), 0, 7); ctx.fill();
          ctx.fillStyle = '#0b1328'; ctx.beginPath(); ctx.arc(px, py, T * .33, 0, 7); ctx.fill();
          const rg = ctx.createLinearGradient(px, py - T * .3, px, py + T * .3);
          rg.addColorStop(0, '#ffe08a'); rg.addColorStop(1, '#f5a524');
          ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(px, py, T * .3, 0, 7); ctx.fill();
          const wg = ctx.createLinearGradient(px, py - T * .22, px, py + T * .22);
          wg.addColorStop(0, '#6fd0ff'); wg.addColorStop(1, '#1688ff');
          ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(px, py, T * .22, 0, 7); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.beginPath();
          const s = T * .11, dy = py + T * .02;
          ctx.moveTo(px, dy - s * 1.3); ctx.bezierCurveTo(px + s * .2, dy - s * .7, px + s, dy - s * .1, px + s, dy + s * .35);
          ctx.arc(px, dy + s * .35, s, 0, Math.PI); ctx.bezierCurveTo(px - s, dy - s * .1, px - s * .2, dy - s * .7, px, dy - s * 1.3); ctx.fill();
        }
        if (kb && !won) {
          ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.5;
          rr(ctx, PAD + cx * T + 2, PAD + cy * T + 2, T - 4, T - 4, T * .18); ctx.stroke();
        }
        fx.draw(ctx);
      });

      newLevel();
      api.score(solvedCount || '—');
    }
  });
})();

