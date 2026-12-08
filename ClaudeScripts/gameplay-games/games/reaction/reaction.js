
(() => {
  'use strict';
  const rand = (a, b) => a + Math.random() * (b - a);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const ms = v => Math.round(v) + ' ms';
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;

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


  const RX = {
    classic: { name: 'Classic', n: 5, rule: 'Five tries, one honest average.' },
    endurance: { name: 'Endurance', n: 20, rule: 'Twenty tries in a row. Stay sharp to the last one.' },
    choice: { name: 'Choice', n: 6, rule: 'Green means go, red means hold. Tapping red adds 50 ms.' }
  };
  const PENALTY = 50;
  const verdict = v =>
    v < 200 ? ['Lightning reflexes', 'Faster than nearly everyone who tries.'] :
    v < 250 ? ['Sharp', 'Comfortably quicker than most people.'] :
    v < 300 ? ['Solid', 'Right around a typical human reaction.'] :
    v < 380 ? ['Warming up', 'Relax your hand, watch the centre and go again.'] :
    ['Keep practising', 'Rest a finger on the key and stay loose.'];
  const quip = v => (v < 200 ? 'Blazing!' : v < 250 ? 'Sharp!' : v < 300 ? 'Nice.' : 'Keep going.');

  Ameplay.register({
    id: 'reaction',
    title: 'Reaction',
    category: 'Reflex',
    blurb: 'Wait for green, then tap. Three modes, one honest average.',
    help: 'Click, tap or press <kbd>Space</kbd> the instant the light turns green · Classic, Endurance or Choice (never tap red)',
    better: 'low',
    format: v => Math.round(v) + ' ms',
    width: 760,
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M32 16a20 20 0 0 1 20 20H32z" fill="currentColor" opacity=".3" stroke="none"/><circle cx="32" cy="36" r="20"/><path d="M27 8h10M32 8v8M47 20l3.5-3.5M32 36V25"/><circle cx="32" cy="36" r="2.5" fill="currentColor"/></svg>',
    css: segCss('reaction') + `
.am-gamebox.fs .gm-reaction.g-root{background:var(--sunk)}
.gm-reaction{gap:14px}
.gm-reaction .rx-pad{position:relative;width:100%;height:clamp(250px,50vh,400px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;border-radius:var(--r-lg);color:#fff;cursor:pointer;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:#7a6af0 linear-gradient(160deg,#9586f8,#5a4ad8);box-shadow:inset 0 -6px 0 rgba(0,0,0,.12)}
.gm-reaction .rx-pad::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 88% 8%,rgba(255,255,255,.2) 0 13%,transparent 13.3%),radial-gradient(circle at 6% 104%,rgba(255,255,255,.14) 0 24%,transparent 24.3%),radial-gradient(circle at 50% 50%,rgba(255,255,255,.07) 0 40%,transparent 40.3%)}
.gm-reaction .rx-pad.wait{background:#ffa94d linear-gradient(160deg,#ffc145,#ff8a3d)}
.gm-reaction .rx-pad.go{background:#22c76f linear-gradient(160deg,#3ee08f,#11a55d)}
.gm-reaction .rx-pad.red,.gm-reaction .rx-pad.wrong{background:#ef4f4f linear-gradient(160deg,#ff6b6b,#d9334a)}
.gm-reaction .rx-pad.early{background:#e84393 linear-gradient(160deg,#ff7eb3,#d63384)}
.gm-reaction .rx-pad.res{background:#3d8bfd linear-gradient(160deg,#5cb8ff,#3d6bfd)}
.gm-reaction .rx-lamps{position:relative;display:flex;gap:10px;margin:0 0 18px;padding:8px 12px;border-radius:999px;background:rgba(20,16,40,.3)}
.gm-reaction .rx-lamps i{width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.2)}
.gm-reaction .red .rx-lamps i:nth-child(1),.gm-reaction .wrong .rx-lamps i:nth-child(1),.gm-reaction .early .rx-lamps i:nth-child(1){background:#ff5252;box-shadow:0 0 14px 3px rgba(255,120,120,.9)}
.gm-reaction .wait .rx-lamps i:nth-child(2){background:#ffe066;box-shadow:0 0 14px 3px rgba(255,230,120,.95)}
.gm-reaction .go .rx-lamps i:nth-child(3){background:#c4ffd9;box-shadow:0 0 16px 4px rgba(200,255,220,.95)}
.gm-reaction .rx-k{position:relative;margin:0 0 6px;font-size:12px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;opacity:.85}
.gm-reaction .rx-big{position:relative;margin:0;font-weight:900;font-size:clamp(38px,7vw,64px);line-height:1.05;letter-spacing:-.03em;font-variant-numeric:tabular-nums;text-shadow:0 3px 0 rgba(0,0,0,.13)}
.gm-reaction .go .rx-big{font-size:clamp(64px,13vw,120px)}
.gm-reaction .res .rx-big{font-size:clamp(70px,15vw,128px);line-height:.95}
.gm-reaction .res .rx-big::after{content:"ms";margin-left:8px;font-size:.28em;letter-spacing:.02em;opacity:.8}
.gm-reaction .rx-sub{position:relative;margin:14px auto 0;max-width:30em;min-height:1.4em;font-size:15px;font-weight:700;opacity:.92}
.gm-reaction .rx-slots{width:100%;display:grid;grid-template-columns:repeat(var(--c,5),minmax(0,1fr));gap:8px}
.gm-reaction .rx-slot{display:flex;flex-direction:column;align-items:center;gap:1px;padding:8px 4px 9px;border-radius:12px;border:2px solid transparent;background:var(--sunk)}
.gm-reaction .rx-slot span{font-size:10.5px;font-weight:900;color:var(--soft)}
.gm-reaction .rx-slot b{font-size:18px;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;color:var(--line-2)}
.gm-reaction .rx-slot.cur{border-color:var(--accent);background:#fff}
.gm-reaction .rx-slot.fast b{color:#11a55d}
.gm-reaction .rx-slot.ok b{color:#3d6bfd}
.gm-reaction .rx-slot.slow b{color:#f17a2c}
.gm-reaction .rx-slot.best{border-color:#ffc145;background:#fff7dc}
.gm-reaction .rx-slots.many{gap:5px}
.gm-reaction .many .rx-slot{padding:4px 1px 5px;border-radius:9px}
.gm-reaction .many .rx-slot span{font-size:9px}
.gm-reaction .many .rx-slot b{font-size:13px}
@media (max-width:520px){.gm-reaction .rx-slots{gap:5px}.gm-reaction .rx-slot b{font-size:15px}.gm-reaction .many .rx-slot b{font-size:11px}.gm-reaction .rx-sub{font-size:13.5px}}
`,
    mount(root, api) {
      const saved = api.load() || {}, bests = saved.bests || {};
      const sel = { mode: RX[saved.mode] ? saved.mode : 'classic' };
      const store = () => api.save({ mode: sel.mode, bests });
      segBar(root, [['mode', Object.keys(RX).map(k => [k, RX[k].name])]], sel, () => { store(); setup(); });
      const pad = document.createElement('div'), slotsEl = document.createElement('div');
      pad.className = 'rx-pad';
      pad.innerHTML = '<div class="rx-lamps"><i></i><i></i><i></i></div><p class="rx-k"></p><p class="rx-big"></p><p class="rx-sub"></p>';
      slotsEl.className = 'rx-slots';
      root.append(pad, slotsEl);
      const [, kEl, bigEl, subEl] = pad.children;
      let M = RX[sel.mode], slots = [], times = [], state = 'idle', goAt = 0, goTime = 0, redEnd = 0, lock = 0;
      let decoy = false, reds = 0, mistakes = 0;


      const show = (cls, k, big, sub) => { pad.className = 'rx-pad ' + cls; kEl.textContent = k; bigEl.textContent = big; subEl.textContent = sub; };
      const label = () => `Attempt ${Math.min(times.length + 1, M.n)} of ${M.n}`;
      const mark = () => slots.forEach((s, i) => s.classList.toggle('cur', i === times.length));
      const result = () => mean(times) + PENALTY * mistakes;

      function setup() {
        M = RX[sel.mode]; times = []; mistakes = 0; reds = 0; state = 'idle'; lock = 0;
        slotsEl.style.setProperty('--c', Math.min(M.n, 10));
        slotsEl.classList.toggle('many', M.n > 10);
        slotsEl.innerHTML = Array.from({ length: M.n }, (_, i) => `<div class="rx-slot"><span>${i + 1}</span><b>–</b></div>`).join('');
        slots = [...slotsEl.children];
        mark(); api.score('—');
        show('idle', `${M.name} · ${M.n} tries`, 'Tap to start', M.rule);
      }
      function trial(msg) {
        state = 'wait';
        decoy = sel.mode === 'choice' && (times.length > 0 || mistakes > 0) && reds < 2 && Math.random() < 0.4;
        goTime = performance.now() + (sel.mode === 'choice' ? rand(900, 3000) : rand(1300, 4200));
        mark();
        show('wait', label(), 'Wait for green…', msg || (sel.mode === 'choice' ? 'Green means go. Red means hold.' : 'Tap the instant it turns green.'));
      }

      function present() {
        if (decoy) {
          state = 'red'; redEnd = performance.now() + rand(750, 1100);
          show('red', label(), 'Hold!', 'Red is a trap. Don’t tap.');
          return;
        }
        state = 'go';
        show('go', label(), 'Tap!', '');
        goAt = performance.now();
      }
      function hit(t) {
        const v = t - goAt;
        if (v < 100) return early('Under 100 ms is a guess, not a reaction.');
        const s = slots[times.length];
        times.push(v); reds = 0;
        const last = times.length === M.n;
        state = last ? 'done' : 'res'; lock = t + 250;
        show('res', `Attempt ${times.length} of ${M.n}`, String(Math.round(v)), last ? 'All done! Tallying up…' : quip(v) + ' Tap for the next one.');
        s.classList.remove('cur'); s.classList.add(v < 250 ? 'fast' : v < 330 ? 'ok' : 'slow');
        s.lastChild.textContent = Math.round(v);
        api.score(result());
        api.sfx('tap');
        if (last) api.timeout(finish, 900);
      }
      function early(msg) {
        state = 'early'; lock = performance.now() + 350;
        show('early', label(), 'Too soon!', msg || 'Wait for green. Tap to try again.');
        api.sfx('bad');
      }
      function wrong() {
        mistakes++; reds = 0; state = 'early'; lock = performance.now() + 350;
        show('wrong', label(), 'That was red!', `+${PENALTY} ms penalty. Tap to carry on.`);
        if (times.length) api.score(result());
        api.sfx('bad');
      }
      function finish() {
        if (state !== 'done') return;
        const avg = mean(times), final = Math.round(result()), fast = Math.min(...times), slow = Math.max(...times);
        slots[times.indexOf(fast)].classList.add('best');
        const nb = api.submit(final);
        if (bests[sel.mode] == null || final < bests[sel.mode]) { bests[sel.mode] = final; store(); }
        const [title, line] = verdict(final), sd = Math.round(Math.sqrt(mean(times.map(v => (v - avg) ** 2))));
        api.sfx(nb ? 'win' : 'good');
        api.overlay({
          kicker: nb ? 'New best!' : M.name + ' result',
          title: ms(final),
          text: `${title}. ${line}` + (mistakes ? ` Includes ${plural(mistakes, 'red tap')} (+${PENALTY * mistakes} ms).` : ''),
          stats: [['Average', ms(avg)], ['Fastest', ms(fast)], sel.mode === 'endurance' ? ['Spread', '±' + sd + ' ms'] : sel.mode === 'choice' ? ['Red taps', mistakes] : ['Slowest', ms(slow)], [M.name + ' best', ms(bests[sel.mode])]],
          button: 'Play again', onAction: () => { setup(); trial(); },
          secondary: 'Change mode', onSecondary: setup
        });
      }
      function press(t) {
        if (t < lock || state === 'done') return;
        if (state === 'go') hit(t);
        else if (state === 'wait') early();
        else if (state === 'red') wrong();
        else trial();
      }
      const stamp = e => { const now = performance.now(), t = e.timeStamp; return t > now - 1000 && t <= now + 1 ? t : now; };

      pad.addEventListener('pointerdown', e => {
        if (e.button) return;
        e.preventDefault();
        press(stamp(e));
      });
      api.on(window, 'keydown', e => {
        if (e.repeat) return;
        if (!(e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter')) return;
        if (e.target.matches && e.target.matches('button, a, input, textarea, select')) return;
        e.preventDefault(); press(stamp(e));
      });
      api.on(document, 'visibilitychange', () => {
        if (!document.hidden || !(state === 'wait' || state === 'go' || state === 'red')) return;
        state = 'paused';
        show('idle', label(), 'Paused', 'Tap or press Space to carry on.');
      });
      let tick = performance.now();
      api.loop(() => {
        const now = performance.now(), gap = now - tick;
        tick = now;
        if (gap > 400 && (state === 'wait' || state === 'go' || state === 'red')) {
          state = 'paused'; lock = now + 300;
          show('idle', label(), 'Paused', 'Tap or press Space to carry on.');
          return;
        }
        if (state === 'wait') { if (performance.now() >= goTime) present(); }
        else if (state === 'red' && performance.now() >= redEnd) { reds++; api.sfx('good'); trial('Nice hold! Now wait for green…'); }
      });

      const intro = () => {
        api.overlay({
          kicker: 'Reflex', title: 'Reaction',
          text: 'Wait for the light to turn green, then click, tap or press Space as fast as you can. Switch between Classic, Endurance and Choice above the pad.',
          button: 'Play', onAction: () => { setup(); trial(); }
        });
      };
      setup();
      intro();
    }
  });
})();

