
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const F = (px, w = 900) => `${w} ${px}px Nunito, system-ui, sans-serif`;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const onControl = e => !!(e.target && e.target.closest && e.target.closest('button, a, input, textarea, select'));
  const evT = e => { const n = performance.now(), t = e && e.timeStamp; return t > 0 && t <= n + 1 && n - t < 400 ? t : n; };
  const fold = (u, lo, hi) => { const L = hi - lo, x = ((u % (2 * L)) + 2 * L) % (2 * L); return x <= L ? lo + x : hi - (x - L); };
  const DESC = 'display:block;margin-top:10px;font-size:13.5px;font-weight:700;color:var(--muted)';

  function sweeper() {
    let t0 = 0, u0 = 0, v = 0;
    const u = t => u0 + v * Math.max(0, t - t0) / 1000;
    return { u, run(t, vel) { u0 = u(t); t0 = t; v = vel; }, freeze(t) { u0 = u(t); t0 = t; v = 0; }, reset(t, vel) { t0 = t; u0 = 0; v = vel; } };
  }

  const chips = (key, names, cur) => `<span class="g-row" style="margin-top:14px;gap:6px">${names.map((n, i) => `<button class="g-btn sm${i === cur ? '' : ' ghost'}" data-opt="${key}${i}">${n}</button>`).join('')}</span>`;
  function bindOpts(root, api, fn) {
    const f = root.parentNode;
    const mark = (key, v) => { if (f) f.querySelectorAll(`[data-opt^="${key}"]`).forEach(x => x.classList.toggle('ghost', x.dataset.opt !== key + v)); };
    if (f) api.on(f, 'click', e => {
      const b = e.target.closest && e.target.closest('[data-opt]');
      if (!b) return;
      const key = b.dataset.opt[0], v = +b.dataset.opt.slice(1);
      mark(key, v); api.sfx('tap'); fn(key, v);
    });
    return mark;
  }
  const setDesc = (root, html) => { const d = root.parentNode && root.parentNode.querySelector('[data-desc]'); if (d) d.innerHTML = html; };

  function makeFx() {
    const ps = [], rings = [], txt = [];
    return {
      burst(x, y, n, cols, sp = 220, life = .7, size = 6, grav = 600) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * TAU, v = sp * (.35 + Math.random() * .65);
          ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * .3, l: life * (.6 + Math.random() * .4), m: life, s: size * (.6 + Math.random() * .8), c: cols[i % cols.length], r: Math.random() * TAU, vr: rnd(-9, 9), g: grav, sq: i % 3 === 0 });
        }
      },
      ring(x, y, r0, r1, c, life = .5, w = 5) { rings.push({ x, y, r0, r1, c, l: life, m: life, w }); },
      text(x, y, s, c, size = 28, life = .9) { txt.push({ x, y, s, c, size, l: life, m: life }); },
      clear() { ps.length = 0; rings.length = 0; txt.length = 0; },
      update(dt) {
        for (let i = ps.length; i--;) {
          const p = ps[i];
          if ((p.l -= dt) <= 0) { ps.splice(i, 1); continue; }
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; p.r += p.vr * dt;
        }
        for (let i = rings.length; i--;) if ((rings[i].l -= dt) <= 0) rings.splice(i, 1);
        for (let i = txt.length; i--;) { const t = txt[i]; if ((t.l -= dt) <= 0) txt.splice(i, 1); else t.y -= 40 * dt; }
      },
      draw(ctx) {
        for (const r of rings) {
          const k = 1 - r.l / r.m;
          ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = r.w * (1 - k) + .5;
          ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * easeOut(k), 0, TAU); ctx.stroke();
        }
        for (const p of ps) {
          ctx.globalAlpha = Math.min(1, p.l / p.m * 2); ctx.fillStyle = p.c;
          if (p.sq) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s / 2, 0, TAU); ctx.fill(); }
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        for (const t of txt) {
          const k = 1 - t.l / t.m, sc = k < .15 ? .6 + k / .15 * .5 : 1.1 - Math.min(.1, (k - .15) * .5);
          ctx.globalAlpha = Math.min(1, t.l / t.m * 3);
          ctx.font = F(Math.round(t.size * sc));
          ctx.fillStyle = 'rgba(31,29,43,.3)'; ctx.fillText(t.s, t.x, t.y + 3);
          ctx.fillStyle = t.c; ctx.fillText(t.s, t.x, t.y);
        }
        ctx.globalAlpha = 1;
      }
    };
  }

  const ST_MODES = [
    { name: 'Classic', desc: 'Slabs speed up slowly as the tower climbs.', v0: 190, dv: 7, vmax: 430 },
    { name: 'Speed', desc: 'Fast slabs from the very first drop, and they keep getting faster.', v0: 310, dv: 10, vmax: 600 }
  ];
  Ameplay.register({
    id: 'stack',
    title: 'Stack',
    category: 'Timing',
    blurb: 'Drop each slab dead on top. Any overhang gets sliced away.',
    help: '<kbd>Space</kbd>, click or tap to drop the block · line it up exactly for a Perfect',
    better: 'high',
    width: 620,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="12" y="44" width="34" height="10" rx="2"/><rect x="16" y="34" width="30" height="10" rx="2"/><rect x="16" y="24" width="24" height="10" rx="2"/><rect x="44" y="10" width="10" height="9" rx="2" transform="rotate(24 49 14.5)" fill="currentColor" opacity=".3" stroke="none"/><path d="M40 26l6 6M46 18v6" opacity=".3"/></svg>',
    css: `.gm-stack{touch-action:none;cursor:pointer}`,
    mount(root, api) {
      const W = 520, H = 680, S0 = 150, BH = 26, K = .866, TOL = 5, ANCHOR = 370;
      const { ctx } = api.canvas(W, H);
      const fx = makeFx(), SW = sweeper();
      const sv = Object.assign({ mode: 0, best: [] }, api.load() || {});
      if (!ST_MODES[sv.mode]) sv.mode = 0;
      if (!Array.isArray(sv.best)) sv.best = [];
      let M = ST_MODES[sv.mode];
      let st = 'menu', blocks = [], cur = null, pieces = [], rings = [], msg = null, run = 0;
      let score = 0, perfects = 0, pstreak = 0, camY = 0, camS = 1, hue0 = rnd(0, 360), bgH = hue0, shake = 0;
      const bubbles = Array.from({ length: 14 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(6, 26), p: rnd(.15, .45) }));
      const col = h => ({ t: `hsl(${h},82%,69%)`, l: `hsl(${h},70%,55%)`, r: `hsl(${(h + 8) % 360},64%,43%)` });
      const hueAt = lv => (hue0 + lv * 9) % 360;
      const top = () => blocks[blocks.length - 1];
      const speed = () => Math.min(M.vmax, M.v0 + M.dv * score);

      function reset() {
        hue0 = rnd(0, 360); bgH = hue0;
        blocks = [{ x: -S0 / 2, z: -S0 / 2, w: S0, d: S0, level: 0, c: col(hueAt(0)) }];
        pieces = []; rings = []; msg = null; fx.clear();
        score = perfects = pstreak = 0;
        spawn(performance.now());
      }
      function spawn(t) {
        const b = top(), level = b.level + 1, ax = level % 2 ? 'x' : 'z', R = S0 * 1.3, c = ax === 'x' ? b.x : b.z;
        cur = { x: b.x, z: b.z, w: b.w, d: b.d, level, ax, lo: c - R, hi: c + R, c: col(hueAt(level)) };
        SW.reset(t, st === 'play' ? speed() : 120);
      }
      function place(t) {
        const p = fold(SW.u(t), cur.lo, cur.hi);
        if (cur.ax === 'x') cur.x = p; else cur.z = p;
        return p;
      }
      function drop(e) {
        if (st !== 'play' || !cur) return;
        const t = evT(e), p = place(t), b = top(), X = cur.ax === 'x';
        SW.freeze(t);
        const bp = X ? b.x : b.z, bs = X ? b.w : b.d, cs = X ? cur.w : cur.d;
        const perfect = Math.abs(p - bp) <= TOL, q = perfect ? bp : p;
        const L = Math.max(q, bp), R = Math.min(q + cs, bp + bs);
        const y0 = (cur.level - 1) * BH;
        const piece = (a, s, side) => pieces.push(Object.assign(X ? { x: a, z: cur.z, w: s, d: cur.d } : { x: cur.x, z: a, w: cur.w, d: s }, { y0, vy: 0, ax: cur.ax, side, c: cur.c, age: 0 }));
        if (R - L < 1) {
          if (X) cur.x = q; else cur.z = q;
          piece(q, cs, q < bp ? -1 : 1);
          cur = null; st = 'over'; pstreak = 0; shake = 1;
          api.sfx('lose');
          const id = run;
          api.timeout(() => { if (id === run) finish(); }, 1300);
          return;
        }
        if (q < L) piece(q, L - q, -1);
        if (q + cs > R) piece(R, q + cs - R, 1);
        const nb = X ? { x: L, z: cur.z, w: R - L, d: cur.d } : { x: cur.x, z: L, w: cur.w, d: R - L };
        nb.level = cur.level; nb.c = cur.c;
        blocks.push(nb);
        score++;
        const [sx, sy] = proj(nb.x + nb.w / 2, nb.level * BH, nb.z + nb.d / 2);
        if (perfect) {
          perfects++; pstreak++;
          rings.push({ b: nb, l: 1 });
          if (pstreak >= 3) {
            const g = Math.min(12, S0 - (X ? nb.w : nb.d));
            if (g > 0) { if (X) { nb.x -= g / 2; nb.w += g; } else { nb.z -= g / 2; nb.d += g; } }
          }
          msg = { text: pstreak > 1 ? 'PERFECT ×' + pstreak : 'PERFECT', life: 1 };
          fx.burst(sx, sy, 16 + Math.min(20, pstreak * 3), ['#fff', '#ffd166', nb.c.t], 260, .8, 7, 500);
          if (!chime(pstreak)) api.sfx('good');
        } else {
          pstreak = 0;
          fx.burst(sx, sy, 6, ['#fff', nb.c.t], 140, .5, 5, 500);
          api.sfx('pop');
        }
        if (score % 10 === 0) fx.text(sx, sy - 70, score + '!', '#fff', 30, 1);
        api.score(score);
        spawn(t);
      }
      function finish() {
        const isNew = api.submit(score);
        if (score > (sv.best[sv.mode] || 0)) { sv.best[sv.mode] = score; api.save(sv); }
        api.overlay({
          kicker: isNew ? 'New best!' : M.name, title: score + (score === 1 ? ' block' : ' blocks'),
          stats: [['Score', score], ['Perfects', perfects], ['Best', sv.best[sv.mode] || '—']],
          button: 'Play again', onAction: startRun, secondary: 'Modes', onSecondary: menu
        });
      }
      function startRun() {
        run++; st = 'play';
        reset();
        api.score(0);
      }
      function menu() {
        run++; st = 'menu';
        reset();
        api.overlay({
          kicker: 'Timing', title: 'Stack',
          text: `Drop each sliding slab onto the tower. Whatever hangs over is sliced off. Land it exactly for a Perfect, and three in a row grows the slab back.${chips('m', ST_MODES.map(m => m.name), sv.mode)}<span data-desc style="${DESC}">${M.desc}</span>`,
          button: 'Play', onAction: startRun
        });
      }
      const mark = bindOpts(root, api, (k, i) => { if (k === 'm') setMode(i); });
      function setMode(i) {
        if (st !== 'menu' || !ST_MODES[i]) return;
        sv.mode = i; M = ST_MODES[i]; api.save(sv); setDesc(root, M.desc);
      }

      function step(dt) {
        for (const p of pieces) {
          p.vy -= 1500 * dt; p.y0 += p.vy * dt; p.age += dt;
          if (p.ax === 'x') p.x += p.side * 40 * dt; else p.z += p.side * 40 * dt;
        }
        for (let i = pieces.length; i--;) if (pieces[i].age >= 1.6) pieces.splice(i, 1);
        for (let i = rings.length; i--;) if ((rings[i].l -= dt / .55) <= 0) rings.splice(i, 1);
        if (msg && (msg.life -= dt / 1.1) <= 0) msg = null;
        const n = top().level;
        let tS = 1, tY = n * BH;
        if (st === 'over') {
          tS = Math.min(1, (H - 300) / (n * BH + 200));
          tY = (H / 2 + 60 - ANCHOR) / tS + n * BH / 2;
        }
        const k = 1 - Math.exp(-dt * 5);
        camS += (tS - camS) * k; camY += (tY - camY) * k;
        bgH += (hue0 + n * 9 - bgH) * (1 - Math.exp(-dt * 2));
        shake = Math.max(0, shake - dt * 2.5);
        for (const b of bubbles) if ((b.y -= 14 * b.p * dt + 0) < -30) { b.y = H + 30; b.x = rnd(0, W); }
        fx.update(dt);
      }

      const proj = (x, y, z) => [(x - z) * K, (x + z) * .5 - y];
      function box(x, z, w, d, y0, hgt, c) {
        const y1 = y0 + hgt;
        const ax = (x - z) * K, ay = (x + z) * .5, bx = (x + w - z) * K, by = (x + w + z) * .5;
        const cx = (x + w - z - d) * K, cy = (x + w + z + d) * .5, dx = (x - z - d) * K, dy = (x + z + d) * .5;
        ctx.fillStyle = c.l; ctx.beginPath(); ctx.moveTo(dx, dy - y1); ctx.lineTo(cx, cy - y1); ctx.lineTo(cx, cy - y0); ctx.lineTo(dx, dy - y0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c.r; ctx.beginPath(); ctx.moveTo(cx, cy - y1); ctx.lineTo(bx, by - y1); ctx.lineTo(bx, by - y0); ctx.lineTo(cx, cy - y0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c.t; ctx.beginPath(); ctx.moveTo(ax, ay - y1); ctx.lineTo(bx, by - y1); ctx.lineTo(cx, cy - y1); ctx.lineTo(dx, dy - y1); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(dx, dy - y1); ctx.lineTo(cx, cy - y1); ctx.lineTo(bx, by - y1); ctx.stroke();
      }
      function diamond(x, z, w, d, y) {
        ctx.beginPath();
        ctx.moveTo((x - z) * K, (x + z) * .5 - y); ctx.lineTo((x + w - z) * K, (x + w + z) * .5 - y);
        ctx.lineTo((x + w - z - d) * K, (x + w + z + d) * .5 - y); ctx.lineTo((x - z - d) * K, (x + z + d) * .5 - y); ctx.closePath();
      }
      let skyG = null, skyH = -1;
      function draw(now) {
        const h = Math.round((((bgH % 360) + 360) % 360) * 2) / 2;
        if (h !== skyH) {
          skyH = h; skyG = ctx.createLinearGradient(0, 0, 0, H);
          skyG.addColorStop(0, `hsl(${(h + 40) % 360},75%,86%)`); skyG.addColorStop(1, `hsl(${(h + 80) % 360},62%,64%)`);
        }
        ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,.18)';
        for (const b of bubbles) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); }
        ctx.save();
        ctx.translate(W / 2 + (shake ? Math.sin(now * .08) * 8 * shake : 0), ANCHOR);
        ctx.scale(camS, camS); ctx.translate(0, camY);
        ctx.lineWidth = 1.5 / camS; ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineJoin = 'round';
        const b0 = top(), depth = b0.x + b0.w / 2 + b0.z + b0.d / 2;
        for (const p of pieces) if (p.x + p.w / 2 + p.z + p.d / 2 < depth) drawPiece(p);
        const lo = st === 'over' ? 0 : Math.max(0, blocks.length - 40);
        if (lo > 0) { const b = blocks[0]; box(b.x, b.z, b.w, b.d, -900, 900, b.c); }
        for (let i = lo; i < blocks.length; i++) {
          const b = blocks[i];
          if (i === 0) box(b.x, b.z, b.w, b.d, -900, 900, b.c); else box(b.x, b.z, b.w, b.d, (b.level - 1) * BH, BH, b.c);
        }
        if (cur) {
          place(now);
          const X0 = Math.max(cur.x, b0.x), X1 = Math.min(cur.x + cur.w, b0.x + b0.w), Z0 = Math.max(cur.z, b0.z), Z1 = Math.min(cur.z + cur.d, b0.z + b0.d);
          if (X1 > X0 && Z1 > Z0) { ctx.fillStyle = 'rgba(30,20,60,.16)'; diamond(X0, Z0, X1 - X0, Z1 - Z0, b0.level * BH); ctx.fill(); }
          box(cur.x, cur.z, cur.w, cur.d, (cur.level - 1) * BH, BH, cur.c);
        }
        for (const p of pieces) if (p.x + p.w / 2 + p.z + p.d / 2 >= depth) drawPiece(p);
        for (const r of rings) {
          const b = r.b, e = (1 - r.l) * 22;
          ctx.globalAlpha = r.l; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 / camS;
          diamond(b.x - e, b.z - e, b.w + 2 * e, b.d + 2 * e, b.level * BH); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        fx.draw(ctx);
        ctx.restore();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = F(84); ctx.fillStyle = 'rgba(31,29,43,.16)'; ctx.fillText(String(score), W / 2, 104);
        ctx.fillStyle = '#fff'; ctx.fillText(String(score), W / 2, 98);
        if (msg) {
          ctx.globalAlpha = Math.min(1, msg.life * 2.5);
          ctx.font = F(20); ctx.letterSpacing = '2px';
          ctx.fillStyle = 'rgba(31,29,43,.2)'; ctx.fillText(msg.text, W / 2, 160 - (1 - msg.life) * 8);
          ctx.fillStyle = '#fff'; ctx.fillText(msg.text, W / 2, 157 - (1 - msg.life) * 8);
          ctx.letterSpacing = '0px'; ctx.globalAlpha = 1;
        }
        ctx.font = F(12); ctx.letterSpacing = '2px'; ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.fillText(`${M.name.toUpperCase()} · BEST ${sv.best[sv.mode] || 0}`, W / 2, 40); ctx.letterSpacing = '0px';
      }
      function drawPiece(p) {
        ctx.globalAlpha = p.age < .6 ? 1 : Math.max(0, 1 - (p.age - .6));
        box(p.x, p.z, p.w, p.d, p.y0, BH, p.c);
        ctx.globalAlpha = 1;
      }

      let cac = null;
      function chime(k) {
        if (api.muted) return false;
        try {
          if (!cac) cac = new (window.AudioContext || window.webkitAudioContext)();
          if (cac.state === 'suspended') { const p = cac.resume(); if (p && p.catch) p.catch(() => {}); }
          const STEPS = [0, 2, 4, 7, 9], i = Math.min(k - 1, 9), f = 523.25 * Math.pow(2, (Math.floor(i / 5) * 12 + STEPS[i % 5]) / 12), t = cac.currentTime;
          [[f, .16, 'triangle'], [f * 2, .05, 'sine']].forEach(([fr, v, ty]) => {
            const o = cac.createOscillator(), g = cac.createGain();
            o.type = ty; o.frequency.setValueAtTime(fr, t);
            g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .5);
            o.connect(g).connect(cac.destination); o.start(t); o.stop(t + .52);
          });
          return true;
        } catch (e) { return false; }
      }
      api.loop((dt, now) => { step(dt); draw(now); });
      api.on(window, 'keydown', e => {
        if (st === 'menu' && /^Digit[1-2]$/.test(e.code)) { const i = +e.code[5] - 1; setMode(i); mark('m', i); api.sfx('tap'); return; }
        if ((e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter' && e.code !== 'ArrowDown') || e.repeat || onControl(e)) return;
        e.preventDefault(); drop(e);
      });
      api.on(root, 'pointerdown', e => { if (e.button === 0) drop(e); });
      menu();
      return { destroy() { if (cac) try { const p = cac.close(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } };
    }
  });
})();

