
(() => {
  'use strict';
  const C = Ameplay.colors;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const font = (w, s) => `${w} ${s}px Nunito, system-ui, sans-serif`;
  const rrect = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };


  const RANKS = [[0, 'Turtle', 'Slow and steady. Loosen up and try again.'], [4, 'Rabbit', 'Quick hands. Keep the rhythm going.'], [6, 'Fox', 'Faster than most people who try this.'], [8, 'Horse', 'Seriously fast clicking.'], [10, 'Cheetah', 'Elite speed. Top of the food chain.']];
  const rankOf = v => RANKS.reduce((r, x) => (v >= x[0] ? x : r), RANKS[0]);

  Ameplay.register({
    id: 'cps-test',
    title: 'CPS Test',
    category: 'Reflex',
    blurb: 'How many clicks per second can you manage? Pick a timer and go.',
    help: 'Click or tap the pad as fast as you can · or mash <kbd>Space</kbd>, <kbd>Z</kbd>, <kbd>X</kbd> · <kbd>1</kbd>–<kbd>4</kbd> pick the timer',
    better: 'high',
    format: v => v.toFixed(1) + ' CPS',
    width: 760,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M27 25l25 10-10 4-4 10z" fill="currentColor" fill-opacity=".25"/><path d="M27 25l25 10-10 4-4 10z"/><path d="M42 39l10 10"/><path d="M22 8v8M8 22h8M12 12l5.5 5.5M32 12l-5.5 5.5M12 32l5.5-5.5"/></svg>',
    css: `
.gm-cps-test{gap:14px}
.gm-cps-test .cp-modes{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.gm-cps-test .cp-mode{display:flex;flex-direction:column;align-items:center;gap:1px;min-width:80px;padding:8px 14px;border-radius:14px;border:2px solid var(--line-2);background:#fff;font:inherit;color:var(--ink);cursor:pointer;transition:border-color .2s,background .2s,transform .3s var(--spring)}
.gm-cps-test .cp-mode:hover{transform:translateY(-2px)}
.gm-cps-test .cp-mode b{font-size:16px;font-weight:900}
.gm-cps-test .cp-mode span{font-size:11px;font-weight:800;color:var(--muted)}
.gm-cps-test .cp-mode.on{border-color:var(--accent);background:var(--accent);color:#fff}
.gm-cps-test .cp-mode.on span{color:rgba(255,255,255,.82)}
.gm-cps-test .cp-mode:disabled{opacity:.45;cursor:default;transform:none}
.gm-cps-test .cp-hud{gap:6px 30px}
.gm-cps-test .cp-pad{position:relative;width:100%;height:clamp(220px,40vh,320px);display:grid;place-items:center;overflow:hidden;border-radius:26px;color:#fff;text-align:center;cursor:pointer;touch-action:none;background:radial-gradient(120% 130% at 18% 0%,#ff9a62 0%,#ff595e 46%,#c9184a 100%);box-shadow:0 22px 44px -26px rgba(201,24,74,.95),inset 0 -7px 0 rgba(0,0,0,.12),inset 0 2px 0 rgba(255,255,255,.25)}
.gm-cps-test .cp-pad.run{background:radial-gradient(120% 130% at 18% 0%,#ffc15e 0%,#ff6a3d 46%,#e01e5a 100%)}
.gm-cps-test .cp-pad.done{background:radial-gradient(120% 130% at 18% 0%,#a594ff 0%,#6c5ce7 50%,#4433b8 100%);box-shadow:0 22px 44px -26px rgba(76,59,196,.95),inset 0 -7px 0 rgba(0,0,0,.12),inset 0 2px 0 rgba(255,255,255,.25)}
.gm-cps-test .cp-pad::before{content:"";position:absolute;inset:0;background:repeating-radial-gradient(circle at 50% 50%,rgba(255,255,255,.06) 0 2px,transparent 2px 26px);pointer-events:none}
.gm-cps-test .cp-in{position:relative;z-index:1;pointer-events:none}
.gm-cps-test .cp-big{font-size:clamp(46px,9vw,88px);font-weight:900;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums;text-shadow:0 4px 0 rgba(0,0,0,.14)}
.gm-cps-test .cp-sub{margin-top:12px;font-size:15px;font-weight:800;opacity:.9}
.gm-cps-test .cp-rip{position:absolute;width:190px;height:190px;margin:-95px 0 0 -95px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.6) 0,rgba(255,255,255,.18) 45%,rgba(255,255,255,0) 70%);pointer-events:none}
.gm-cps-test .cp-bar{position:absolute;left:0;bottom:0;width:100%;height:7px;background:rgba(255,255,255,.85);transform-origin:left center;transform:scaleX(var(--k,0))}
.gm-cps-test .g-canvas.cp-graph{background:transparent}
.gm-cps-test .cp-n{font-size:clamp(46px,10vw,92px);font-weight:900;line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums;text-shadow:0 4px 0 rgba(0,0,0,.14);transform-origin:50% 60%}
.gm-cps-test .cp-keys{font-size:13px;font-weight:800;opacity:.88}
@media (max-width:520px){.gm-cps-test .cp-mode{min-width:66px;padding:7px 10px}.gm-cps-test .cp-keys{font-size:11.5px}.gm-cps-test .cp-hud{gap:4px 14px}.gm-cps-test .g-stat{min-width:0}}`,
    mount(root, api) {
      const MODES = [1, 5, 10, 30];
      const data = api.load() || {};
      const bests = data.bests && typeof data.bests === 'object' ? data.bests : {};
      let mode = MODES.includes(data.mode) ? data.mode : 5;
      root.innerHTML = `<div class="cp-modes">${MODES.map(m => `<button type="button" class="cp-mode" data-m="${m}"><b>${m} s</b><span></span></button>`).join('')}</div>
<div class="g-hud cp-hud">${['Clicks', 'Time', 'CPS', 'Rank'].map(k => `<div class="g-stat"><span class="k">${k}</span><span class="v">—</span></div>`).join('')}</div>
<div class="cp-pad"><div class="cp-in"><div class="cp-big">Click!</div><div class="cp-sub"></div></div><i class="cp-bar"></i></div>`;
      const modeEls = [...root.querySelectorAll('.cp-mode')], hv = [...root.querySelectorAll('.cp-hud .v')];
      const pad = root.querySelector('.cp-pad'), inner = root.querySelector('.cp-in'), big = root.querySelector('.cp-big'), sub = root.querySelector('.cp-sub'), bar = root.querySelector('.cp-bar');
      const gr = api.canvas(720, 130);
      gr.canvas.classList.add('cp-graph');
      const g = gr.ctx, GW = gr.w, GH = gr.h;
      let state = 'idle', t0 = 0, clicks = 0, times = [], samples = [], lastSample = -1, lastSub = '', final = 0, peak = 0, lastLoop = performance.now();

      const save = () => api.save({ mode, bests });
      const setHud = (vals) => vals.forEach((v, i) => { if (hv[i].textContent !== v) hv[i].textContent = v; });
      const paintModes = () => modeEls.forEach(el => {
        const m = +el.dataset.m;
        el.classList.toggle('on', m === mode);
        el.disabled = state === 'run' || state === 'done';
        el.lastChild.textContent = bests[m] ? 'best ' + bests[m].toFixed(1) : 'no best';
      });
      const padCls = extra => 'cp-pad' + (extra ? ' ' + extra : '');
      const winCps = el => {
        const w = Math.min(1000, Math.max(el, 250));
        let n = 0;
        for (let i = times.length - 1; i >= 0 && times[i] > el - w; i--) if (times[i] <= el) n++;
        return n / (w / 1000);
      };
      function drawGraph() {
        g.clearRect(0, 0, GW, GH);
        rrect(g, 0.5, 0.5, GW - 1, GH - 1, 16); g.fillStyle = '#f7f7fb'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke();
        const x0 = 40, x1 = GW - 16, y0 = 14, y1 = GH - 26, top = Math.max(10, Math.ceil(Math.max(peak, final) / 5) * 5);
        g.font = font(800, 11); g.fillStyle = C.soft; g.textAlign = 'right'; g.textBaseline = 'middle';
        for (const v of [0, top / 2, top]) {
          const y = y1 - (v / top) * (y1 - y0);
          g.fillRect(x0, Math.round(y) - 0.5, x1 - x0, 1);
          g.fillStyle = C.muted; g.fillText(String(v), x0 - 8, y); g.fillStyle = 'rgba(163,161,179,.35)';
        }
        g.textAlign = 'left'; g.fillStyle = C.muted; g.fillText('0 s', x0, GH - 12);
        g.textAlign = 'right'; g.fillText(mode + ' s', x1, GH - 12);
        g.textAlign = 'center'; g.fillText('clicks per second', (x0 + x1) / 2, GH - 12);
        if (samples.length < 2) return;
        const X = t => x0 + (t / (mode * 1000)) * (x1 - x0), Y = v => y1 - Math.min(1, v / top) * (y1 - y0);
        g.beginPath(); g.moveTo(X(samples[0][0]), y1);
        for (const [t, v] of samples) g.lineTo(X(t), Y(v));
        g.lineTo(X(samples[samples.length - 1][0]), y1); g.closePath();
        const fill = g.createLinearGradient(0, y0, 0, y1);
        fill.addColorStop(0, 'rgba(255,89,94,.35)'); fill.addColorStop(1, 'rgba(255,89,94,0)');
        g.fillStyle = fill; g.fill();
        g.beginPath();
        samples.forEach(([t, v], i) => (i ? g.lineTo(X(t), Y(v)) : g.moveTo(X(t), Y(v))));
        g.strokeStyle = '#ff595e'; g.lineWidth = 2.5; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
        const [lt, lv] = samples[samples.length - 1];
        g.beginPath(); g.arc(X(lt), Y(lv), 4.5, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#ff595e'; g.lineWidth = 2.5; g.stroke();
        if (state === 'done') {
          const y = Y(final);
          g.setLineDash([5, 5]); g.strokeStyle = C.accent; g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]);
          g.font = font(900, 11); g.fillStyle = C.accent; g.textAlign = 'left'; g.textBaseline = 'bottom';
          g.fillText('avg ' + final.toFixed(1), x0 + 6, y - 3);
        }
      }
      function arm() {
        state = 'ready'; clicks = 0; times = []; samples = []; lastSample = -1; final = 0; peak = 0;
        pad.className = padCls();
        big.textContent = 'Click to start';
        sub.textContent = `${mode}-second test · the clock starts on your first click`;
        bar.style.setProperty('--k', '0');
        setHud(['0', mode.toFixed(1) + ' s', '—', '—']);
        paintModes(); api.score('—'); drawGraph();
      }
      function ripple(x, y) {
        const el = document.createElement('span');
        el.className = 'cp-rip'; el.style.left = x + 'px'; el.style.top = y + 'px';
        pad.append(el);
        if (pad.children.length > 27) pad.querySelector('.cp-rip').remove();
        if (el.animate) {
          const a = el.animate([{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)' });
          a.onfinish = () => el.remove();
        } else api.timeout(() => el.remove(), 520);
        if (inner.animate) inner.animate([{ transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 140, easing: 'ease-out' });
      }
      function tap(t, x, y) {
        if (state === 'ready') {
          state = 'run'; t0 = t;
          pad.classList.add('run'); paintModes();
        } else if (state !== 'run') return;
        if (t - t0 > mode * 1000) return;
        clicks++; times.push(t - t0);
        big.textContent = clicks;
        hv[0].textContent = clicks;
        ripple(x, y);
        api.sfx('tick');
      }
      function finish() {
        if (state !== 'run') return;
        state = 'done';
        final = clicks / mode;
        peak = final;
        for (let el = 1000; el <= mode * 1000; el += 25) peak = Math.max(peak, winCps(el));
        samples.push([mode * 1000, winCps(mode * 1000)]);
        const prev = bests[mode] || 0, rk = rankOf(final);
        if (final > prev) bests[mode] = final;
        save();
        const nb = api.submit(Math.round(final * 10) / 10);
        api.score(final);
        api.sfx(nb ? 'win' : 'good');
        pad.className = padCls('done');
        big.textContent = final.toFixed(1);
        sub.textContent = 'CPS · ' + rk[1];
        bar.style.setProperty('--k', '1');
        setHud([String(clicks), mode.toFixed(1) + ' s', final.toFixed(1), rk[1]]);
        paintModes(); drawGraph();
        const m = mode, mb = bests[m], n = clicks;
        api.timeout(() => api.overlay({
          kicker: nb ? 'New best!' : final > prev ? 'New ' + m + ' s best' : 'Result',
          title: final.toFixed(1) + ' CPS',
          text: `${n} clicks in ${m} second${m === 1 ? '' : 's'}. Rank: <b>${rk[1]}</b>. ${rk[2]}`,
          stats: [['Clicks', n], ['Peak', peak.toFixed(1)], [m + ' s best', mb.toFixed(1)]],
          button: 'Try again', onAction: arm,
          secondary: 'Next timer', onSecondary: () => { mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length]; save(); arm(); }
        }), 750);
      }

      pad.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        const r = pad.getBoundingClientRect();
        tap(e.timeStamp || performance.now(), e.clientX - r.left, e.clientY - r.top);
      });
      pad.addEventListener('contextmenu', e => e.preventDefault());
      api.on(window, 'keydown', e => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        const d = /^Digit([1-4])$/.exec(e.code);
        if (d && (state === 'ready' || state === 'idle')) { mode = MODES[+d[1] - 1]; save(); arm(); return; }
        if (e.code !== 'Space' && !/^Key[A-Z]$/.test(e.code)) return;
        if (state !== 'ready' && state !== 'run') return;
        e.preventDefault();
        const r = pad.getBoundingClientRect();
        tap(e.timeStamp || performance.now(), r.width / 2 + rand(-r.width * 0.3, r.width * 0.3), r.height / 2 + rand(-r.height * 0.25, r.height * 0.25));
      });
      modeEls.forEach(el => el.addEventListener('click', () => { if (state === 'run' || state === 'done') return; mode = +el.dataset.m; save(); arm(); }));

      api.loop(() => {
        const now = performance.now(), gap = now - lastLoop;
        lastLoop = now;
        if (state !== 'run') return;
        if (gap > 250) t0 += gap;
        if (now - t0 >= mode * 1000) { finish(); return; }
        const el = Math.min(mode * 1000, now - t0);
        if (el - lastSample >= 50) {
          lastSample = el;
          const c = winCps(el);
          samples.push([el, c]);
          peak = Math.max(peak, c);
          const txt = `${c.toFixed(1)} CPS · ${((mode * 1000 - el) / 1000).toFixed(1)} s left`;
          if (txt !== lastSub) { lastSub = txt; sub.textContent = txt; }
          setHud([String(clicks), ((mode * 1000 - el) / 1000).toFixed(1) + ' s', (clicks / Math.max(el, 250) * 1000).toFixed(1), rankOf(c)[1]]);
          drawGraph();
        }
        bar.style.setProperty('--k', (el / (mode * 1000)).toFixed(4));
      });

      arm();
      state = 'idle';
      paintModes();
      api.overlay({
        kicker: 'Reflex', title: 'CPS Test',
        text: 'Click the pad as fast as you can until the timer runs out. Pick 1, 5, 10 or 30 seconds; the clock starts on your first click. Ranks run from Turtle to Cheetah.',
        button: 'Play', onAction: arm
      });
    }
  });
})();

