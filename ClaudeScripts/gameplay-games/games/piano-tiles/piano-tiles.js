
(() => {
  'use strict';
  const C = Ameplay.colors;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rand = (a, b) => a + Math.random() * (b - a);
  const font = (w, s) => `${w} ${s}px Nunito, system-ui, sans-serif`;
  const isMuted = () => { const b = document.querySelector('[data-sound]'); return !!b && b.getAttribute('aria-pressed') === 'false'; };
  const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

  function makeAudio() {
    let ac = null;
    return {
      get() {
        if (isMuted()) return null;
        try {
          if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
          if (ac.state === 'suspended') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
          return ac;
        } catch (e) { return null; }
      },
      close() {
        if (!ac) return;
        try { const p = ac.close(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
        ac = null;
      }
    };
  }


  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const SONGS = [
    ['Ode to Joy', 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4 D4 D4_ E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 C4 C4_ D4 D4 E4 C4 D4 E4 F4 E4 C4 D4 E4 F4 E4 D4 C4 D4 G3_ E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 C4 C4_'],
    ['Twinkle Twinkle', 'C4 C4 G4 G4 A4 A4 G4_ F4 F4 E4 E4 D4 D4 C4_ G4 G4 F4 F4 E4 E4 D4_ G4 G4 F4 F4 E4 E4 D4_ C4 C4 G4 G4 A4 A4 G4_ F4 F4 E4 E4 D4 D4 C4_'],
    ['Für Elise', 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4_ C4 E4 A4 B4_ E4 G#4 B4 C5_ E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4_ C4 E4 A4 B4_ E4 C5 B4 A4__'],
    ['Minuet in G', 'D5 G4 A4 B4 C5 D5 G4 G4 E5 C5 D5 E5 F#5 G5 G4 G4 C5 D5 C5 B4 A4 B4 C5 B4 A4 G4 F#4 G4 A4 B4 G4 B4 A4__'],
    ['Jingle Bells', 'E4 E4 E4_ E4 E4 E4_ E4 G4 C4 D4 E4__ F4 F4 F4 F4 F4 E4 E4 E4 E4 D4 D4 E4 D4_ G4_ E4 E4 E4_ E4 E4 E4_ E4 G4 C4 D4 E4__ F4 F4 F4 F4 F4 E4 E4 E4 G4 G4 F4 D4 C4__']
  ].map(([name, s]) => ({
    name,
    notes: s.split(/\s+/).map(t => {
      const m = /^([A-G])([#b]?)(\d)(_*)$/.exec(t);
      return { m: 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0), l: 1 + m[4].length };
    })
  }));

  Ameplay.register({
    id: 'piano-tiles',
    title: 'Piano Tiles',
    category: 'Timing',
    blurb: 'Tap the black tiles in order and play the tune. Never hit white.',
    help: 'Tap or click the black tiles from the bottom up · or press <kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd> for the four columns · hold long tiles',
    better: 'high',
    format: v => v + (v === 1 ? ' tile' : ' tiles'),
    width: 560,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="8" width="44" height="48" rx="6"/><path d="M21 8v48M32 8v48M43 8v48"/><rect x="21" y="13" width="11" height="15" rx="2" fill="currentColor"/><rect x="43" y="34" width="11" height="15" rx="2" fill="currentColor"/><rect x="10" y="26" width="11" height="13" rx="2" fill="currentColor"/></svg>',
    css: `
.gm-piano-tiles{gap:12px}
.gm-piano-tiles .pt-hud{gap:6px 28px}
.gm-piano-tiles .pt-hud .g-stat:nth-child(3) .v{font-size:16px;line-height:28px;max-width:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gm-piano-tiles .g-canvas{background:#fff;box-shadow:0 0 0 1px var(--line),0 18px 40px -26px rgba(31,29,43,.6);cursor:pointer}
@media (max-width:520px){.gm-piano-tiles .pt-hud{gap:4px 14px}.gm-piano-tiles .g-stat{min-width:0}}`,
    mount(root, api) {
      const W = 400, H = 600, CW = W / 4, RH = H / 4, V0 = 2.6, VCAP = 9, KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
      root.innerHTML = `<div class="g-hud pt-hud">${['Tiles', 'Speed', 'Song', 'Best'].map(k => `<div class="g-stat"><span class="k">${k}</span><span class="v">—</span></div>`).join('')}</div>`;
      const hv = [...root.querySelectorAll('.pt-hud .v')];
      const { canvas: cv, ctx, toLocal } = api.canvas(W, H);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const au = makeAudio();
      let master = null, wave = null, ctxRef = null;
      const data = api.load() || {};
      let classicBest = +data.classic || 0;

      const sprite = (h, start) => {
        const c = document.createElement('canvas'), hh = h * RH;
        c.width = CW * dpr; c.height = hh * dpr;
        const g = c.getContext('2d');
        g.scale(dpr, dpr);
        rrect(g, 2, 2, CW - 4, hh - 4, 10);
        const gr = g.createLinearGradient(0, 0, 0, hh);
        if (start) { gr.addColorStop(0, '#9a88ff'); gr.addColorStop(1, '#5a49d6'); }
        else { gr.addColorStop(0, '#3a3852'); gr.addColorStop(1, '#13121b'); }
        g.fillStyle = gr; g.fill();
        g.save(); g.clip();
        const gl = g.createLinearGradient(0, 0, CW, 0);
        gl.addColorStop(0, 'rgba(255,255,255,.12)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)');
        g.fillStyle = gl; g.fillRect(0, 0, CW * 0.55, hh);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, 2, CW, 2);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, hh - 6, CW, 4);
        g.restore();
        if (h > 1) {
          g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(CW / 2, 34); g.lineTo(CW / 2, hh - 22); g.stroke();
          g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(CW / 2, 22, 7, 0, TAU); g.fill();
        }
        if (start) { g.fillStyle = '#fff'; g.font = font(900, 19); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('START', CW / 2, hh / 2); }
        return c;
      };
      const SPR = { 1: sprite(1), 2: sprite(2), 3: sprite(3), s: sprite(1, true) };
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#fbfbfe'); bg.addColorStop(1, '#f0f1f7');

      let mode = 'arcade', tiles = [], made = 0, next = 0, s = 0, sTarget = 0, v = 0, vMax = 0, score = 0, state = 'menu';
      let songN = Math.floor(Math.random() * SONGS.length), song = SONGS[songN], si = 0, t0 = 0, elapsed = 0, hold = null, fx = [], flash = null, shake = 0, pop = 0, lastCol = -1, why = '';

      function ensureAudio() {
        const ac = au.get();
        if (!ac) return null;
        if (ctxRef !== ac) {
          ctxRef = ac;
          master = ac.createGain(); master.gain.value = 0.55;
          const comp = ac.createDynamicsCompressor();
          master.connect(comp).connect(ac.destination);
          const amps = [0, 1, 0.62, 0.34, 0.22, 0.13, 0.08, 0.05, 0.03, 0.02], re = new Float32Array(amps.length), im = new Float32Array(amps);
          wave = ac.createPeriodicWave(re, im);
        }
        return ac;
      }
      function playNote(m, sustain) {
        const ac = ensureAudio();
        if (!ac) return null;
        try {
          const t = ac.currentTime, f = 440 * Math.pow(2, (m - 69) / 12), g = ac.createGain(), lp = ac.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(Math.min(14000, f * 9), t); lp.frequency.setTargetAtTime(f * 2.2, t, sustain ? 0.8 : 0.3);
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.005);
          g.gain.setTargetAtTime(sustain ? 0.16 : 0.09, t + 0.006, sustain ? 0.6 : 0.25);
          if (!sustain) g.gain.setTargetAtTime(0.0001, t + 0.6, 0.35);
          lp.connect(g); g.connect(master);
          const os = [0, 5].map(det => { const o = ac.createOscillator(); o.setPeriodicWave(wave); o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + (sustain ? 20 : 2.4)); return o; });
          return sustain ? {
            stop() {
              try {
                const n = ac.currentTime;
                g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n); g.gain.setTargetAtTime(0.0001, n, 0.12);
                os.forEach(o => o.stop(n + 0.8));
              } catch (e) {}
            }
          } : null;
        } catch (e) { return null; }
      }

      function hud() {
        const vals = [String(score), mode === 'arcade' ? (state === 'ready' ? V0 : v).toFixed(1) + '/s' : elapsed > 0 ? (score / (elapsed / 1000)).toFixed(1) + '/s' : '—', (tiles[Math.max(0, next - 1)] || tiles[0] || { sn: song.name }).sn, mode === 'arcade' ? (api.best == null ? '—' : String(api.best)) : classicBest ? (classicBest / 1000).toFixed(2) + ' s' : '—'];
        hv.forEach((el, i) => { if (el.textContent !== vals[i]) el.textContent = vals[i]; });
      }
      function addTile() {
        if (mode === 'classic' && made >= 50) return false;
        made++;
        const prev = tiles[tiles.length - 1], y = prev ? prev.y + prev.h : 1, nt = song.notes[si], sn = song.name;
        si++;
        if (si >= song.notes.length) { songN++; song = SONGS[songN % SONGS.length]; si = 0; }
        let col;
        do col = Math.floor(Math.random() * 4); while (col === lastCol);
        lastCol = col;
        tiles.push({ y, h: mode === 'arcade' && nt.l > 1 && tiles.length > 5 ? Math.min(3, nt.l) : 1, col, m: nt.m, sn, st: 0, p: 0, t: 0, hs: 0 });
        return true;
      }
      function setup(m) {
        mode = m; tiles = []; made = 0; next = 0; s = 0; sTarget = 0; score = 0; v = 0; vMax = 0; elapsed = 0; fx = []; flash = null; shake = 0; pop = 0; lastCol = -1;
        if (hold) { if (hold.voice) hold.voice.stop(); hold = null; }
        songN++; song = SONGS[songN % SONGS.length]; si = 0;
        while (tiles.length < 9 && addTile());
        state = 'ready';
        api.score(mode === 'arcade' ? 0 : '0.00 s');
        hud();
      }
      function burst(x, y, n, hue) {
        for (let i = 0; i < n; i++) { const a = rand(0, TAU), sp = rand(80, 320); fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: rand(0.35, 0.6), t: 0, r: rand(2, 4.5), c: hue || C.hues[i % 6] }); }
        fx.push({ ring: 1, x, y, t: 0, life: 0.4 });
      }
      function hit(tl, id, t, px, py) {
        if (state === 'ready') { state = 'play'; t0 = t; if (mode === 'arcade') v = V0; }
        next++;
        score++;
        pop = 1;
        const voice = playNote(tl.m, tl.h > 1);
        if (tl.h > 1) { tl.st = 1; tl.hs = s; hold = { tl, id, voice }; }
        else tl.st = 2;
        burst(px == null ? tl.col * CW + CW / 2 : px, py == null ? H - (tl.y - s) * RH - RH / 2 : py, 7);
        if (mode === 'arcade') { v = Math.min(VCAP, V0 + score * 0.045); vMax = v; }
        else {
          sTarget = tiles[next] ? tiles[next].y - 1 : tl.y;
          if (score >= 50) { elapsed = t - t0; return classicWin(); }
        }
        api.score(mode === 'arcade' ? score : (Math.max(0, t - t0) / 1000).toFixed(2) + ' s');
        hud();
      }
      function endHold(full) {
        const { tl, voice } = hold;
        hold = null;
        if (voice) voice.stop();
        const bonus = full ? tl.h : Math.floor(tl.p * tl.h);
        tl.st = 2; tl.t = 0;
        if (bonus) {
          score += bonus; pop = 1;
          const bot = H - (tl.y - s) * RH;
          fx.push({ txt: '+' + bonus, x: tl.col * CW + CW / 2, y: Math.max(40, bot - tl.h * RH * tl.p), t: 0, life: 0.8 });
          api.score(score); hud();
        }
      }
      function press(col, y, id, t, px) {
        if (state !== 'ready' && state !== 'play') return;
        ensureAudio();
        const tl = tiles[next];
        if (!tl) return;
        const bot = H - (tl.y - s) * RH, top = bot - tl.h * RH;
        if (col === tl.col && (y == null || (y >= top - RH * 0.5 && y <= bot + RH * 0.5))) return hit(tl, id, t, px, y);
        if (state === 'ready') return;
        if (y != null) for (const o of tiles) {
          if (o.col !== col) continue;
          const b = H - (o.y - s) * RH;
          if (y <= b && y >= b - o.h * RH) return;
        }
        fail(col, y == null ? tl.y : Math.floor(s + (H - y) / RH), 1, 'You tapped a white key.');
      }
      function release(id) { if (hold && hold.id === id) endHold(false); }
      function fail(col, row, h, msg, miss) {
        state = 'fail'; why = msg;
        if (hold) { if (hold.voice) hold.voice.stop(); hold = null; }
        flash = { col, row, h, t: 0, miss, sBack: row - 0.6 };
        shake = 1;
        const ac = ensureAudio();
        if (ac) [45, 46, 52].forEach(m => playNote(m, false));
        api.sfx('bad');
        api.timeout(gameOver, 1100);
      }
      function gameOver() {
        state = 'over';
        if (mode === 'arcade') {
          const nb = api.submit(score);
          hud();
          api.overlay({
            kicker: nb ? 'New best!' : 'Game over', title: score + (score === 1 ? ' tile' : ' tiles'), text: why,
            stats: [['Tiles', score], ['Top speed', (vMax || V0).toFixed(1) + '/s'], ['Best', api.best ?? '—']],
            button: 'Play again', onAction: () => setup('arcade'), secondary: 'Classic 50', onSecondary: () => setup('classic')
          });
        } else {
          api.overlay({
            kicker: 'Classic', title: 'Missed', text: why + ' Classic runs only count when all 50 tiles are tapped.',
            stats: [['Tiles', score + '/50'], ['Time', (elapsed / 1000).toFixed(2) + ' s'], ['Best', classicBest ? (classicBest / 1000).toFixed(2) + ' s' : '—']],
            button: 'Play again', onAction: () => setup('classic'), secondary: 'Arcade', onSecondary: () => setup('arcade')
          });
        }
      }
      function classicWin() {
        state = 'done';
        const nb = !classicBest || elapsed < classicBest;
        if (nb) { classicBest = Math.round(elapsed); data.classic = classicBest; api.save(data); }
        api.score((elapsed / 1000).toFixed(2) + ' s');
        hud();
        api.sfx('win');
        burst(W / 2, H / 2, 24);
        api.timeout(() => {
          state = 'over';
          api.overlay({
            kicker: nb ? 'New best!' : 'Classic', title: (elapsed / 1000).toFixed(2) + ' s', text: 'All 50 tiles, cleanly played. Shave off a little more time?',
            stats: [['Time', (elapsed / 1000).toFixed(2) + ' s'], ['Tiles/s', (50 / (elapsed / 1000)).toFixed(1)], ['Best', (classicBest / 1000).toFixed(2) + ' s']],
            button: 'Play again', onAction: () => setup('classic'), secondary: 'Arcade', onSecondary: () => setup('arcade')
          });
        }, 900);
      }

      cv.addEventListener('pointerdown', e => {
        e.preventDefault();
        const p = toLocal(e);
        press(clamp(Math.floor(p.x / CW), 0, 3), p.y, 'p' + e.pointerId, e.timeStamp || performance.now(), p.x);
      });
      cv.addEventListener('contextmenu', e => e.preventDefault());
      api.on(window, 'pointerup', e => release('p' + e.pointerId));
      api.on(window, 'pointercancel', e => release('p' + e.pointerId));
      api.on(window, 'keydown', e => {
        const col = KEYS.indexOf(e.code);
        if (col < 0 || e.repeat) return;
        e.preventDefault();
        press(col, null, e.code, e.timeStamp || performance.now());
      });
      api.on(window, 'keyup', e => release(e.code));

      api.loop((dt, now) => {
        if (state === 'play') {
          if (mode === 'arcade') {
            s += v * dt;
            if (hold) {
              const tl = hold.tl;
              tl.p = clamp((s - tl.hs) / Math.max(0.2, tl.y + tl.h - 1 - tl.hs), 0, 1);
              if (tl.p >= 1) endHold(true);
            }
            const tl = tiles[next];
            if (tl && s > tl.y + 0.35) fail(tl.col, tl.y, tl.h, 'A tile slipped past.', true);
          } else {
            s += (sTarget - s) * Math.min(1, dt * 24);
            elapsed = now - t0;
          }
          while (tiles[tiles.length - 1].y < s + 6 && addTile());
          while (tiles.length > 12 && next > 2 && tiles[0].y + tiles[0].h < s - 1) { tiles.shift(); next--; }
        } else if (state === 'fail' && flash) {
          flash.t += dt;
          if (flash.miss) s += (flash.sBack - s) * Math.min(1, dt * 9);
        } else if (state === 'done') s += (sTarget - s) * Math.min(1, dt * 24);
        for (const tl of tiles) if (tl.st === 2) tl.t += dt;
        pop = Math.max(0, pop - dt * 5);
        shake = Math.max(0, shake - dt * 3);
        draw(dt);
      });

      function draw(dt) {
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        ctx.save();
        if (shake) ctx.translate((Math.random() - 0.5) * 10 * shake, 0);
        const r0 = Math.floor(s) - 1;
        ctx.fillStyle = 'rgba(31,29,43,.045)';
        for (let r = r0; r < r0 + 7; r++) { const y = H - (r - s) * RH; ctx.fillRect(0, y - 0.5, W, 1); }
        ctx.fillStyle = '#e4e6ee';
        for (let c = 1; c < 4; c++) ctx.fillRect(c * CW - 0.5, 0, 1, H);
        if (s < 1.2) {
          const bot = H + s * RH, top = bot - RH, gr = ctx.createLinearGradient(0, top, 0, bot);
          gr.addColorStop(0, 'rgba(108,92,231,.06)'); gr.addColorStop(1, 'rgba(108,92,231,.2)');
          ctx.fillStyle = gr; ctx.fillRect(0, top, W, RH);
          ctx.fillStyle = 'rgba(108,92,231,.75)'; ctx.font = font(900, 15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(state === 'ready' ? 'Tap START to begin' : '', W / 2, top + RH / 2);
        }
        if (mode === 'classic') {
          const bot = H - (51 - s) * RH;
          if (bot > -40 && bot < H + 40) {
            for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#1f1d2b' : '#fff'; ctx.fillRect(i * 20, bot - 20 - j * 10, 20, 10); }
            ctx.fillStyle = C.good; ctx.font = font(900, 26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FINISH', W / 2, bot - 60);
          }
        }
        for (let i = 0; i < tiles.length; i++) {
          const tl = tiles[i], bot = H - (tl.y - s) * RH, hh = tl.h * RH, top = bot - hh;
          if (top > H || bot < 0) continue;
          const x = tl.col * CW;
          if (tl.st === 2) {
            rrect(ctx, x + 2, top + 2, CW - 4, hh - 4, 10); ctx.fillStyle = 'rgba(31,29,43,.08)'; ctx.fill();
            const k = Math.min(1, tl.t / 0.16);
            if (k < 1) { ctx.globalAlpha = 1 - k; ctx.drawImage(SPR[tl.h], x, top, CW, hh); ctx.globalAlpha = 1; }
          } else {
            ctx.drawImage(i === next && state === 'ready' ? SPR.s : SPR[tl.h], x, top, CW, hh);
            if (tl.st === 1) {
              const fh = (hh - 4) * tl.p, gr = ctx.createLinearGradient(0, bot, 0, bot - fh);
              gr.addColorStop(0, '#6c5ce7'); gr.addColorStop(1, '#c084fc');
              ctx.save(); ctx.shadowColor = 'rgba(168,85,247,.8)'; ctx.shadowBlur = 16;
              rrect(ctx, x + 6, bot - 2 - fh, CW - 12, Math.max(10, fh), 8); ctx.fillStyle = gr; ctx.fill(); ctx.restore();
            }
          }
        }
        if (flash && Math.floor(flash.t * 8) % 2 === 0) {
          const bot = H - (flash.row - s) * RH;
          ctx.save(); ctx.shadowColor = 'rgba(239,79,79,.7)'; ctx.shadowBlur = 20;
          rrect(ctx, flash.col * CW + 2, bot - flash.h * RH + 2, CW - 4, flash.h * RH - 4, 10); ctx.fillStyle = '#ef4f4f'; ctx.fill(); ctx.restore();
        }
        for (let i = fx.length - 1; i >= 0; i--) {
          const f = fx[i];
          f.t += dt;
          if (f.t >= f.life) { fx.splice(i, 1); continue; }
          const k = f.t / f.life;
          if (f.ring) { ctx.strokeStyle = `rgba(108,92,231,${(1 - k) * 0.7})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, 10 + k * 60, 0, TAU); ctx.stroke(); }
          else if (f.txt) { ctx.globalAlpha = 1 - k; ctx.fillStyle = '#a855f7'; ctx.font = font(900, 26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.txt, f.x, f.y - k * 40); ctx.globalAlpha = 1; }
          else {
            f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 700 * dt;
            ctx.globalAlpha = 1 - k; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1 - k * 0.5), 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
          }
        }
        ctx.font = font(900, 15); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(31,29,43,.2)';
        for (let c = 0; c < 4; c++) ctx.fillText('DFJK'[c], c * CW + CW / 2, H - 16);
        ctx.restore();
        const txt = mode === 'classic' ? (state === 'ready' ? '0.00' : (elapsed / 1000).toFixed(2)) : String(score);
        ctx.save();
        ctx.translate(W / 2, 54); ctx.scale(1 + pop * 0.18, 1 + pop * 0.18);
        ctx.font = font(900, 52); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
        ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.strokeText(txt, 0, 0);
        ctx.fillStyle = '#ef4f4f'; ctx.fillText(txt, 0, 0);
        if (mode === 'classic') { ctx.font = font(900, 14); ctx.lineWidth = 5; ctx.strokeText(`${score} / 50`, 0, 36); ctx.fillStyle = C.ink2; ctx.fillText(`${score} / 50`, 0, 36); }
        ctx.restore();
      }

      setup('arcade');
      state = 'menu';
      api.overlay({
        kicker: 'Timing', title: 'Piano Tiles',
        text: 'Tap only the black tiles, bottom to top. Each tile plays the next note of the song; hold the long ones. Touch white or let a tile slip by and it is over. <b>Play</b> is endless Arcade; <b>Classic</b> is 50 tiles against the clock.',
        button: 'Play', onAction: () => setup('arcade'), secondary: 'Classic 50', onSecondary: () => setup('classic')
      });
      return { destroy() { if (hold && hold.voice) hold.voice.stop(); au.close(); } };
    }
  });
})();

