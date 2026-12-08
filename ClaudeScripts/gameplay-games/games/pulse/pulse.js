
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const F = (px, w = 900) => `${w} ${px}px Nunito, system-ui, sans-serif`;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const onControl = e => !!(e.target && e.target.closest && e.target.closest('button, a, input, textarea, select'));
  const evT = e => { const n = performance.now(), t = e && e.timeStamp; return t > 0 && t <= n + 1 && n - t < 400 ? t : n; };
  const DESC = 'display:block;margin-top:10px;font-size:13.5px;font-weight:700;color:var(--muted)';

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

  const PAIRS = [[0, 3], [1, 2], [0, 2], [1, 3], [0, 1], [2, 3]];
  const SONGS = [
    { name: 'Easy', title: 'Sunny Steps', bpm0: 90, bpm1: 104, len: 50, spd: 380,
      pools: [['half'], ['half', 'quarters'], ['quarters', 'half', 'chords1'], ['quarters', 'syncop', 'chords1', 'altHalf']] },
    { name: 'Normal', title: 'Neon Drive', bpm0: 100, bpm1: 140, len: 60, spd: 470,
      pools: [['half', 'quarters', 'quarters'], ['quarters', 'quarters', 'altHalf', 'chords', 'syncop'], ['altHalf', 'alt', 'chords', 'stream', 'quarters', 'syncop'], ['alt', 'stream', 'streamFull', 'chords', 'chords4', 'altHalf']] },
    { name: 'Hard', title: 'Overclock', bpm0: 124, bpm1: 152, len: 64, spd: 560, holds: true,
      pools: [['quarters', 'altHalf', 'hold'], ['alt', 'chords', 'hold', 'syncop', 'holdRun'], ['stream', 'streamFull', 'chords4', 'hold', 'holdRun', 'alt'], ['streamFull', 'chords4', 'holdRun', 'stream', 'hold2']] }
  ];
  function makeSong(cfg) {
    const LEN = cfg.len, beats = [];
    const bpmAt = t => cfg.bpm0 + (cfg.bpm1 - cfg.bpm0) * clamp(t / (LEN - 6), 0, 1);
    for (let t = 0, k = 0; t < LEN + 4; k++) { beats.push({ t, k, down: k % 4 === 0 }); t += 60 / bpmAt(t); }
    for (let i = 0; i < beats.length - 1; i++) beats[i].half = (beats[i + 1].t - beats[i].t) / 2;
    beats[beats.length - 1].half = beats[beats.length - 2].half;
    const at = b => { const i = Math.floor(b); return beats[i].t + (b - i) * 2 * beats[i].half; };
    const notes = [];
    let last = -1, base = 0;
    const one = (...avoid) => {
      let ok = [0, 1, 2, 3].filter(l => l !== last && !avoid.includes(l));
      if (!ok.length) ok = [0, 1, 2, 3].filter(l => !avoid.includes(l));
      return ok[Math.floor(Math.random() * ok.length)];
    };
    const pair = () => { let q; do q = PAIRS[Math.floor(Math.random() * PAIRS.length)]; while (q.includes(last)); return q; };
    const put = (off, lanes) => {
      const t = at(base + off);
      for (const lane of lanes) notes.push({ t, lane, st: 0 });
      last = lanes.length === 1 ? lanes[0] : -1;
    };
    const hold = (off, len, lane) => { notes.push({ t: at(base + off), end: at(base + off + len), lane, st: 0, hs: 0 }); last = lane; };
    const PAT = {
      half() { put(0, [one()]); put(2, [one()]); },
      quarters() { for (let i = 0; i < 4; i++) put(i, [one()]); },
      chords1() { put(0, pair()); put(1, [one()]); put(2, [one()]); put(3, [one()]); },
      syncop() { put(0, [one()]); put(1, [one()]); put(1.5, [one()]); put(2.5, [one()]); put(3, [one()]); },
      altHalf() { put(0, [one()]); put(1, [one()]); const a = one(), b = one(a); for (let i = 0; i < 4; i++) put(2 + i / 2, [i % 2 ? b : a]); },
      alt() { const a = one(), b = one(a); for (let i = 0; i < 8; i++) put(i / 2, [i % 2 ? b : a]); },
      chords() { put(0, pair()); put(1, [one()]); put(2, pair()); put(3, [one()]); },
      chords4() { let p = null; for (let i = 0; i < 4; i++) { let q; do q = pair(); while (q === p); put(i, q); p = q; } },
      stream() { const seq = last === 0 ? [3, 2, 1, 0, 1, 2] : last === 3 || Math.random() < 0.5 ? [0, 1, 2, 3, 2, 1] : [3, 2, 1, 0, 1, 2]; seq.forEach((l, i) => put(i / 2, [l])); put(3, pair()); },
      streamFull() {
        const opts = [[0, 1, 2, 3, 2, 1, 0, 1], [3, 2, 1, 0, 1, 2, 3, 2], [0, 2, 1, 3, 0, 2, 1, 3], [3, 1, 2, 0, 3, 1, 2, 0]];
        const ok = opts.filter(o => o[0] !== last); ok[Math.floor(Math.random() * ok.length)].forEach((l, i) => put(i / 2, [l]));
      },
      hold() { const a = one(); hold(0, 2, a); const b = one(a); put(1, [b]); put(1.5, [one(a, b)]); put(2.5, [one(a)]); put(3, [one()]); },
      holdRun() { const a = one(), c = one(a), d = one(a, c); hold(0, 3, a); for (let i = 1; i <= 5; i++) put(i / 2, [i % 2 ? c : d]); },
      hold2() { const [a, b] = pair(); hold(0, 2, a); hold(0, 2, b); last = -1; const c = one(a, b); put(1, [c]); put(2.5, [one(a, b)]); put(3, [one()]); }
    };
    let prev = '', m = 1;
    for (; (m + 1) * 4 + 1 < beats.length && beats[m * 4].t < LEN - 3; m++) {
      base = m * 4;
      const p = beats[base].t / LEN;
      const pool = m % 8 === 0 ? ['half'] : cfg.pools[p < .12 ? 0 : p < .35 ? 1 : p < .65 ? 2 : 3];
      let name;
      do name = pool[Math.floor(Math.random() * pool.length)]; while (name === prev && pool.length > 1 && name !== 'quarters');
      prev = name;
      PAT[name]();
    }
    base = m * 4; put(0, pair());
    notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
    let lastT = 0;
    for (const n of notes) lastT = Math.max(lastT, n.end || n.t);
    const kept = beats.filter(b => b.t <= lastT + 0.01);
    kept.forEach(b => { b.hat = b.k >= 4 && b.t / LEN > 0.45 && b.t < lastT - 0.01; });
    return { notes, beats: kept, lastT, end: lastT + 1.2, countEnd: beats[4].t };
  }

  Ameplay.register({
    id: 'rhythm',
    title: 'Pulse',
    category: 'Timing',
    blurb: 'Four lanes, one steady beat. Hit every note right on the line.',
    help: '<kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd> or tap the lanes · hit each note as it crosses the line, keep holding long notes',
    better: 'high',
    width: 680,
    format: v => Number(v).toLocaleString('en-US'),
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="48" height="48" rx="10"/><path d="M20 8v48M32 8v48M44 8v48" opacity=".3"/><path d="M8 45h48"/><rect x="22" y="14" width="8" height="6" rx="3" fill="currentColor" stroke="none"/><rect x="46" y="23" width="8" height="6" rx="3" fill="currentColor" stroke="none"/><rect x="10" y="31" width="8" height="6" rx="3" fill="currentColor" stroke="none"/><rect x="34" y="42" width="8" height="6" rx="3" fill="currentColor" stroke="none"/></svg>',
    css: `
.am-gamebox.fs .gm-rhythm .pu-hud .k{color:rgba(255,255,255,.72)}.am-gamebox.fs .gm-rhythm .pu-hud .v{color:#fff}.am-gamebox.fs .gm-rhythm .pu-hud .v.hot{color:#ffd166}.am-gamebox.fs .gm-rhythm .pu-prog{background:rgba(255,255,255,.18)}
.gm-rhythm{gap:0}
.gm-rhythm .pu-col{width:min(100%,600px,max(260px,calc((100dvh - 344px) * .9375)));display:flex;flex-direction:column;gap:12px}
.gm-rhythm .pu-hud{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.gm-rhythm .pu-hud .g-stat{min-width:0}
.gm-rhythm .pu-hud .v.hot{color:var(--accent)}
.gm-rhythm .pu-prog{height:6px;border-radius:6px;background:var(--sunk2);overflow:hidden}
.gm-rhythm .pu-prog i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#ff70a6,#a24ee8,#4cc9f0,#72efdd);transform-origin:0 50%;transform:scaleX(0)}
.gm-rhythm .g-canvas{cursor:pointer}
@media (max-width:480px){.gm-rhythm ~ .g-overlay .g-ov-stats div{padding:10px 4px}.gm-rhythm ~ .g-overlay .g-ov-stats b{font-size:16px}.gm-rhythm ~ .g-overlay .g-ov-stats span{font-size:9px;letter-spacing:.08em}.gm-rhythm .pu-hud .v{font-size:18px}}
`,
    mount(root, api) {
      const W = 600, H = 640, LX = 48, LW = 126, LA = LW * 4, HIT = 540, PERF = 0.045, GOOD = 0.1, TAIL = 0.12;
      const KEYS = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3 }, LABELS = ['D', 'F', 'J', 'K'];
      const LC = ['#ff70a6', '#4cc9f0', '#ffd166', '#72efdd'], LD = ['#c93f78', '#2585b8', '#d9952f', '#25a896'];
      root.innerHTML = `<div class="pu-col"><div class="pu-hud">
          <div class="g-stat"><span class="k">Score</span><span class="v" data-k="s">0</span></div>
          <div class="g-stat"><span class="k">Multiplier</span><span class="v" data-k="m">1x</span></div>
          <div class="g-stat"><span class="k">Accuracy</span><span class="v" data-k="a">—</span></div>
        </div><div class="pu-prog"><i></i></div></div>`;
      const col = root.querySelector('.pu-col');
      const sEl = root.querySelector('[data-k="s"]'), mEl = root.querySelector('[data-k="m"]'), aEl = root.querySelector('[data-k="a"]');
      const bar = root.querySelector('.pu-prog i');
      const { canvas, ctx, toLocal } = api.canvas(W, H, col);
      canvas.style.width = '100%';
      const fx = makeFx();
      const sv = Object.assign({ song: 1, best: [] }, api.load() || {});
      if (!SONGS[sv.song]) sv.song = 1;
      if (!Array.isArray(sv.best)) sv.best = [];
      let cfg = SONGS[sv.song], SPD = cfg.spd;

      const bgG = ctx.createRadialGradient(W / 2, H * .95, 20, W / 2, H * .8, H * .95);
      bgG.addColorStop(0, '#a24ee8'); bgG.addColorStop(.5, '#7209b7'); bgG.addColorStop(1, '#3d0569');
      const laneG = ctx.createLinearGradient(0, 0, 0, H);
      laneG.addColorStop(0, 'rgba(29,2,55,0)'); laneG.addColorStop(.55, 'rgba(29,2,55,.5)'); laneG.addColorStop(1, 'rgba(29,2,55,.72)');
      const sepG = ctx.createLinearGradient(0, 0, 0, H);
      sepG.addColorStop(0, 'rgba(224,170,255,0)'); sepG.addColorStop(.8, 'rgba(224,170,255,.55)'); sepG.addColorStop(1, 'rgba(224,170,255,.3)');
      const glowG = ctx.createRadialGradient(W / 2, HIT, 0, W / 2, HIT, 380);
      glowG.addColorStop(0, 'rgba(255,112,166,.55)'); glowG.addColorStop(.5, 'rgba(162,78,232,.25)'); glowG.addColorStop(1, 'rgba(162,78,232,0)');
      const flashG = LC.map((c, l) => { const g = ctx.createLinearGradient(0, HIT, 0, HIT - 320); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); return g; });

      let st = 'menu', song = null, t0 = 0, pausedAt = 0, bi = 0, pb = 0, pulse = 0;
      let score = 0, combo = 0, maxCombo = 0, nP = 0, nG = 0, nM = 0;
      const held = [0, 0, 0, 0], flash = [0, 0, 0, 0], beam = [0, 0, 0, 0], kdown = [0, 0, 0, 0], holding = [null, null, null, null], ptr = new Map();
      let judge = null;

      let ac = null, master = null;
      function ensureAudio() {
        try {
          if (!ac) {
            ac = new (window.AudioContext || window.webkitAudioContext)();
            master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
          }
          if (ac.state === 'suspended') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
        } catch (e) { ac = null; }
      }
      const muted = () => { const b = document.querySelector('[data-sound]'); return !!b && b.getAttribute('aria-pressed') === 'false'; };
      function voice(type, f0, f1, dur, vol, at) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0, at);
        if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at + dur * 0.7);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g).connect(master);
        o.start(at); o.stop(at + dur + 0.02);
      }
      function schedule(s) {
        const live = !!ac && ac.state === 'running' && !muted();
        const lat = ac ? (ac.outputLatency || ac.baseLatency || 0) : 0;
        while (bi < song.beats.length && song.beats[bi].t < s + 0.12 + lat) {
          const b = song.beats[bi++];
          if (!live || b.t < s - 0.03) continue;
          const at = Math.max(ac.currentTime, ac.currentTime + (b.t - s) - lat);
          if (b.k < 4) { voice('sine', b.down ? 1760 : 1320, b.down ? 1760 : 1320, 0.06, b.down ? 0.16 : 0.1, at); continue; }
          voice('sine', b.down ? 150 : 128, 46, 0.2, b.down ? 0.7 : 0.5, at);
          voice('triangle', 1900, 1900, 0.025, b.down ? 0.05 : 0.03, at);
          if (b.hat) voice('triangle', 3200, 3200, 0.03, 0.022, at + b.half);
        }
      }

      const songTime = (t = performance.now()) => ((st === 'paused' ? pausedAt : t) - t0) / 1000;
      const mult = () => (combo >= 50 ? 4 : combo >= 25 ? 3 : combo >= 10 ? 2 : 1);
      function hud() {
        sEl.textContent = score.toLocaleString('en-US');
        const m = mult();
        mEl.textContent = m + 'x'; mEl.classList.toggle('hot', m > 1);
        const tot = nP + nG + nM;
        aEl.textContent = tot ? ((nP + nG * 0.5) / tot * 100).toFixed(1) + '%' : '—';
      }
      const lx = l => LX + l * LW + LW / 2;

      function startRun() {
        song = makeSong(cfg);
        t0 = performance.now() + 600; bi = 0; pb = 0;
        score = combo = maxCombo = nP = nG = nM = 0;
        holding.fill(null); fx.clear(); judge = null;
        st = 'play';
        ensureAudio(); hud(); api.score(0);
      }
      function good(l, perfect, pts) {
        if (perfect) nP++; else nG++;
        combo++; maxCombo = Math.max(maxCombo, combo);
        score += pts * mult();
        beam[l] = 1;
        fx.burst(lx(l), HIT, perfect ? 16 : 8, [LC[l], '#fff', LC[l]], perfect ? 300 : 200, .55, 7, 300);
        fx.ring(lx(l), HIT, 14, perfect ? 74 : 54, perfect ? '#fff' : LC[l], .4, 5);
        judge = { text: perfect ? 'Perfect' : 'Good', color: perfect ? '#fff' : LC[l], glow: LC[l], life: 1 };
        if (combo > 0 && combo % 25 === 0) fx.text(W / 2, 200, combo + ' combo!', '#ffd166', 30, 1);
        hud(); api.score(score);
      }
      function press(l, t) {
        if (st !== 'play') return;
        flash[l] = 1;
        const s = songTime(t);
        for (const n of song.notes) {
          const d = n.t - s;
          if (d > GOOD) break;
          if (n.st || n.lane !== l || d < -GOOD) continue;
          n.st = 1;
          if (n.end) { n.hs = 1; holding[l] = n; }
          good(l, Math.abs(d) <= PERF, Math.abs(d) <= PERF ? 300 : 100);
          return;
        }
      }
      function tail(n, ok) {
        if (ok) { n.hs = 2; good(n.lane, true, 200); return; }
        n.hs = 3; nM++; combo = 0;
        judge = { text: 'Miss', color: '#ffb3c7', glow: '#ff4d6d', life: 1 };
        hud();
      }
      function letGo(l, t) {
        const n = holding[l];
        if (!n || held[l]) return;
        holding[l] = null;
        tail(n, songTime(t) >= n.end - TAIL);
      }
      function finish() {
        st = 'done';
        const tot = nP + nG + nM, acc = tot ? (nP + nG * 0.5) / tot : 0;
        const isNew = api.submit(score);
        if (score > (sv.best[sv.song] || 0)) { sv.best[sv.song] = score; api.save(sv); }
        const fmt = v => Number(v).toLocaleString('en-US');
        api.overlay({
          kicker: isNew ? 'New best!' : cfg.title,
          title: acc >= 0.98 ? 'Immaculate' : acc >= 0.92 ? 'Superb' : acc >= 0.8 ? 'Great run' : acc >= 0.6 ? 'Good effort' : 'Keep at it',
          text: `${nP} perfect · ${nG} good · ${nM} miss`,
          stats: [['Score', fmt(score)], ['Accuracy', (acc * 100).toFixed(1) + '%'], ['Max combo', maxCombo], ['Best', sv.best[sv.song] ? fmt(sv.best[sv.song]) : '—']],
          button: 'Play again', onAction: startRun, secondary: 'Songs', onSecondary: menu
        });
      }
      const songDesc = c => `<b>${c.title}</b> · ${c.bpm0}–${c.bpm1} BPM${c.holds ? ' · hold notes' : ''} · best ${sv.best[SONGS.indexOf(c)] ? Number(sv.best[SONGS.indexOf(c)]).toLocaleString('en-US') : '—'}`;
      function menu() {
        st = 'menu'; song = null; holding.fill(null);
        bar.style.transform = 'scaleX(0)';
        api.overlay({
          kicker: 'Timing', title: 'Pulse',
          text: `Notes fall down four lanes. Hit <kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd> or tap a lane as each one crosses the line. Long combos multiply your score up to 4x.${chips('s', SONGS.map(s => s.name), sv.song)}<span data-desc style="${DESC}">${songDesc(cfg)}</span>`,
          button: 'Play', onAction: startRun
        });
      }
      function setSong(i) {
        if (st !== 'menu' || !SONGS[i]) return;
        sv.song = i; cfg = SONGS[i]; SPD = cfg.spd; api.save(sv);
        setDesc(root, songDesc(cfg));
      }
      const mark = bindOpts(root, api, (k, i) => { if (k === 's') setSong(i); });
      function pause() {
        st = 'paused'; pausedAt = performance.now();
        api.overlay({ kicker: 'Paused', title: 'Pulse', text: 'The song picks up one second before where you left it.', button: 'Resume', onAction: resume });
      }
      function resume() {
        if (st !== 'paused') return;
        t0 += performance.now() - pausedAt + 1000;
        st = 'play'; ensureAudio();
      }
      const release = (l, t) => { held[l] = Math.max(0, held[l] - 1); letGo(l, t); };

      function update(dt) {
        for (let l = 0; l < 4; l++) { flash[l] = Math.max(0, flash[l] - dt * 4); beam[l] = Math.max(0, beam[l] - dt * 3.5); }
        pulse = Math.max(0, pulse - dt * 3);
        fx.update(dt);
        if (judge && (judge.life -= dt / 0.7) <= 0) judge = null;
        if (st !== 'play') return;
        const s = songTime();
        for (const n of song.notes) {
          if (n.t - s > -GOOD) break;
          if (n.st) continue;
          n.st = 2; nM++; combo = 0;
          if (n.end) { n.hs = 3; nM++; }
          judge = { text: 'Miss', color: '#ffb3c7', glow: '#ff4d6d', life: 1 };
          hud();
        }
        for (let l = 0; l < 4; l++) {
          const n = holding[l];
          if (!n) continue;
          if (s >= n.end) { holding[l] = null; tail(n, true); } else if (!held[l]) letGo(l, performance.now());
        }
        while (pb < song.beats.length && song.beats[pb].t <= s) { const b = song.beats[pb++]; pulse = b.down ? 1 : .55; }
        schedule(s);
        bar.style.transform = `scaleX(${clamp(s / song.lastT, 0, 1).toFixed(4)})`;
        if (s > song.end && !holding.some(Boolean)) finish();
      }

      function pill(x, y, w, h) { ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); }
      function gem(l, y, a) {
        const x = LX + l * LW + 17, w = LW - 34;
        ctx.globalAlpha = a;
        ctx.fillStyle = LD[l]; pill(x, y - 9, w, 22); ctx.fill();
        ctx.fillStyle = LC[l]; pill(x, y - 13, w, 22); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; pill(x + 10, y - 10, w * .42, 6); ctx.fill();
        ctx.globalAlpha = 1;
      }
      function draw() {
        const s = song ? songTime() : 0;
        ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
        if (pulse > 0) { ctx.globalAlpha = pulse * .7; ctx.fillStyle = glowG; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
        ctx.strokeStyle = '#e0aaff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const r = 30 + i * 18 + pulse * 8;
          ctx.globalAlpha = (.5 - i * .14) * (.4 + pulse * .6);
          ctx.beginPath(); ctx.arc(LX - 46, 300, r, -.6, .6); ctx.stroke();
          ctx.beginPath(); ctx.arc(LX + LA + 46, 300, r, Math.PI - .6, Math.PI + .6); ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = laneG; ctx.fillRect(LX, 0, LA, H);
        for (let l = 0; l < 4; l++) {
          const a = Math.max(flash[l] * .35, held[l] ? .18 : 0, beam[l] * .55);
          if (a > .01) { ctx.globalAlpha = a; ctx.fillStyle = flashG[l]; ctx.fillRect(LX + l * LW + 2, HIT - 320, LW - 4, 320); }
        }
        ctx.globalAlpha = 1;
        if (song && st !== 'menu') {
          for (const b of song.beats) {
            const y = HIT - (b.t - s) * SPD;
            if (y < -2) break;
            if (y > HIT - 12) continue;
            ctx.fillStyle = b.down ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.07)';
            ctx.fillRect(LX, Math.round(y), LA, b.down ? 2 : 1);
          }
        }
        ctx.fillStyle = sepG;
        for (let i = 0; i <= 4; i++) ctx.fillRect(LX + i * LW - (i % 4 ? 1 : 2), 0, i % 4 ? 2 : 4, H);

        ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        if (song && (st === 'play' || st === 'paused')) {
          if (s < song.countEnd) {
            if (s >= 0) {
              const k = song.beats.findIndex(b => b.t > s) - 1, b = song.beats[Math.max(0, k)];
              const ph = clamp((s - b.t) / (b.half * 2), 0, 1);
              ctx.globalAlpha = 1 - ph * 0.6;
              ctx.fillStyle = '#fff'; ctx.font = F(Math.round(110 + 20 * (1 - easeOut(ph))));
              ctx.fillText(String(Math.max(0, k) + 1), W / 2, 280);
              ctx.globalAlpha = 1;
            } else {
              ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = F(16); ctx.letterSpacing = '4px';
              ctx.fillText('READY', W / 2, 250); ctx.letterSpacing = '0px';
            }
          } else if (combo >= 4) {
            ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.font = F(120);
            ctx.fillText(String(combo), W / 2, 280);
            ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.font = F(13); ctx.letterSpacing = '4px';
            ctx.fillText('COMBO', W / 2, 312); ctx.letterSpacing = '0px';
          }
        }

        ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(LX, HIT - 1.5, LA, 3);
        for (let l = 0; l < 4; l++) {
          const x = LX + l * LW + 15;
          if (held[l]) { ctx.fillStyle = LC[l]; ctx.globalAlpha = .45; pill(x - 4, HIT - 17, LW - 22, 34); ctx.fill(); ctx.globalAlpha = 1; }
          pill(x, HIT - 13, LW - 30, 26);
          ctx.fillStyle = held[l] ? LC[l] : 'rgba(29,2,55,.55)'; ctx.fill();
          ctx.lineWidth = 3.5; ctx.strokeStyle = LC[l]; ctx.stroke();
        }
        if (song && st !== 'menu') {
          for (const n of song.notes) {
            const y = HIT - (n.t - s) * SPD;
            if (y < -30) break;
            if (n.end) {
              if (n.hs === 2) continue;
              const yt = HIT - (n.end - s) * SPD, yh = n.hs === 1 ? HIT : y;
              if (yt > H + 30) continue;
              const x = LX + n.lane * LW + 34, w = LW - 68, live = n.hs !== 3 && n.st !== 2;
              ctx.globalAlpha = live ? (n.hs === 1 ? .85 : .55) : .12;
              ctx.fillStyle = live ? LC[n.lane] : '#fff';
              ctx.beginPath(); ctx.roundRect(x, yt - 8, w, Math.max(16, yh - yt + 8), 10); ctx.fill();
              ctx.globalAlpha = live ? .9 : .3; ctx.fillStyle = '#fff';
              ctx.fillRect(x + w / 2 - 3, yt, 6, Math.max(0, yh - yt));
              ctx.globalAlpha = 1;
              if (n.hs === 1) gem(n.lane, HIT, 1);
              else if (y < H + 30) gem(n.lane, y, live ? 1 : .3);
              continue;
            }
            if (n.st === 1 || y > H + 30) continue;
            if (n.st === 2) {
              const a = 1 - (s - n.t - GOOD) * 2.5;
              if (a > 0) gem(n.lane, y, a * .3);
            } else gem(n.lane, y, 1);
          }
        }
        for (let l = 0; l < 4; l++) {
          if (beam[l] <= 0) continue;
          ctx.globalAlpha = beam[l] * .8; ctx.fillStyle = '#fff';
          ctx.fillRect(lx(l) - 3 * beam[l], HIT - 260 * beam[l], 6 * beam[l], 260 * beam[l]);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'lighter';
        fx.draw(ctx);
        ctx.globalCompositeOperation = 'source-over';
        if (judge) {
          ctx.globalAlpha = Math.min(1, judge.life * 1.6);
          ctx.font = F(26); ctx.letterSpacing = '3px'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
          ctx.shadowColor = judge.glow; ctx.shadowBlur = 18;
          ctx.fillStyle = judge.color; ctx.fillText(judge.text.toUpperCase(), W / 2, HIT - 70 - (1 - judge.life) * 16);
          ctx.shadowBlur = 0; ctx.letterSpacing = '0px'; ctx.globalAlpha = 1;
        }
        ctx.font = F(17); ctx.textBaseline = 'middle';
        for (let l = 0; l < 4; l++) {
          const cx = lx(l), y = HIT + 58;
          ctx.beginPath(); ctx.roundRect(cx - 22, y - 18, 44, 40, 11);
          ctx.fillStyle = held[l] ? LD[l] : 'rgba(29,2,55,.7)'; ctx.fill();
          ctx.beginPath(); ctx.roundRect(cx - 22, y - 22 + (held[l] ? 3 : 0), 44, 38, 11);
          ctx.fillStyle = held[l] ? LC[l] : 'rgba(255,255,255,.12)'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = LC[l]; ctx.stroke();
          ctx.fillStyle = held[l] ? '#2a0a45' : '#fff'; ctx.fillText(LABELS[l], cx, y - 2 + (held[l] ? 3 : 0));
        }
        ctx.textBaseline = 'alphabetic';
      }

      let lastNow = 0;
      api.loop((dt, now) => {
        if (st === 'play' && lastNow && now - lastNow > 400) t0 += now - lastNow + 1000;
        lastNow = now;
        update(dt); draw();
      });
      api.on(window, 'keydown', e => {
        if (st === 'menu' && /^Digit[1-3]$/.test(e.code)) { const i = +e.code[5] - 1; setSong(i); mark('s', i); api.sfx('tap'); return; }
        const l = KEYS[e.code];
        if (l === undefined || e.ctrlKey || e.metaKey || e.altKey || onControl(e)) return;
        e.preventDefault();
        if (e.repeat) return;
        if (!kdown[l]) { kdown[l] = 1; held[l]++; }
        press(l, evT(e));
      });
      api.on(window, 'keyup', e => {
        const l = KEYS[e.code];
        if (l === undefined || !kdown[l]) return;
        kdown[l] = 0; release(l, evT(e));
      });
      api.on(canvas, 'pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        const l = clamp(Math.floor((toLocal(e).x - LX) / LW), 0, 3), t = evT(e);
        if (ptr.has(e.pointerId)) release(ptr.get(e.pointerId), t);
        ptr.set(e.pointerId, l); held[l]++;
        press(l, t);
      });
      const up = e => { if (!ptr.has(e.pointerId)) return; const l = ptr.get(e.pointerId); ptr.delete(e.pointerId); release(l, evT(e)); };
      api.on(window, 'pointerup', up);
      api.on(window, 'pointercancel', up);
      api.on(window, 'blur', () => { held.fill(0); kdown.fill(0); ptr.clear(); });
      api.on(document, 'visibilitychange', () => { if (document.hidden && st === 'play') pause(); });

      menu();
      return {
        destroy() {
          if (!ac) return;
          try { const p = ac.close(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
          ac = null;
        }
      };
    }
  });
})();

