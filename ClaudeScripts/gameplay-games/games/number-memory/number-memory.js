
(() => {
  'use strict';
  const ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">';
  const timers = api => {
    let ids = [];
    return { later: (fn, ms) => { ids.push(api.timeout(fn, ms)); }, clear: () => { ids.forEach(clearTimeout); ids = []; } };
  };

  const tap = (el, fn) => {
    el.addEventListener('pointerdown', e => { if (e.button) return; el._pd = true; fn(e); });
    el.addEventListener('click', e => { if (el._pd) { el._pd = false; return; } fn(e); });
  };

  const pick = (id, groups, cfg) => `<span class="gm-${id}-o">${groups.map(([k, label, opts]) => `<span class="gm-${id}-r"><span class="gm-${id}-l">${label}</span><span class="gm-${id}-s" data-k="${k}">${opts.map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${String(cfg[k]) === String(v)}">${t}</button>`).join('')}</span></span>`).join('')}</span>`;
  const pickCss = id => `
.gm-${id}-o{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:16px}
.gm-${id}-r{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center}
.gm-${id}-l{font-size:10.5px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);min-width:44px;text-align:right}
.gm-${id}-s{display:inline-flex;padding:4px;gap:2px;border-radius:999px;background:var(--sunk);box-shadow:inset 0 1px 2px rgba(31,29,43,.08)}
.gm-${id}-s button{border:0;background:none;padding:8px 13px;border-radius:999px;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,box-shadow .2s}
.gm-${id}-s button:hover{color:var(--ink)}
.gm-${id}-s button[aria-pressed="true"]{background:#fff;color:var(--accent);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 10px -4px rgba(31,29,43,.3)}
@media (pointer:coarse){.gm-${id}-s button{min-height:40px}}
.gm-${id} .chip{padding:5px 12px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font:900 11.5px/1.2 var(--sans);letter-spacing:.06em;text-transform:uppercase}`;
  const bindPick = (api, root, id, cfg, onChange) => {
    const frame = root.parentElement || root;
    api.on(frame, 'mousedown', e => { if (e.target.closest(`.gm-${id}-s button`)) e.preventDefault(); });
    api.on(frame, 'click', e => {
      const b = e.target.closest(`.gm-${id}-s button`);
      if (!b) return;
      const k = b.parentNode.dataset.k;
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      if (String(cfg[k]) === b.dataset.v) return;
      cfg[k] = b.dataset.v; api.save(cfg); api.sfx('tick');
      if (onChange) onChange(k);
    });
  };
  const onPause = (api, pause, resume) => {
    let was = false;
    api.interval(() => { if (api.paused === was) return; was = api.paused; (was ? pause : resume)(); }, 80);
  };

  const SVG24 = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const CHECK = SVG24 + '<path d="m5 12.5 4.5 4.5L19 7.5"/></svg>', CROSS = SVG24 + '<path d="m7 7 10 10M17 7 7 17"/></svg>';
  const DEL = `${SVG24}<path d="M9 5h11v14H9l-6-7z"/><path d="m12.5 9.5 5 5m0-5-5 5"/></svg>`;
  const NCOL = ['#ff4d6d', '#ff9f1c', '#f4c20d', '#2bc48a', '#1fb5c9', '#3d8bfd', '#7c5cff', '#d45cf0'];
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

  Ameplay.register({
    id: 'number-memory',
    title: 'Number Memory',
    category: 'Memory',
    blurb: 'Memorise a number, then type it back. One more digit each time.',
    help: 'Type with the keyboard or the on-screen pad · <kbd>Enter</kbd> to submit · <kbd>Backspace</kbd> to delete · Letters mode on the start screen',
    better: 'high',
    format: v => v + ' digits',
    width: 640,
    icon: ICON + '<rect x="7" y="13" width="50" height="28" rx="7"/><circle cx="21" cy="27" r="2.6" fill="currentColor"/><circle cx="32" cy="27" r="2.6" fill="currentColor"/><circle cx="43" cy="27" r="2.6" fill="currentColor"/><path d="M7 51h50" opacity=".3"/><path d="M7 51h30"/></svg>',
    css: pickCss('number-memory') + `
.am-gamebox.fs .gm-number-memory.g-root{background:var(--sunk)}
.gm-number-memory{gap:14px}
.gm-number-memory .stage{display:grid;width:100%;container-type:inline-size}
.gm-number-memory .view{grid-area:1/1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;min-width:0;opacity:0;visibility:hidden;transform:translateY(10px);transition:opacity .25s var(--ease),transform .4s var(--ease),visibility 0s linear .4s}
.gm-number-memory .view.on{opacity:1;visibility:visible;transform:none;transition:opacity .3s var(--ease) .08s,transform .45s var(--spring) .08s,visibility 0s}
.gm-number-memory .num{max-width:100%;text-align:center;overflow-wrap:anywhere;letter-spacing:.02em;font-weight:900}
.gm-number-memory .num span{display:inline-block;text-shadow:0 .06em 0 rgba(31,29,43,.13);animation:gm-number-memory-pop .4s var(--spring) both}
.gm-number-memory .bar{width:min(300px,72%);height:10px;border-radius:9px;background:var(--sunk-2);overflow:hidden;box-shadow:inset 0 1px 2px rgba(31,29,43,.12)}
.gm-number-memory .bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#ff4d6d,#ff9f1c,#7c5cff);transform-origin:left center}
.gm-number-memory .q{margin:0;font:900 clamp(24px,4vw,30px)/1.1 var(--sans);letter-spacing:-.02em;text-align:center}
.gm-number-memory .g-input{width:min(320px,100%);height:56px;text-align:center;font-size:26px;font-weight:900;letter-spacing:.1em;font-variant-numeric:tabular-nums;color:var(--accent)}
.gm-number-memory .g-input.nudge{animation:gm-number-memory-nudge .4s var(--ease)}
.gm-number-memory .pad{touch-action:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;width:min(320px,100%)}
.gm-number-memory .pad.abc{grid-template-columns:repeat(20,minmax(0,1fr));gap:6px;width:min(520px,100%)}
.gm-number-memory .pad.abc button{grid-column:span 2;height:46px;font-size:17px}
.gm-number-memory .pad.abc .sp{grid-column:span 1;visibility:hidden}
.gm-number-memory .pad.abc .del,.gm-number-memory .pad.abc .ok{grid-column:span 3}
@media (pointer:coarse){.gm-number-memory .pad.abc{column-gap:3px}}
.gm-number-memory .pad button{height:52px;display:grid;place-items:center;padding:0;border:0;border-radius:14px;background:linear-gradient(#fff,#f4f2fa);box-shadow:inset 0 0 0 1.5px #e7e3f2,inset 0 -4px 0 #e2ddef,0 3px 6px -3px rgba(31,29,43,.25);color:var(--c,var(--ink));font:900 21px/1 var(--sans);font-variant-numeric:tabular-nums;cursor:pointer}
.gm-number-memory .pad button:active,.gm-number-memory .pad button.dn{transform:translateY(2px);box-shadow:inset 0 0 0 1.5px #e7e3f2,inset 0 -1px 0 #e2ddef}
.gm-number-memory .pad .del{background:linear-gradient(#ffe1e6,#ffd0d8);box-shadow:inset 0 -4px 0 #f8b4c0,0 3px 6px -3px rgba(31,29,43,.25);color:#e5384f}
.gm-number-memory .pad .ok{background:linear-gradient(#3ddc97,#20b47a);box-shadow:inset 0 -4px 0 #178a5d,0 3px 8px -3px rgba(23,138,93,.6);color:#fff}
.gm-number-memory .pad svg{width:22px;height:22px}
.gm-number-memory .verdict{display:flex;align-items:center;gap:8px;margin:0;padding:8px 16px;border-radius:999px;font-size:13px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
.gm-number-memory .verdict svg{width:18px;height:18px}
.gm-number-memory .verdict.ok{color:#fff;background:var(--good)}
.gm-number-memory .verdict.no{color:#fff;background:var(--bad)}
.gm-number-memory .cmp{display:grid;grid-template-columns:auto auto;align-items:center;gap:10px 18px;font-weight:900;line-height:1.1}
.gm-number-memory .cmp .k{justify-self:end;font:900 10.5px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}
.gm-number-memory .cmp .d{display:flex}
.gm-number-memory .cmp .d span{width:.66em;margin:0 .03em;padding-bottom:.04em;border-bottom:3px solid transparent;text-align:center;font-variant-numeric:tabular-nums}
.gm-number-memory .cmp .x{color:var(--bad);border-color:var(--bad)}
.gm-number-memory .cmp.ok .you{color:var(--good)}
@keyframes gm-number-memory-pop{from{opacity:0;transform:translateY(.3em) scale(.6)}}
@keyframes gm-number-memory-nudge{25%{transform:translateX(-4px)}50%{transform:translateX(4px)}75%{transform:translateX(-2px)}}`,
    mount(root, api) {
      const saved = api.load() || {};
      const cfg = { mode: saved.mode === 'letters' ? 'letters' : 'digits', best: saved.best && typeof saved.best === 'object' ? saved.best : {} };
      const digitKeys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button type="button" tabindex="-1" data-k="${d}" style="--c:${NCOL[(d - 1) % 8]}">${d}</button>`).join('') +
        `<button type="button" tabindex="-1" class="del" data-k="del" aria-label="Delete">${DEL}</button><button type="button" tabindex="-1" data-k="0" style="--c:${NCOL[7]}">0</button><button type="button" tabindex="-1" class="ok" data-k="ok" aria-label="Submit">${CHECK}</button>`;
      const row = (s, i0) => s.split('').map((c, i) => `<button type="button" tabindex="-1" data-k="${c}" style="--c:${NCOL[(i0 + i) % 8]}">${c}</button>`).join('');
      const abcKeys = row('QWERTYUIOP', 0) + '<i class="sp"></i>' + row('ASDFGHJKL', 2) + '<i class="sp"></i>' + `<button type="button" tabindex="-1" class="del" data-k="del" aria-label="Delete">${DEL}</button>` + row('ZXCVBNM', 4) + `<button type="button" tabindex="-1" class="ok" data-k="ok" aria-label="Submit">${CHECK}</button>`;
      root.innerHTML = `<div class="g-hud"><div class="g-stat"><span class="k">Length</span><span class="v">3</span></div><div class="g-stat"><span class="k">Recalled</span><span class="v">0</span></div></div>
<div class="stage">
  <div class="view" data-v="show"><div class="g-display num"></div><div class="bar"><i></i></div></div>
  <div class="view" data-v="ask"><p class="q">What was the number?</p><input class="g-input" type="text" inputmode="numeric" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false" maxlength="40" enterkeyhint="done" aria-label="Your answer" disabled><div class="pad"></div></div>
  <div class="view" data-v="res"><p class="verdict"></p><div class="cmp"></div></div>
</div><span class="chip"></span>`;
      const [nEl, sEl] = root.querySelectorAll('.g-stat .v'), views = root.querySelectorAll('.view'), num = root.querySelector('.num'), fill = root.querySelector('.bar i');
      const input = root.querySelector('input'), pad = root.querySelector('.pad'), verdict = root.querySelector('.verdict'), cmp = root.querySelector('.cmp'), q = root.querySelector('.q'), chip = root.querySelector('.chip'), T = timers(api);
      const coarse = matchMedia('(pointer: coarse)').matches;
      let n = 3, score = 0, target = '', phase = 'idle', stopBar = null, letters = false;
      const view = name => views.forEach(v => v.classList.toggle('on', v.dataset.v === name));
      const unit = () => letters ? 'letters' : 'digits';
      const opts = () => pick('number-memory', [['mode', 'Mode', [['digits', 'Digits'], ['letters', 'Letters']]]], cfg);
      const clean = v => letters ? v.toUpperCase().replace(/[^A-Z]/g, '') : v.replace(/\D/g, '');

      function setMode() {
        letters = cfg.mode === 'letters';
        pad.className = 'pad' + (letters ? ' abc' : '');
        pad.innerHTML = letters ? abcKeys : digitKeys;
        input.inputMode = letters ? 'text' : 'numeric';
        q.textContent = letters ? 'What were the letters?' : 'What was the number?';
        const b = cfg.best[cfg.mode];
        chip.textContent = (letters ? 'Letters' : 'Digits') + (b ? ' · best ' + b : '');
      }

      function round(keep) {
        phase = 'show'; nEl.textContent = n;
        if (keep !== true) {
          target = letters ? '' : String(1 + Math.random() * 9 | 0);
          while (target.length < n) target += letters ? ALPHA[Math.random() * ALPHA.length | 0] : Math.random() * 10 | 0;
        }
        num.innerHTML = [...target].map((c, i) => `<span style="color:${NCOL[(i * 3 + n) % 8]};animation-delay:${i * 35}ms">${c}</span>`).join('');
        num.style.fontSize = `min(104px, ${(150 / n).toFixed(2)}cqw)`;
        input.value = ''; view('show');
        const ms = (1.2 + .6 * n) * 1000, t0 = performance.now();
        fill.style.transform = '';
        if (stopBar) stopBar();
        stopBar = api.loop(() => {
          const k = Math.min(1, (performance.now() - t0) / ms);
          fill.style.transform = `scaleX(${1 - k})`;
          if (k >= 1) stopBar();
        });
        T.later(ask, ms);
      }

      function ask() {
        if (stopBar) stopBar();
        phase = 'ask'; input.value = ''; input.disabled = false; view('ask');
        if (!coarse) input.focus({ preventScroll: true });
      }

      const type = d => { if (phase === 'ask' && input.value.length < 40) input.value += d; };
      const del = () => { if (phase === 'ask') input.value = input.value.slice(0, -1); };

      function check() {
        if (phase !== 'ask') return;
        const v = clean(input.value);
        if (!v) { input.classList.remove('nudge'); void input.offsetWidth; input.classList.add('nudge'); return; }
        phase = 'res'; input.blur(); input.disabled = true;
        const ok = v === target, len = Math.max(v.length, target.length);
        const line = (s, mark) => [...Array(len)].map((_, i) => `<span${mark && s[i] !== target[i] ? ' class="x"' : ''}>${s[i] ?? ''}</span>`).join('');
        cmp.className = 'cmp' + (ok ? ' ok' : '');
        cmp.style.fontSize = `min(48px, ${(75 / len).toFixed(2)}cqw)`;
        cmp.innerHTML = `<span class="k">${letters ? 'Letters' : 'Number'}</span><span class="d">${line(target, false)}</span><span class="k">You</span><span class="d you">${line(v, true)}</span>`;
        verdict.className = 'verdict ' + (ok ? 'ok' : 'no');
        verdict.innerHTML = ok ? CHECK + 'Correct' : CROSS + 'Not quite';
        view('res');
        if (ok) { score = n++; sEl.textContent = score; api.score(letters ? score + ' letters' : score); api.sfx('good'); T.later(round, 1300); phase = 'resok'; }
        else { api.sfx('lose'); T.later(over, 2200); }
      }

      function over() {
        phase = 'over';
        const pb = +cfg.best[cfg.mode] || 0, own = score > pb;
        if (own) { cfg.best[cfg.mode] = score; api.save(cfg); }
        const best = !letters && score > 0 && api.submit(score);
        if (own && letters) api.toast('New best · ' + score + ' letters');
        api.overlay({
          kicker: best || own ? 'New best!' : 'Game over',
          title: score ? score + ' ' + unit() : 'Not this time',
          text: `The ${letters ? 'letters were' : 'number was'} <b>${target}</b>.` + opts(),
          stats: [[letters ? 'Letters' : 'Digits', score], ['Best', cfg.best[cfg.mode] || '—']],
          button: 'Play again', onAction: start
        });
      }

      function start() { T.clear(); setMode(); n = 3; score = 0; sEl.textContent = 0; api.score('—'); round(); }

      input.addEventListener('input', () => { const v = clean(input.value); if (v !== input.value) input.value = v; });
      pad.addEventListener('mousedown', e => e.preventDefault());
      tap(pad, e => {
        const b = e.target.closest('[data-k]');
        if (!b) return;
        b.classList.add('dn'); api.timeout(() => b.classList.remove('dn'), 90);
        const k = b.dataset.k;
        if (k === 'ok') check(); else if (k === 'del') del(); else type(k);
      });
      onPause(api, () => {
        if (phase === 'show') { T.clear(); if (stopBar) stopBar(); phase = 'held'; }
        else if (phase === 'resok') { T.clear(); phase = 'heldok'; }
      }, () => {
        if (phase === 'held') round(true);
        else if (phase === 'heldok') { phase = 'resok'; T.later(round, 600); }
      });
      bindPick(api, root, 'number-memory', cfg, () => setMode());
      api.on(window, 'keydown', e => {
        if (phase !== 'ask') return;
        if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) check(); return; }
        if (e.target === input) return;
        if (letters ? /^[a-z]$/i.test(e.key) : /^[0-9]$/.test(e.key)) { e.preventDefault(); type(e.key.toUpperCase()); }
        else if (e.key === 'Backspace') { e.preventDefault(); del(); }
      });

      setMode();
      api.overlay({ kicker: 'Memory', title: 'Number Memory', text: 'A number flashes up for a few seconds. Type it back from memory. Every correct answer adds one more character.' + opts(), button: 'Play', onAction: start });
    }
  });
})();

