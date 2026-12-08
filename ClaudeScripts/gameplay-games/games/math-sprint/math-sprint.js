
(() => {
  'use strict';
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const HUES = ['#ff5d73', '#ffbe0b', '#3a86ff', '#26b37a', '#a855f7', '#ff8a3d', '#4cc9f0'];

  const tap = (el, sel, fn) => {
    el.addEventListener('pointerdown', e => { if (e.button) return; const b = e.target.closest(sel); if (b && !b.disabled && el.contains(b)) { e.preventDefault(); fn(b, e); } });
    el.addEventListener('click', e => { if (e.detail) return; const b = e.target.closest(sel); if (b && !b.disabled && el.contains(b)) fn(b, e); });
  };
  function segBar(groups, sel, onPick) {
    const bar = document.createElement('div');
    bar.className = 'seg-bar';
    bar.innerHTML = groups.map(([k, items]) => `<div class="seg" role="group">${items.map(([v, t]) => `<button type="button" tabindex="-1" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`).join('');
    const sync = () => bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(sel[b.dataset.k] === b.dataset.v)));
    tap(bar, 'button', b => { if (sel[b.dataset.k] === b.dataset.v) return; sel[b.dataset.k] = b.dataset.v; sync(); onPick(b.dataset.k); });
    sync();
    return bar;
  }
  const kitCss = id => `
.gm-${id} .seg-bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.gm-${id} .seg{display:inline-flex;flex-wrap:wrap;justify-content:center;gap:2px;padding:4px;border-radius:999px;background:var(--sunk)}
.gm-${id} .seg button{height:34px;padding:0 15px;border:0;border-radius:999px;background:none;font:800 13.5px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap;touch-action:manipulation}
.gm-${id} .seg button:hover{color:var(--ink)}
.gm-${id} .seg button[aria-pressed="true"]{background:#fff;color:var(--accent);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 12px -6px rgba(108,92,231,.55)}
.gm-${id} .mn{display:flex;flex-direction:column;align-items:center;gap:14px;width:min(580px,100%);margin:auto;padding:26px clamp(16px,3vw,28px);border-radius:24px;background:#fff;box-shadow:0 22px 44px -26px rgba(31,29,43,.55);text-align:center}
.gm-${id} .mn[hidden],.gm-${id} .gm-play[hidden]{display:none}
.gm-${id} .mn-k{margin:0;padding:5px 12px;border-radius:999px;background:var(--accent-soft);font-size:11.5px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:var(--accent)}
.gm-${id} .mn-t{margin:0;font:900 clamp(34px,5vw,46px)/1 var(--sans);letter-spacing:-.035em;color:var(--ink)}
.gm-${id} .mn-p{margin:0;max-width:30em;font-size:14.5px;font-weight:600;line-height:1.55;color:var(--ink-2)}
.gm-${id} .mn-b{margin:0;font-size:13px;font-weight:800;color:var(--muted)}
.gm-${id} .mn .g-btn{min-width:160px;height:52px;font-size:17px}
.gm-${id} .gm-fx{position:absolute;left:0;top:0;z-index:30;pointer-events:none}
.gm-${id} .gm-pop{position:absolute;z-index:6;pointer-events:none;font:900 26px/1 var(--sans);color:#fff;white-space:nowrap;-webkit-text-stroke:5px rgba(31,29,43,.25);paint-order:stroke fill;animation:gmQzPop .9s var(--ease) forwards}
@media (pointer:coarse){.gm-${id} .seg button{min-height:40px}}
@media (max-width:560px){.gm-${id} .mn{gap:10px;padding:18px 14px}}
@keyframes gmQzPop{0%{opacity:0;transform:translate(-50%,-20%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.1)}60%{opacity:1}100%{opacity:0;transform:translate(-50%,-200%) scale(1)}}`;

  function confetti(root, api, n = 150) {
    const w = root.clientWidth, h = Math.max(root.clientHeight, 320), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.className = 'gm-fx'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    c.style.width = w + 'px'; c.style.height = h + 'px';
    root.append(c);
    const g = c.getContext('2d'), P = [];
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      P.push({ x: w / 2 - s * w * .42, y: h * .62, vx: s * (160 + Math.random() * 560), vy: -(380 + Math.random() * 640), z: 6 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * 14, f: Math.random() * 6, col: HUES[i % HUES.length] });
    }
    let life = 0;
    const stop = api.loop(dt => {
      life += dt;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      g.globalAlpha = life > 2.3 ? Math.max(0, (2.9 - life) / .6) : 1;
      for (const p of P) {
        p.vy += 900 * dt; p.vx *= 1 - 1.3 * dt; p.vy *= 1 - .5 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; p.f += dt * 9;
        const co = Math.cos(p.r) * dpr, si = Math.sin(p.r) * dpr, k = Math.cos(p.f);
        g.setTransform(co, si, -si * k, co * k, p.x * dpr, p.y * dpr);
        g.fillStyle = p.col; g.fillRect(-p.z / 2, -p.z * .3, p.z, p.z * .6);
      }
      if (life > 2.9) { stop(); c.remove(); }
    });
  }
  const menu = (k, t, p) => `<div class="mn"><p class="mn-k">${k}</p><h2 class="mn-t">${t}</h2><p class="mn-p">${p}</p><div class="mn-x"></div><button type="button" class="g-btn mn-go">Play</button><p class="mn-b"></p></div>`;

  const MINUS = '−', TIMES = '×', DIV = '÷';
  function mathProblem(n) {
    const lvl = n < 5 ? 0 : n < 11 ? 1 : n < 18 ? 2 : n < 26 ? 3 : 4, r = Math.random();
    let a, b, c;
    if (lvl === 0) {
      if (r < .55) { a = rint(1, 9); b = rint(1, 9); return [`${a} + ${b}`, a + b]; }
      a = rint(3, 12); b = rint(1, a - 1); return [`${a} ${MINUS} ${b}`, a - b];
    }
    if (lvl === 1) {
      if (r < .4) { a = rint(11, 49); b = rint(3, 9); return [`${a} + ${b}`, a + b]; }
      if (r < .75) { a = rint(12, 40); b = rint(3, 9); return [`${a} ${MINUS} ${b}`, a - b]; }
      a = rint(2, 5); b = rint(2, 9); return [`${a} ${TIMES} ${b}`, a * b];
    }
    if (lvl === 2) {
      if (r < .35) { a = rint(3, 9); b = rint(3, 9); return [`${a} ${TIMES} ${b}`, a * b]; }
      if (r < .6) { b = rint(2, 9); c = rint(2, 9); return [`${b * c} ${DIV} ${b}`, c]; }
      if (r < .8) { a = rint(15, 69); b = rint(12, 29); return [`${a} + ${b}`, a + b]; }
      a = rint(30, 90); b = rint(11, a - 5); return [`${a} ${MINUS} ${b}`, a - b];
    }
    if (lvl === 3 || r < .35) {
      const s = Math.random();
      if (s < .3) { a = rint(4, 12); b = rint(6, 12); return [`${a} ${TIMES} ${b}`, a * b]; }
      if (s < .55) { b = rint(3, 12); c = rint(3, 12); return [`${b * c} ${DIV} ${b}`, c]; }
      if (s < .8) { a = rint(2, 15); b = rint(a + 1, 25); return [`${a} ${MINUS} ${b}`, a - b]; }
      a = rint(45, 150); b = rint(25, 99); return [`${a} + ${b}`, a + b];
    }
    const s = Math.random();
    if (s < .3) { a = rint(3, 9); b = rint(3, 9); c = rint(2, 20); return [`${a} ${TIMES} ${b} + ${c}`, a * b + c]; }
    if (s < .5) { a = rint(3, 9); b = rint(3, 9); c = rint(2, a * b + 10); return [`${a} ${TIMES} ${b} ${MINUS} ${c}`, a * b - c]; }
    if (s < .7) { a = rint(2, 9); b = rint(2, 9); c = rint(3, 9); return [`(${a} + ${b}) ${TIMES} ${c}`, (a + b) * c]; }
    if (s < .85) { b = rint(2, 9); c = rint(2, 9); a = rint(2, 15); return [`${b * c} ${DIV} ${b} + ${a}`, c + a]; }
    a = rint(8, 20); b = rint(2, a - 2); c = rint(2, 6); return [`(${a} ${MINUS} ${b}) ${TIMES} ${c}`, (a - b) * c];
  }
  const MATH = {
    add: n => {
      let a, b;
      if (n < 6) { a = rint(2, 12); b = rint(2, 12); }
      else if (n < 14) { a = rint(11, 59); b = rint(3, 19); }
      else if (n < 24 || Math.random() < .5) { a = rint(15, 99); b = rint(12, 99); }
      else { a = rint(12, 60); b = rint(12, 60); const c = rint(5, 40); return [`${a} + ${b} + ${c}`, a + b + c]; }
      return [`${a} + ${b}`, a + b];
    },
    mixed: mathProblem,
    times: n => {
      const a = rint(2, n < 8 ? 6 : n < 16 ? 9 : 12), b = rint(2, 12);
      return n >= 10 && Math.random() < .3 ? [`${a * b} ${DIV} ${a}`, b] : Math.random() < .5 ? [`${a} ${TIMES} ${b}`, a * b] : [`${b} ${TIMES} ${a}`, a * b];
    },
    hard: n => {
      const r = Math.random();
      let a, b;
      if (r < .2) { a = rint(12, 49); b = rint(3, 9); return [`${a} ${TIMES} ${b}`, a * b]; }
      if (r < .35) { const p = pick([10, 20, 25, 50, 75]); b = rint(1, 20) * 20; return [`${p}% of ${b}`, p * b / 100]; }
      if (r < .5) { a = rint(6, 15); b = rint(6, 15); return [`${a * b} ${DIV} ${a}`, b]; }
      if (r < .65) { a = rint(120, 480); b = rint(35, 99); return Math.random() < .5 ? [`${a} + ${b}`, a + b] : [`${a} ${MINUS} ${b}`, a - b]; }
      return mathProblem(26 + n);
    }
  };

  const MS_MODES = [['add', 'Addition'], ['mixed', 'Mixed'], ['times', 'Times tables'], ['hard', 'Hard']];

  Ameplay.register({
    id: 'math-sprint',
    title: 'Math Sprint',
    category: 'Quiz',
    better: 'high',
    width: 620,
    blurb: 'Four modes of mental maths against the clock. Keep the streak alive.',
    help: 'Type the answer, it locks in when right · <kbd>Enter</kbd> skips · <kbd>-</kbd> for negatives · tap the keypad on touch',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="22" height="22" rx="6"/><rect x="34" y="8" width="22" height="22" rx="6"/><rect x="8" y="34" width="22" height="22" rx="6"/><rect x="34" y="34" width="22" height="22" rx="6" fill="currentColor" opacity=".3"/><path d="M19 14v10M14 19h10M40 19h10M15.5 41.5l7 7M22.5 41.5l-7 7M40 45h10"/><circle cx="45" cy="40" r="1.6" fill="currentColor" stroke="none"/><circle cx="45" cy="50" r="1.6" fill="currentColor" stroke="none"/></svg>',
    css: kitCss('math-sprint') + `
.gm-math-sprint{justify-content:flex-start;gap:12px;min-height:540px;padding:clamp(14px,2.6vw,22px);border-radius:20px;background:radial-gradient(120% 90% at 50% 20%,#4fb0cf 0%,#118ab2 58%,#0f6f90 100%);overflow:hidden}
.gm-math-sprint .seg-bar{flex-direction:column;align-items:center}
.gm-math-sprint .gm-play{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;flex:1}
.gm-math-sprint .ms-bar{width:100%;height:12px;border-radius:999px;background:rgba(255,255,255,.25);overflow:hidden;box-shadow:inset 0 2px 3px rgba(0,40,60,.25)}
.gm-math-sprint .ms-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#ffd166,#ffe7a3);transform-origin:left center}
.gm-math-sprint .ms-bar i.low{background:linear-gradient(90deg,#ff5d73,#ff9aa8)}
.gm-math-sprint .ms-hud{gap:8px;width:100%}
.gm-math-sprint .ms-hud .g-stat{flex:1;max-width:150px;padding:8px 10px;border-radius:16px;background:rgba(255,255,255,.16)}
.gm-math-sprint .ms-hud .k{color:rgba(255,255,255,.75)}
.gm-math-sprint .ms-hud .v{color:#fff}
.gm-math-sprint .ms-t.low{color:#ffd0d6}
.gm-math-sprint .ms-x{display:inline-block;padding:1px 11px;border-radius:999px;background:rgba(255,255,255,.2);font-size:18px;font-weight:900;line-height:1.35;vertical-align:2px}
.gm-math-sprint .ms-x.hot{background:#ffd166;color:#7a4b00}
.gm-math-sprint .ms-x.bump{animation:gmMsBump .5s var(--spring)}
.gm-math-sprint .ms-stage{position:relative;width:100%;height:clamp(84px,15vw,112px)}
.gm-math-sprint .ms-prob{position:absolute;inset:0;display:grid;place-items:center;border-radius:24px;background:#fff;color:var(--ink);font:900 clamp(40px,10vw,68px)/1 var(--sans);letter-spacing:-.02em;word-spacing:.06em;font-variant-numeric:tabular-nums lining-nums;white-space:nowrap;box-shadow:0 7px 0 rgba(0,50,75,.35);transition:transform .22s var(--ease),opacity .18s var(--ease)}
.gm-math-sprint .ms-prob.pre{transform:translateY(26px) scale(.96);opacity:0;transition:none}
.gm-math-sprint .ms-prob.out{transform:translateY(-30px) scale(.96);opacity:0}
.gm-math-sprint .ms-prob.good{background:#22b07d;color:#fff}
.gm-math-sprint .ms-prob.miss{background:#ef4f4f;color:#fff}
.gm-math-sprint .ms-note{height:18px;margin:-2px 0 -4px;font-size:13.5px;font-weight:800;color:#fff;opacity:0;font-variant-numeric:tabular-nums;white-space:nowrap}
.gm-math-sprint .ms-note b{color:#ffd166}
.gm-math-sprint .ms-note.show{animation:gmMsNote 1.8s var(--ease)}
.gm-math-sprint .ms-in{width:min(230px,100%);height:58px;text-align:center;font-size:28px;font-weight:900;font-variant-numeric:tabular-nums;caret-color:var(--accent);border-color:#fff;box-shadow:0 4px 0 rgba(0,50,75,.3)}
.gm-math-sprint .ms-in:disabled{background:#fff;color:var(--ink)}
.gm-math-sprint .ms-in.shake{animation:gmMsShake .38s;border-color:var(--bad)}
.gm-math-sprint .ms-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(300px,100%);margin-top:2px}
.gm-math-sprint .ms-pad button{height:50px;border:0;border-radius:14px;background:#fff;color:var(--ink);font:900 21px/1 var(--sans);font-variant-numeric:tabular-nums;cursor:pointer;touch-action:manipulation;box-shadow:0 4px 0 rgba(0,50,75,.35)}
.gm-math-sprint .ms-pad button:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,50,75,.35);background:#e9f6fb}
.gm-math-sprint .ms-pad .ms-skip{grid-column:1/-1;height:44px;font-size:15px;background:#ffd166;color:#7a4b00}
@media (pointer:fine){.gm-math-sprint .ms-pad button{height:42px;font-size:18px}.gm-math-sprint .ms-pad .ms-skip{height:38px;font-size:14px}}
@media (max-width:520px){.gm-math-sprint{min-height:0}.gm-math-sprint .ms-hud .g-stat{padding:6px 4px}}
@keyframes gmMsBump{40%{transform:scale(1.25)}}
@keyframes gmMsShake{20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
@keyframes gmMsNote{0%{opacity:0;transform:translateY(4px)}12%,70%{opacity:1;transform:none}100%{opacity:0}}
`,
    mount(root, api) {
      let touch = matchMedia('(pointer: coarse)').matches;
      const saved = api.load() || {};
      const bests = saved.bests && typeof saved.bests === 'object' ? saved.bests : {};
      const sel = { mode: MS_MODES.some(m => m[0] === saved.mode) ? saved.mode : 'mixed', dur: ['30', '60', '120'].includes(saved.dur) ? saved.dur : '60' };
      const persist = () => api.save({ bests, mode: sel.mode, dur: sel.dur });
      root.innerHTML = menu('Quiz', 'Math Sprint', `Type each answer and it locks in the moment it is right. Every five in a row raises your multiplier, up to ${TIMES}4. Hard mode scores double.`) +
        `<div class="gm-play" hidden><div class="ms-bar"><i></i></div>
        <div class="g-hud ms-hud"><div class="g-stat"><span class="k">Time</span><span class="v ms-t">60</span></div><div class="g-stat"><span class="k">Solved</span><span class="v ms-n">0</span></div><div class="g-stat"><span class="k">Streak</span><span class="v"><b class="ms-x">${TIMES}1</b></span></div></div>
        <div class="ms-stage"></div><div class="ms-note"></div>
        <input class="g-input ms-in" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="6" aria-label="Your answer" disabled>
        <div class="ms-pad">${[...'123456789', MINUS, '0', 'del'].map(k => `<button type="button" tabindex="-1" data-k="${k}"${k === 'del' ? ' aria-label="Delete">⌫' : `>${k}`}</button>`).join('')}<button type="button" tabindex="-1" class="ms-skip" data-k="skip">Skip</button></div></div>`;
      const $ = s => root.querySelector(s);
      const mn = $('.mn'), playEl = $('.gm-play'), bestEl = $('.mn-b');
      const barI = $('.ms-bar i'), tEl = $('.ms-t'), nEl = $('.ms-n'), xEl = $('.ms-x'), stage = $('.ms-stage'), note = $('.ms-note'), input = $('.ms-in'), pad = $('.ms-pad');
      const key = () => sel.mode + '|' + sel.dur, modeName = () => MS_MODES.find(m => m[0] === sel.mode)[1];
      const showBest = () => { bestEl.textContent = bests[key()] ? `Best in ${modeName()} · ${sel.dur} s: ${bests[key()]}` : 'No score in this mode yet'; };
      $('.mn-x').append(segBar([['mode', MS_MODES], ['dur', [['30', '30 s'], ['60', '60 s'], ['120', '120 s']]]], sel, () => { showBest(); persist(); }));
      showBest();
      input.readOnly = touch;

      root.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !touch) { touch = true; input.readOnly = true; input.blur(); } }, true);
      let state = 'menu', DUR = 60, left = 0, shown = 0, score = 0, solved = 0, missed = 0, streak = 0, cur = null, probEl = null, gen = mathProblem, worth = 10;
      const mult = () => Math.min(4, 1 + Math.floor(streak / 5));

      function setMult(bump) {
        const m = mult();
        xEl.textContent = TIMES + m;
        xEl.classList.toggle('hot', m > 1);
        if (bump) restart(xEl, 'bump');
      }
      function show(how) {
        const old = probEl;
        if (old) { if (how) old.classList.add(how); old.classList.add('out'); api.timeout(() => old.remove(), 300); }
        let p = gen(solved);
        if (cur && p[0] === cur[0]) p = gen(solved);
        cur = p;
        probEl = document.createElement('div');
        probEl.className = 'ms-prob pre';
        probEl.textContent = p[0];
        stage.append(probEl);
        void probEl.offsetWidth;
        probEl.classList.remove('pre');
        input.value = '';
      }
      function solve() {
        const m = mult();
        streak++; solved++; score += worth * m;
        api.score(score); nEl.textContent = solved;
        const up = mult() > m;
        setMult(up);
        api.sfx(up ? 'good' : 'pop');
        show('good');
      }
      function miss() {
        if (state !== 'play') return;
        missed++; streak = 0; setMult(false);
        note.innerHTML = `${cur[0]} = <b>${String(cur[1]).replace('-', MINUS)}</b>`;
        restart(note, 'show'); restart(input, 'shake');
        api.sfx('bad');
        show('miss');
      }
      function check() {
        let v = input.value.replace(/[−–]/g, '-').replace(/[^\d-]/g, '');
        v = ((v[0] === '-' ? '-' : '') + v.replace(/-/g, '')).slice(0, 6);
        if (input.value !== v) input.value = v;
        if (state === 'play' && /\d/.test(v) && +v === cur[1]) solve();
      }
      function enter() {
        if (state === 'play' && /\d/.test(input.value)) miss();
      }
      function press(k) {
        if (state !== 'play') return;
        if (k === 'skip') return miss();
        const v = input.value;
        input.value = k === 'del' ? v.slice(0, -1) : k === MINUS ? (v[0] === '-' ? v.slice(1) : '-' + v) : v + k;
        check();
      }
      function start() {
        if (state === 'play') return;
        mn.hidden = true; playEl.hidden = false;
        DUR = +sel.dur; gen = MATH[sel.mode]; worth = sel.mode === 'hard' ? 20 : 10;
        left = DUR; shown = DUR; score = 0; solved = 0; missed = 0; streak = 0;
        api.score(0); tEl.textContent = DUR; nEl.textContent = 0;
        tEl.classList.remove('low'); barI.classList.remove('low'); barI.style.transform = 'scaleX(1)';
        setMult(false);
        stage.textContent = ''; probEl = null; cur = null;
        show();
        state = 'play';
        input.disabled = false;
        if (!touch) input.focus({ preventScroll: true });
      }
      function showMenu() { state = 'menu'; playEl.hidden = true; mn.hidden = false; showBest(); }
      function finish() {
        state = 'done';
        input.blur(); input.disabled = true;
        const k = key(), prev = bests[k] || 0;
        if (score > prev) { bests[k] = score; persist(); }
        const tries = solved + missed, isBest = api.submit(score);
        if (isBest || (prev && score > prev)) confetti(root, api);
        api.sfx(isBest ? 'win' : 'good');
        api.overlay({
          kicker: isBest ? 'New best!' : `${modeName()} · ${DUR} s`,
          title: score ? `${score} points` : 'Out of time',
          stats: [['Solved', solved], ['Accuracy', tries ? Math.round(100 * solved / tries) + '%' : '—'], ['Mode best', Math.max(prev, score)]],
          button: 'Play again', onAction: start,
          secondary: 'Change mode', onSecondary: showMenu
        });
      }

      input.addEventListener('input', check);
      input.addEventListener('animationend', () => input.classList.remove('shake'));
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); enter(); }
        else if (e.key === 'Escape') { e.preventDefault(); input.blur(); document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); }
      });
      pad.addEventListener('mousedown', e => e.preventDefault());
      pad.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b && e.button === 0) { e.preventDefault(); press(b.dataset.k); } });
      tap(mn, '.mn-go', start);
      api.on(window, 'keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (state === 'menu') { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); start(); } return; }
        if (state !== 'play' || (e.target === input && !input.readOnly)) return;
        const k = /^\d$/.test(e.key) ? e.key : e.key === '-' ? MINUS : e.key === 'Backspace' ? 'del' : e.key === 'Enter' ? 'enter' : '';
        if (!k) return;
        e.preventDefault();
        if (k === 'enter') enter(); else press(k);
        if (!touch) input.focus({ preventScroll: true });
      });
      api.loop(dt => {
        if (state !== 'play') return;
        left = Math.max(0, left - dt);
        barI.style.transform = `scaleX(${left / DUR})`;
        const s = Math.ceil(left);
        if (s !== shown) {
          shown = s; tEl.textContent = s;
          if (s <= 10) { tEl.classList.add('low'); barI.classList.add('low'); if (s > 0 && s <= 5) api.sfx('tick'); }
        }
        if (left <= 0) finish();
      });
    }
  });
})();

