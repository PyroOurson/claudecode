
(() => {
  'use strict';
  const ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">';
  const timers = api => {
    let ids = [];
    return { later: (fn, ms) => { ids.push(api.timeout(fn, ms)); }, clear: () => { ids.forEach(clearTimeout); ids = []; } };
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

  const FREQ = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99];
  const PADC = ['#ff5d73', '#ff9f43', '#ffd23f', '#3ddc84', '#2ec4b6', '#4dabf7', '#7c6cff', '#c56cf0', '#ff7ac6'];
  const SIMON = [['#22c55e', 392], ['#ef4444', 329.63], ['#facc15', 261.63], ['#3b82f6', 196]];
  const SMODES = [['classic', 'Classic'], ['simon', 'Simon'], ['reverse', 'Reverse']];

  Ameplay.register({
    id: 'sequence',
    title: 'Sequence',
    category: 'Memory',
    blurb: 'Watch the pads light up, then repeat the growing pattern.',
    help: 'Tap the pads · keys <kbd>1</kbd>–<kbd>9</kbd> follow the numpad (<kbd>1</kbd>–<kbd>4</kbd> in Simon) · Reverse mode: play it backwards',
    better: 'high',
    format: v => 'Level ' + v,
    width: 560,
    icon: ICON + [...Array(9)].map((_, i) => `<rect x="${9 + i % 3 * 17}" y="${9 + (i / 3 | 0) * 17}" width="12" height="12" rx="3"${i === 1 || i === 6 ? ' fill="currentColor"' : i === 5 ? ' fill="currentColor" opacity=".3"' : ''}/>`).join('') + '</svg>',
    css: pickCss('sequence') + `
.am-gamebox.fs .gm-sequence.g-root{background:var(--sunk)}
.gm-sequence{gap:14px}
.gm-sequence .status{display:flex;flex-direction:column;align-items:center;gap:8px}
.gm-sequence .lvl{font:900 clamp(34px,5vw,44px)/1 var(--sans);letter-spacing:-.03em;font-variant-numeric:tabular-nums}
.gm-sequence .lvl.pop{animation:gm-sequence-rise .45s var(--spring)}
.gm-sequence .msg{font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);font-variant-numeric:tabular-nums}
.gm-sequence .msg.good{color:var(--good)}
.gm-sequence .msg.bad{color:var(--bad)}
.gm-sequence .board{touch-action:none;position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(9px,2.4vw,14px);width:min(380px,100%,max(240px,100dvh - 420px));padding:clamp(10px,2.6vw,16px);border-radius:28px;background:radial-gradient(circle at 50% 30%,#34315a,#1d1b33 75%);box-shadow:inset 0 2px 0 rgba(255,255,255,.08),0 18px 34px -16px rgba(29,27,51,.75)}
.gm-sequence .board.shake{animation:gm-sequence-shake .42s var(--ease)}
.gm-sequence .tile{position:relative;display:block;width:100%;aspect-ratio:1;padding:0;border:0;border-radius:22%;background:radial-gradient(circle at 34% 24%,rgba(255,255,255,.4),rgba(255,255,255,0) 52%),var(--c);filter:saturate(.85) brightness(.8);box-shadow:inset 0 -6px 0 rgba(0,0,0,.2),inset 0 3px 0 rgba(255,255,255,.3);cursor:pointer;transition:filter .3s ease-out,transform .3s ease-out,box-shadow .3s ease-out}
.gm-sequence .busy .tile{cursor:default}
@media (hover:hover){.gm-sequence .board:not(.busy) .tile:hover{filter:saturate(.95) brightness(.9)}}
.gm-sequence .tile .key{position:absolute;top:10%;left:13%;font:900 12px/1 var(--sans);color:rgba(255,255,255,.75)}
.gm-sequence .tile.lit{filter:brightness(1.12);transform:scale(1.05);box-shadow:inset 0 -6px 0 rgba(0,0,0,.12),inset 0 3px 0 rgba(255,255,255,.55),0 0 24px 4px var(--c),0 0 56px 8px var(--c);transition:none;z-index:1}
.gm-sequence .tile.hint{filter:none;box-shadow:0 0 0 4px #fff,0 0 28px 6px var(--c);animation:gm-sequence-pulse .8s var(--ease) 2;z-index:1}
.gm-sequence .tile.wrong{filter:grayscale(1) brightness(.5);box-shadow:0 0 0 4px var(--bad);animation:gm-sequence-flash .45s var(--ease)}
.gm-sequence .board.simon{grid-template-columns:repeat(2,minmax(0,1fr));gap:4.5%;padding:5%;border-radius:50%;background:radial-gradient(circle,#2b2945,#16152a 70%)}
.gm-sequence .simon .tile:nth-child(1){border-radius:100% 14% 14% 14%}
.gm-sequence .simon .tile:nth-child(2){border-radius:14% 100% 14% 14%}
.gm-sequence .simon .tile:nth-child(3){border-radius:14% 14% 14% 100%}
.gm-sequence .simon .tile:nth-child(4){border-radius:14% 14% 100% 14%}
.gm-sequence .simon .tile .key{top:auto;left:auto;bottom:22%;right:22%}
.gm-sequence .simon .tile:nth-child(2) .key{left:22%;right:auto}
.gm-sequence .simon .tile:nth-child(3) .key{top:22%;bottom:auto}
.gm-sequence .simon .tile:nth-child(4) .key{top:22%;bottom:auto;left:22%;right:auto}
.gm-sequence .simon::after{content:"";position:absolute;left:33%;top:33%;width:34%;height:34%;border-radius:50%;background:radial-gradient(circle at 40% 30%,#4a4770,#1d1b33 70%);box-shadow:0 0 0 7px #16152a,inset 0 2px 0 rgba(255,255,255,.12);pointer-events:none}
@media (hover:none){.gm-sequence .tile .key{display:none}}
@keyframes gm-sequence-rise{from{opacity:0;transform:translateY(8px) scale(.9)}}
@keyframes gm-sequence-shake{20%{transform:translateX(-5px)}40%{transform:translateX(5px)}60%{transform:translateX(-3px)}80%{transform:translateX(1px)}}
@keyframes gm-sequence-pulse{45%{transform:scale(1.07)}}
@keyframes gm-sequence-flash{30%{transform:scale(.92)}}`,
    mount(root, api) {
      const saved = api.load() || {};
      const cfg = { mode: SMODES.some(m => m[0] === saved.mode) ? saved.mode : 'classic', best: saved.best && typeof saved.best === 'object' ? saved.best : {} };
      root.innerHTML = '<div class="status"><div class="lvl">Level 1</div><div class="msg">Ready</div></div><div class="board busy"></div><span class="chip"></span>';
      const lvl = root.querySelector('.lvl'), msg = root.querySelector('.msg'), board = root.querySelector('.board'), chip = root.querySelector('.chip'), T = timers(api);
      let tiles = [], byKey = {}, seq = [], idx = 0, level = 0, phase = 'idle', ac = null, built = '';
      const modeName = () => SMODES.find(m => m[0] === cfg.mode)[1];
      const opts = () => pick('sequence', [['mode', 'Mode', SMODES]], cfg);

      function build() {
        if (built === cfg.mode) return;
        built = cfg.mode;
        board.textContent = ''; tiles = []; byKey = {};
        const simon = cfg.mode === 'simon';
        board.classList.toggle('simon', simon);
        for (let p = 0; p < (simon ? 4 : 9); p++) {
          const d = simon ? p + 1 : (2 - (p / 3 | 0)) * 3 + p % 3 + 1, el = document.createElement('button');
          el.type = 'button'; el.className = 'tile'; el.tabIndex = -1; el.setAttribute('aria-label', 'Pad ' + d);
          el.style.setProperty('--c', simon ? SIMON[p][0] : PADC[d - 1]);
          el.innerHTML = `<span class="key">${d}</span>`;
          el.addEventListener('pointerdown', e => { if (e.button === 0) press(p); });
          board.append(el); tiles.push({ el, f: simon ? SIMON[p][1] : FREQ[d - 1], off: 0 }); byKey[d] = p;
        }
        const b = cfg.best[cfg.mode];
        chip.textContent = modeName() + (b ? ' · best ' + b : '');
      }

      function tone(f, dur) {
        const snd = document.querySelector('[data-sound]');
        if (snd && snd.getAttribute('aria-pressed') === 'false') return;
        try {
          ac = ac || new (window.AudioContext || window.webkitAudioContext)();
          if (ac.state === 'suspended') ac.resume().catch(() => {});
          const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(.0001, t);
          g.gain.exponentialRampToValueAtTime(.09, t + .012);
          g.gain.exponentialRampToValueAtTime(.0001, t + dur);
          o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .05);
        } catch (e) {}
      }

      function light(p, ms) {
        const t = tiles[p];
        clearTimeout(t.off); t.el.classList.add('lit'); tone(t.f, Math.max(.2, ms / 1000 + .1));
        t.off = api.timeout(() => t.el.classList.remove('lit'), ms);
      }
      const say = (text, cls) => { msg.textContent = text; msg.className = 'msg' + (cls ? ' ' + cls : ''); };
      const want = () => cfg.mode === 'reverse' ? seq[seq.length - 1 - idx] : seq[idx];

      function round() {
        seq.push(Math.random() * tiles.length | 0);
        lvl.textContent = 'Level ' + seq.length; lvl.classList.remove('pop'); void lvl.offsetWidth; lvl.classList.add('pop');
        show();
      }
      function show() {
        idx = 0; phase = 'watch';
        say('Watch…'); board.classList.add('busy');
        const gap = Math.max(250, 640 - level * 30), on = Math.round(gap * .62), lead = 650;
        seq.forEach((p, i) => T.later(() => light(p, on), lead + i * gap));
        T.later(() => { phase = 'play'; board.classList.remove('busy'); say(cfg.mode === 'reverse' ? 'Your turn · backwards' : 'Your turn'); }, lead + (seq.length - 1) * gap + on);
      }

      function press(p) {
        if (phase !== 'play') return;
        if (p !== want()) return fail(p);
        light(p, 220); idx++;
        if (idx < seq.length) return say(idx + ' of ' + seq.length);
        level++; phase = 'wait'; api.score(level); say('Correct', 'good');
        T.later(round, 650);
      }

      function fail(p) {
        phase = 'over'; board.classList.add('busy');
        tiles[want()].el.classList.add('hint'); tiles[p].el.classList.add('wrong');
        board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake');
        api.sfx('lose'); say('Not quite', 'bad');
        T.later(() => {
          const pb = +cfg.best[cfg.mode] || 0, own = level > pb;
          if (own) { cfg.best[cfg.mode] = level; api.save(cfg); }
          const best = level > 0 && api.submit(level);
          api.overlay({
            kicker: best || own ? 'New best!' : 'Game over',
            title: level ? level + (level === 1 ? ' level' : ' levels') : 'Not quite',
            text: (level ? `You repeated a sequence of ${level} ${level === 1 ? 'step' : 'steps'}.` : 'The very first step slipped away. Watch closely and go again.') + opts(),
            stats: [['Levels', level], ['Mode', modeName()], ['Best', cfg.best[cfg.mode] || '—']],
            button: 'Play again', onAction: start
          });
        }, 1300);
      }

      function start() {
        T.clear(); seq = []; level = 0; api.score('—');
        build();
        board.classList.remove('shake');
        tiles.forEach(t => t.el.classList.remove('lit', 'hint', 'wrong'));
        lvl.textContent = 'Level 1';
        round();
      }

      onPause(api, () => {
        if (phase === 'watch') { T.clear(); tiles.forEach(t => { clearTimeout(t.off); t.el.classList.remove('lit'); }); phase = 'held'; }
        else if (phase === 'wait') { T.clear(); phase = 'heldwait'; }
      }, () => {
        if (phase === 'held') show();
        else if (phase === 'heldwait') { phase = 'wait'; T.later(round, 500); }
      });
      bindPick(api, root, 'sequence', cfg, () => { build(); tiles.forEach(t => t.el.classList.remove('hint', 'wrong')); });
      api.on(window, 'keydown', e => {
        const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code), d = m ? m[1] : /^[1-9]$/.test(e.key) && e.key;
        if (!d) return;
        e.preventDefault();
        if (!e.repeat && byKey[d] != null) press(byKey[d]);
      });

      build();
      api.overlay({ kicker: 'Memory', title: 'Sequence', text: 'Watch the pads light up, then repeat the pattern. Every level adds one more step and the playback gets faster.' + opts(), button: 'Play', onAction: start });
      return { destroy() { try { if (ac) ac.close().catch(() => {}); } catch (e) {} } };
    }
  });
})();

