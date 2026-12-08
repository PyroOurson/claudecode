
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const F = (px, w = 900) => `${w} ${px}px Nunito, system-ui, sans-serif`;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const easeIO = k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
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

  const PS_MODES = [
    { name: 'Classic', desc: 'One miss ends the run. Every stop shrinks the zone and speeds up the marker.', v0: .55, vmax: 1.6, g: 1.055, w0: .2, shrink: .92, wmin: .045, pts: 1, bg: ['#c9a2f0', '#8448c2'] },
    { name: 'Zen', desc: '60 calm seconds with no game over. A miss only resets your streak.', v0: .42, vmax: .85, g: 1.025, w0: .22, shrink: .965, wmin: .1, pts: 1, time: 60, bg: ['#8ee8d6', '#22958d'] },
    { name: 'Hardcore', desc: 'Fast marker, tiny zone, double points. One miss ends it.', v0: .82, vmax: 2.1, g: 1.06, w0: .14, shrink: .9, wmin: .035, pts: 2, bg: ['#ffa0ad', '#c42e5c'] }
  ];
  const CONF = ['#ffd166', '#4fd38e', '#ffffff', '#ff8fab', '#9bf6ff'];
  const SPARK = [[64, 58, 13, '#ffd166', 0], [586, 74, 10, '#fff', 1.7], [570, 286, 12, '#ffd166', 3.1], [82, 282, 9, '#fff', 4.4], [210, 40, 7, '#fff', 2.3]];

  Ameplay.register({
    id: 'perfect-stop',
    title: 'Perfect Stop',
    category: 'Timing',
    blurb: 'Stop the sweeping marker inside the zone. It only gets tighter.',
    help: '<kbd>Space</kbd>, click or tap to stop the marker · land on the green centre for a Perfect',
    better: 'high',
    width: 700,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="23" width="52" height="18" rx="6"/><rect x="29" y="27" width="16" height="10" rx="2.5" fill="currentColor" opacity=".3" stroke="none"/><path d="M38 17v30"/><circle cx="38" cy="14" r="3" fill="currentColor"/></svg>',
    css: `.gm-perfect-stop{touch-action:none;cursor:pointer}.gm-perfect-stop.g-root{min-height:440px}.gm-perfect-stop .g-hud{gap:8px 44px}`,
    mount(root, api) {
      const W = 640, H = 320, TX = 40, TW = W - 80, TY = 186, TH = 68, GX = TX + 22, GW = TW - 44, GY = TY + 16, GH = TH - 32, MM = .06, HOLD = 550;
      root.innerHTML = `<div class="g-hud">
          <div class="g-stat"><span class="k">Score</span><span class="v" data-k="s">0</span></div>
          <div class="g-stat"><span class="k">Perfects</span><span class="v" data-k="p">0</span></div>
          <div class="g-stat"><span class="k" data-k="k3">Speed</span><span class="v" data-k="v3">1.0x</span></div>
        </div>`;
      const q = s => root.querySelector(s);
      const scoreEl = q('[data-k="s"]'), perfEl = q('[data-k="p"]'), k3 = q('[data-k="k3"]'), v3 = q('[data-k="v3"]');
      const { ctx } = api.canvas(W, H);
      const fx = makeFx(), SW = sweeper();
      const sv = Object.assign({ mode: 0, best: [] }, api.load() || {});
      if (!PS_MODES[sv.mode]) sv.mode = 0;
      if (!Array.isArray(sv.best)) sv.best = [];
      let M = PS_MODES[sv.mode];
      let st = 'menu', zc = .66, zw = M.w0, tw = null, holdUntil = 0, endAt = 0, run = 0, lastSec = -1;
      let score = 0, streak = 0, topStreak = 0, hits = 0, perfects = 0, v = M.v0;
      let shake = 0, bump = 0, flash = 0, flashC = '#fff', glow = 0, deadT = 0;

      const soft = s => {
        if (s > 1 - MM) { const d = s - (1 - MM); return 1 - MM + d - d * d / (4 * MM); }
        if (s < MM) { const d = MM - s; return MM - d + d * d / (4 * MM); }
        return s;
      };
      const at = t => soft(fold(SW.u(t), -MM, 1 + MM));
      SW.run(performance.now(), .3);

      function pickZone(w, avoid) {
        let c = .5;
        for (let i = 0; i < 40; i++) {
          c = w / 2 + .03 + Math.random() * (1 - w - .06);
          if (Math.abs(c - zc) > .18 && Math.abs(c - avoid) > w / 2 + .12) break;
        }
        return c;
      }
      const slideTo = (c, w, delay) => { tw = { c0: zc, w0: zw, c1: c, w1: w, t: -delay, d: .38 }; };
      function hud() {
        scoreEl.textContent = score; perfEl.textContent = perfects;
        k3.textContent = M.time ? 'Time' : 'Speed';
        v3.textContent = M.time ? (st === 'menu' ? M.time : Math.max(0, Math.ceil((endAt - performance.now()) / 1000))) + 's' : (v / .55).toFixed(1) + 'x';
      }

      function stop(e) {
        if (st !== 'play') return;
        const t = evT(e), x = at(t);
        SW.freeze(t);
        const d = Math.abs(x - zc);
        if (d <= zw / 2) hit(x, d <= zw * .1); else miss(d - zw / 2, x);
      }
      function hit(x, perfect) {
        hits++; streak++; topStreak = Math.max(topStreak, streak);
        score += (perfect ? 3 : 1) * M.pts;
        if (perfect) perfects++;
        v = Math.min(M.vmax, M.v0 * Math.pow(M.g, hits));
        hud(); api.score(score);
        const mx = GX + x * GW, my = GY + GH / 2;
        fx.burst(mx, my, perfect ? 30 : 12, perfect ? CONF : ['#fff', '#ffd166', '#ffe9a8'], perfect ? 320 : 210, .85, 8, 700);
        if (perfect) { fx.ring(mx, my, 12, 120, '#fff', .55, 6); flash = .5; flashC = '#fff'; }
        fx.text(clamp(mx, 90, W - 90), TY - 52, perfect ? 'PERFECT!' : 'GOOD', perfect ? '#ffd166' : '#fff', perfect ? 32 : 26);
        if (streak % 10 === 0) fx.text(W / 2, 30, streak + ' STREAK!', '#fff', 22, 1.2);
        bump = 1; glow = 1;
        api.sfx(perfect ? 'good' : 'tap');
        const nw = Math.max(M.wmin, zw * M.shrink);
        slideTo(pickZone(nw, x), nw, .1);
        st = 'hold'; holdUntil = performance.now() + HOLD;
      }
      function miss(dist, x) {
        const mx = GX + x * GW;
        shake = 1; flash = .6; flashC = '#ff3b5c'; deadT = .6;
        fx.text(clamp(mx, 90, W - 90), TY - 52, 'MISS', '#ffd6dd', 28);
        fx.burst(mx, GY + GH / 2, 10, ['#ff5d6c', '#fff'], 180, .6, 6, 600);
        if (M.time) {
          streak = 0; api.sfx('bad');
          slideTo(pickZone(zw, x), zw, .25);
          st = 'hold'; holdUntil = performance.now() + 800;
          return;
        }
        st = 'over'; deadT = 99; api.sfx('lose');
        const id = run;
        api.timeout(() => { if (id === run && st === 'over') finish(dist < .012 ? 'So close!' : 'Missed!'); }, 900);
      }
      function finish(title) {
        const isNew = api.submit(score);
        if (score > (sv.best[sv.mode] || 0)) { sv.best[sv.mode] = score; api.save(sv); }
        api.overlay({
          kicker: isNew ? 'New best!' : M.name, title,
          stats: [['Score', score], ['Streak', topStreak], ['Perfects', perfects], ['Best', sv.best[sv.mode] || '—']],
          button: 'Play again', onAction: startRun, secondary: 'Modes', onSecondary: menu
        });
      }
      function startRun() {
        run++;
        const now = performance.now();
        score = streak = topStreak = hits = perfects = 0; v = M.v0; deadT = 0; shake = 0; fx.clear();
        SW.freeze(now);
        slideTo(pickZone(M.w0, at(now)), M.w0, 0);
        st = 'hold'; holdUntil = now + HOLD; endAt = M.time ? now + HOLD + M.time * 1000 : 0; lastSec = -1;
        hud(); api.score(0);
      }
      function menu() {
        run++; st = 'menu'; deadT = 0;
        SW.run(performance.now(), .3);
        hud();
        api.overlay({
          kicker: 'Timing', title: 'Perfect Stop',
          text: `Stop the sweeping marker inside the yellow zone. Land on the green centre for a Perfect worth triple.${chips('m', PS_MODES.map(m => m.name), sv.mode)}<span data-desc style="${DESC}">${M.desc}</span>`,
          button: 'Play', onAction: startRun
        });
      }
      function setMode(i) {
        if (st !== 'menu' || !PS_MODES[i]) return;
        sv.mode = i; M = PS_MODES[i]; api.save(sv);
        zw = M.w0; v = M.v0;
        setDesc(root, M.desc); hud();
      }
      const mark = bindOpts(root, api, (k, i) => { if (k === 'm') setMode(i); });

      const pillP = (x, y, w, h) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); };
      const circ = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
      function star4(x, y, r) {
        ctx.beginPath(); ctx.moveTo(x, y - r);
        ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
      }
      let bgG = null, bgM = null;
      function draw(now) {
        if (bgM !== M) {
          bgM = M; bgG = ctx.createRadialGradient(W * .55, H * .35, 10, W * .55, H * .4, W * .75);
          bgG.addColorStop(0, M.bg[0]); bgG.addColorStop(1, M.bg[1]);
        }
        ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
        const t = now / 1000, dead = deadT > 0;
        ctx.save();
        if (shake > 0) ctx.translate(Math.sin(now * .09) * 10 * shake, Math.cos(now * .11) * 4 * shake);
        ctx.fillStyle = 'rgba(255,255,255,.08)';
        circ(W * .55, 150, 150 + bump * 18); circ(W * .55, 150, 96 + bump * 10);
        for (const [x, y, r, c, ph] of SPARK) { ctx.fillStyle = c; ctx.globalAlpha = .85; star4(x, y, r * (.7 + .3 * Math.sin(t * 2.2 + ph))); }
        ctx.globalAlpha = 1;
        const sc = 1 + bump * .2;
        ctx.save(); ctx.translate(W / 2, 84); ctx.scale(sc, sc);
        ctx.font = F(80); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(40,10,70,.25)'; ctx.fillText(streak, 0, 6);
        ctx.fillStyle = '#fff'; ctx.fillText(streak, 0, 0);
        ctx.restore();
        ctx.font = F(13); ctx.letterSpacing = '3px'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.textAlign = 'center';
        ctx.fillText('STREAK', W / 2, 136); ctx.letterSpacing = '0px';

        ctx.fillStyle = 'rgba(40,10,70,.28)'; pillP(TX + 8, TY + 16, TW, TH); ctx.fill();
        ctx.fillStyle = '#251a38'; pillP(TX, TY + 9, TW, TH); ctx.fill();
        ctx.fillStyle = '#3a2a58'; pillP(TX, TY, TW, TH); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.09)'; pillP(TX + 14, TY + 4, TW - 28, 9); ctx.fill();
        ctx.fillStyle = '#1b1229'; pillP(GX, GY, GW, GH); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.2)';
        for (let i = 1; i < 10; i++) circ(GX + GW * i / 10, GY + GH + 8, i === 5 ? 2.6 : 1.7);

        const zx = GX + (zc - zw / 2) * GW, zp = zw * GW;
        ctx.save(); pillP(GX, GY, GW, GH); ctx.clip();
        if (!dead && glow > 0) { ctx.fillStyle = `rgba(255,209,102,${(glow * .35).toFixed(3)})`; ctx.fillRect(zx - 14 * glow, GY, zp + 28 * glow, GH); }
        ctx.fillStyle = dead ? '#6b5f80' : '#ffd166'; ctx.fillRect(zx, GY, zp, GH);
        ctx.fillStyle = dead ? '#857a99' : '#4fd38e'; ctx.fillRect(zx + zp * .4, GY, zp * .2, GH);
        ctx.fillStyle = 'rgba(255,255,255,.38)'; ctx.fillRect(zx, GY, zp, 7);
        ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fillRect(zx, GY + GH - 6, zp, 6);
        ctx.fillStyle = '#fff'; ctx.fillRect(zx + zp / 2 - 1, GY + 6, 2, GH - 12);
        if (glow > 0) { ctx.fillStyle = `rgba(255,255,255,${(glow * .55).toFixed(3)})`; ctx.fillRect(zx, GY, zp, GH); }
        ctx.restore();

        const mx = GX + at(now) * GW;
        if (st === 'play') {
          ctx.fillStyle = 'rgba(255,255,255,.14)';
          for (let i = 1; i <= 3; i++) { const gx = GX + at(now - i * 14) * GW; ctx.beginPath(); ctx.roundRect(gx - 9, TY - 22, 18, TH + 44, 9); ctx.fill(); }
        }
        ctx.fillStyle = 'rgba(30,10,50,.32)'; ctx.beginPath(); ctx.roundRect(mx - 5, TY - 16, 18, TH + 46, 9); ctx.fill();
        const mc = dead ? '#ff5d6c' : '#fff';
        ctx.fillStyle = mc; ctx.beginPath(); ctx.roundRect(mx - 9, TY - 22, 18, TH + 44, 9); ctx.fill();
        ctx.fillStyle = dead ? '#d63a4c' : '#e4dcf3'; ctx.fillRect(mx + 2, TY - 14, 4, TH + 28);
        ctx.fillStyle = mc; ctx.beginPath(); ctx.moveTo(mx - 12, TY - 40); ctx.lineTo(mx + 12, TY - 40); ctx.lineTo(mx, TY - 27); ctx.closePath(); ctx.fill();
        ctx.restore();

        if (M.time) {
          const k = st === 'menu' ? 1 : clamp((endAt - now) / (M.time * 1000), 0, 1);
          ctx.fillStyle = 'rgba(255,255,255,.25)'; pillP(TX, H - 26, TW, 10); ctx.fill();
          ctx.fillStyle = k < .15 ? '#ffd6dd' : '#fff'; pillP(TX, H - 26, Math.max(10, TW * k), 10); ctx.fill();
        } else {
          ctx.font = F(12); ctx.letterSpacing = '2px'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(`${M.name.toUpperCase()} · BEST ${sv.best[sv.mode] || 0}`, W / 2, H - 22); ctx.letterSpacing = '0px';
        }
        fx.draw(ctx);
        if (flash > 0) { ctx.globalAlpha = flash * .35; ctx.fillStyle = flashC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      }

      let lastNow = 0;
      api.loop((dt, now) => {
        if (lastNow && now - lastNow > 400) { holdUntil += now - lastNow; endAt += now - lastNow; }
        lastNow = now;
        if (tw) {
          tw.t += dt;
          if (tw.t > 0) {
            const k = easeIO(Math.min(1, tw.t / tw.d));
            zc = tw.c0 + (tw.c1 - tw.c0) * k; zw = tw.w0 + (tw.w1 - tw.w0) * k;
            if (tw.t >= tw.d) tw = null;
          }
        }
        if (st === 'hold' && now >= holdUntil) { SW.run(holdUntil, v); st = 'play'; }
        if (M.time && (st === 'play' || st === 'hold')) {
          const sec = Math.max(0, Math.ceil((endAt - now) / 1000));
          if (sec !== lastSec) { lastSec = sec; v3.textContent = sec + 's'; if (sec > 0 && sec <= 5) api.sfx('tick'); }
          if (now >= endAt) { st = 'over'; SW.freeze(now); api.sfx('win'); finish('Time!'); }
        }
        shake = Math.max(0, shake - dt * 2.2); bump = Math.max(0, bump - dt * 4); flash = Math.max(0, flash - dt * 3);
        glow = Math.max(0, glow - dt * 3.5); deadT = Math.max(0, deadT - dt);
        fx.update(dt);
        draw(now);
      });
      api.on(window, 'keydown', e => {
        if (st === 'menu' && /^Digit[1-3]$/.test(e.code)) { const i = +e.code[5] - 1; setMode(i); mark('m', i); api.sfx('tap'); return; }
        if ((e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'NumpadEnter') || e.repeat || onControl(e)) return;
        e.preventDefault(); stop(e);
      });
      api.on(root, 'pointerdown', e => { if (e.button === 0 && !onControl(e)) stop(e); });
      menu();
    }
  });
})();

