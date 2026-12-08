
(() => {
  'use strict';
  const ICON = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">';
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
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
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  const SHAPES = [
    ['Circle', '<circle cx="20" cy="20" r="13" fill="#ef4444"/>'],
    ['Triangle', '<path d="M20 7 33 31H7z" fill="#ff9f1c" stroke="#ff9f1c" stroke-width="3" stroke-linejoin="round"/>'],
    ['Square', '<rect x="8" y="8" width="24" height="24" rx="5" fill="#22c55e"/>'],
    ['Star', '<path d="M20 5.5l4.3 9.2 10 1.1-7.5 6.8 2.1 9.9L20 27.4l-8.9 5.1 2.1-9.9-7.5-6.8 10-1.1z" fill="#facc15" stroke="#eab308" stroke-width="1.5" stroke-linejoin="round"/>'],
    ['Hexagon', '<path d="M20 5l13 7.5v15L20 35 7 27.5v-15z" fill="#3b82f6"/>'],
    ['Heart', '<path d="M20 34S6 25.5 6 15.5A7.5 7.5 0 0 1 20 11a7.5 7.5 0 0 1 14 4.5C34 25.5 20 34 20 34z" fill="#ff4d8d"/>'],
    ['Diamond', '<path d="M20 4 34 20 20 36 6 20z" fill="#a855f7"/>'],
    ['Moon', '<path d="M27 6.5A14 14 0 1 0 33.5 27 11 11 0 0 1 27 6.5z" fill="#6366f1"/>'],
    ['Plus', '<path d="M15 6h10v9h9v10h-9v9H15v-9H6V15h9z" fill="#14b8a6" stroke="#14b8a6" stroke-width="2" stroke-linejoin="round"/>'],
    ['Drop', '<path d="M20 4C20 4 9 17 9 24a11 11 0 0 0 22 0C31 17 20 4 20 4z" fill="#38bdf8"/>'],
    ['Bolt', '<path d="M23 3 8 23h10l-3 14 17-21H21z" fill="#f59e0b" stroke="#f59e0b" stroke-width="1.5" stroke-linejoin="round"/>'],
    ['Flower', '<g fill="#e879f9"><circle cx="20" cy="10.5" r="6.5"/><circle cx="29.5" cy="17.5" r="6.5"/><circle cx="26" cy="28.5" r="6.5"/><circle cx="14" cy="28.5" r="6.5"/><circle cx="10.5" cy="17.5" r="6.5"/></g><circle cx="20" cy="20.5" r="5" fill="#fde047"/>'],
    ['Ring', '<circle cx="20" cy="20" r="11" fill="none" stroke="#84cc16" stroke-width="7"/>'],
    ['Pentagon', '<path d="M20 5 35 16l-5.7 18H10.7L5 16z" fill="#fb7185" stroke="#fb7185" stroke-width="2" stroke-linejoin="round"/>'],
    ['Arrow', '<path d="M20 4 35 19H26v16H14V19H5z" fill="#1d4ed8" stroke="#1d4ed8" stroke-width="2" stroke-linejoin="round"/>'],
    ['Cloud', '<path d="M12 31a7 7 0 0 1-1-13.9A9 9 0 0 1 28.5 14 7.5 7.5 0 0 1 29 31z" fill="#94a3b8"/>'],
    ['Leaf', '<path d="M7 33C7 15 17 7 33 7c0 16-8 26-26 26z" fill="#15803d"/><path d="M9 31 24 16" stroke="#bbf7d0" stroke-width="2" stroke-linecap="round"/>'],
    ['Spade', '<path d="M20 5S6 15 6 22.5a7 7 0 0 0 12 5L16 35h8l-2-7.5a7 7 0 0 0 12-5C34 15 20 5 20 5z" fill="#334155"/>']
  ];
  const SHINE = '<ellipse cx="14" cy="15" rx="2.2" ry="3.6" fill="#fff" opacity=".45" transform="rotate(25 14 15)"/>';
  const FRUIT = [
    ['Apple', '<path d="M20 13c-3-2.5-11-2-11 7 0 8 5 14 8 14 1.5 0 2-1 3-1s1.5 1 3 1c3 0 8-6 8-14 0-9-8-9.5-11-7z" fill="#ef4444"/><path d="M20 13c0-3 1-5 3-7" stroke="#7c4a1e" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M22 9c2-3 6-3 7-2-1 3-5 3-7 2z" fill="#22c55e"/>' + SHINE],
    ['Cherries', '<path d="M14 26C16 16 20 10 26 6M27 25C25 16 25 11 26 6" stroke="#4d7c0f" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="13" cy="28" r="7" fill="#dc2626"/><circle cx="27.5" cy="27" r="7" fill="#e11d48"/><circle cx="11" cy="26" r="1.8" fill="#fff" opacity=".6"/><circle cx="25.5" cy="25" r="1.8" fill="#fff" opacity=".6"/><path d="M26 6c3-1 6 0 7 2-3 1-5 0-7-2z" fill="#22c55e"/>'],
    ['Banana', '<path d="M9 9c1 14 9 21 25 19-2 3-6 5-11 5C12 33 5 23 6 10z" fill="#facc15" stroke="#eab308" stroke-width="1.5" stroke-linejoin="round"/><path d="M6.5 10 6 6.5l3.5 2z" fill="#78350f"/>'],
    ['Grapes', '<path d="M20 9c0-2 1-4 3-5" stroke="#65a30d" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M21 8c3-2 7-1 8 1-3 2-6 1-8-1z" fill="#22c55e"/><g fill="#8b5cf6"><circle cx="14" cy="14" r="5"/><circle cx="25" cy="14" r="5"/><circle cx="19.5" cy="21" r="5"/><circle cx="29.5" cy="21" r="4.5"/><circle cx="9.5" cy="21" r="4.5"/><circle cx="14.5" cy="28" r="5"/><circle cx="24.5" cy="28" r="5"/><circle cx="19.5" cy="34" r="4.5"/></g><g fill="#c4b5fd"><circle cx="12.5" cy="12.5" r="1.4"/><circle cx="18" cy="19.5" r="1.4"/><circle cx="13" cy="26.5" r="1.4"/></g>'],
    ['Lemon', '<ellipse cx="20" cy="20" rx="14" ry="10.5" fill="#fde047" stroke="#eab308" stroke-width="1.5" transform="rotate(-25 20 20)"/><path d="M6.5 27 5 29.5M33.5 13 35 10.5" stroke="#eab308" stroke-width="3" stroke-linecap="round"/><ellipse cx="15" cy="17" rx="4" ry="2" fill="#fff" opacity=".55" transform="rotate(-25 15 17)"/>'],
    ['Orange', '<circle cx="20" cy="22" r="13" fill="#fb923c"/><path d="M20 9c3-3 7-3 9-1-3 3-6 3-9 1z" fill="#16a34a"/><g fill="#ea580c"><circle cx="16" cy="21" r="1"/><circle cx="25" cy="25" r="1"/><circle cx="20" cy="29" r="1"/><circle cx="27" cy="18" r="1"/></g>' + SHINE],
    ['Pear', '<path d="M20 9c-3 0-4 3-4 6 0 3-6 6-6 12a10 10 0 0 0 20 0c0-6-6-9-6-12 0-3-1-6-4-6z" fill="#a3e635"/><path d="M20 9V4.5" stroke="#78350f" stroke-width="2" stroke-linecap="round"/><path d="M21 7c2-2 5-2 6 0-2 2-4 1-6 0z" fill="#16a34a"/><ellipse cx="15" cy="26" rx="2" ry="3.5" fill="#fff" opacity=".45"/>'],
    ['Strawberry', '<path d="M8 15c0-3 5-4 12-4s12 1 12 4c0 9-7 19-12 20-5-1-12-11-12-20z" fill="#ef4444"/><path d="M11 12l4-5 2 4 3-5 3 5 2-4 4 5c-5 2-13 2-18 0z" fill="#22c55e"/><g fill="#fde68a"><circle cx="14" cy="19" r="1.1"/><circle cx="20" cy="18" r="1.1"/><circle cx="26" cy="19" r="1.1"/><circle cx="17" cy="25" r="1.1"/><circle cx="23" cy="25" r="1.1"/><circle cx="20" cy="31" r="1.1"/></g>'],
    ['Watermelon', '<path d="M4 12a16 16 0 0 0 32 0z" fill="#22c55e"/><path d="M7.5 12a12.5 12.5 0 0 0 25 0z" fill="#f43f5e"/><g fill="#1f2937"><ellipse cx="14" cy="17" rx="1" ry="1.7"/><ellipse cx="20" cy="20" rx="1" ry="1.7"/><ellipse cx="26" cy="17" rx="1" ry="1.7"/><ellipse cx="17" cy="23" rx="1" ry="1.7"/><ellipse cx="23" cy="23" rx="1" ry="1.7"/></g>'],
    ['Pineapple', '<path d="M20 15l-6-9 5 3 1-6 1 6 5-3z" fill="#16a34a"/><ellipse cx="20" cy="26" rx="9" ry="11" fill="#f59e0b"/><path d="M13 20l13 12M27 20 14 32M12 26l7 8M28 26l-7 8M13 18l3 1M27 18l-3 1" stroke="#b45309" stroke-width="1.3" opacity=".75"/>'],
    ['Carrot', '<path d="M26 12c3 3 3 5 1 7L10 34c-1.5 1-3-.5-2-2L22 13c2-2 4-2 4-1z" fill="#fb923c"/><path d="M25 13l5-7M27 15l7-3M24 12l1-8" stroke="#16a34a" stroke-width="2.6" stroke-linecap="round"/><path d="M14 27l3 1M18 22l3 1" stroke="#c2410c" stroke-width="1.4" stroke-linecap="round"/>'],
    ['Mushroom', '<path d="M5 21a15 13 0 0 1 30 0z" fill="#ef4444"/><rect x="15" y="21" width="10" height="13" rx="4" fill="#fef3c7" stroke="#e7d7b1"/><g fill="#fff"><circle cx="13" cy="16" r="2.5"/><circle cx="22" cy="12" r="2"/><circle cx="28" cy="17" r="2.2"/></g>'],
    ['Ice cream', '<path d="M12 21h16l-8 16z" fill="#f59e0b"/><path d="M14 24h12M16 28h8M18 32h4" stroke="#b45309" stroke-width="1"/><circle cx="20" cy="15" r="8.5" fill="#f9a8d4"/><circle cx="13.5" cy="19" r="4" fill="#f9a8d4"/><circle cx="26.5" cy="19" r="4" fill="#f9a8d4"/><circle cx="20" cy="6" r="2.6" fill="#dc2626"/>'],
    ['Donut', '<circle cx="20" cy="20" r="14" fill="#d97706"/><path d="M8 18a12 12 0 0 1 24 0c0 3-2 2-3 4s-3 1-4 3-4 0-5 1-3 0-4-1-3 0-4-2-4-2-4-5z" fill="#f472b6"/><circle cx="20" cy="20" r="4.6" fill="#fff" stroke="#b45309" stroke-width="1.2"/><g stroke-width="1.8" stroke-linecap="round"><path d="M13 13l2 1" stroke="#fde047"/><path d="M25 11.5l1 2" stroke="#60a5fa"/><path d="M27.5 19l2-1" stroke="#fff"/><path d="M11.5 20.5l1-2" stroke="#4ade80"/></g>'],
    ['Pizza', '<path d="M20 36 6 9c9-4 19-4 28 0z" fill="#fcd34d"/><path d="M6 9c9-4 19-4 28 0l-1.5 3c-8-3.5-17-3.5-25 0z" fill="#d97706"/><g fill="#dc2626"><circle cx="16" cy="16" r="2.6"/><circle cx="24" cy="17" r="2.4"/><circle cx="20" cy="25" r="2.3"/></g>'],
    ['Candy', '<path d="M12 20 4 13.5v13zM28 20l8-6.5v13z" fill="#a855f7"/><circle cx="20" cy="20" r="9" fill="#f472b6"/><path d="M14.5 14.5c3 2 3 9 0 11M20 11c3 3 3 15 0 18M25.5 14.5c-3 2-3 9 0 11" stroke="#fff" stroke-width="1.8" fill="none" opacity=".8"/>'],
    ['Cookie', '<circle cx="20" cy="20" r="14" fill="#d4a373"/><circle cx="20" cy="20" r="14" fill="none" stroke="#b07d4f" stroke-width="1.5"/><g fill="#5b3a1e"><circle cx="14" cy="15" r="2"/><circle cx="24" cy="13" r="1.7"/><circle cx="26" cy="23" r="2.2"/><circle cx="16" cy="25" r="1.8"/><circle cx="20.5" cy="19" r="1.4"/></g>'],
    ['Avocado', '<path d="M20 4c-6 0-8 8-10 14-3 8 2 18 10 18s13-10 10-18C28 12 26 4 20 4z" fill="#3f6212"/><path d="M20 7c-4 0-6 6-7.5 12-2.5 7 1.5 14 7.5 14s10-7 7.5-14C26 13 24 7 20 7z" fill="#bef264"/><circle cx="20" cy="24" r="5.5" fill="#92400e"/><circle cx="18.5" cy="22.5" r="1.5" fill="#fff" opacity=".4"/>']
  ];
  const LCOL = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#0ea5e9', '#3b82f6', '#6366f1', '#a855f7', '#ec4899'];
  const LETTERS = 'ABCDEFGHJKMNPRSTWZ'.split('').map((c, i) => [c, `<circle cx="20" cy="20" r="16" fill="${LCOL[i % LCOL.length]}"/><path d="M8 15a13 13 0 0 1 20-9" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".45"/><text x="20" y="27.5" text-anchor="middle" font-family="Nunito, Arial Rounded MT Bold, Arial, sans-serif" font-weight="900" font-size="21" fill="#fff">${c}</text>`]);
  const THEMES = { shapes: [SHAPES, '#8b7bff', '#5b44e0', '#4532b8'], fruit: [FRUIT, '#ff8a7a', '#ef4a6a', '#c3304f'], letters: [LETTERS, '#38d6c4', '#13a596', '#0d7e73'] };
  const PSIZE = { '4x4': [4, 4], '5x4': [5, 4], '6x6': [6, 6] };

  Ameplay.register({
    id: 'pairs',
    title: 'Pairs',
    category: 'Memory',
    blurb: 'Flip two cards at a time and match every pair.',
    help: 'Tap two cards to flip them · <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> and <kbd>Enter</kbd> to play by keyboard · grid size and theme on the start screen',
    better: 'low',
    format: v => v + ' moves',
    width: 640,
    icon: ICON + '<rect x="8" y="13" width="22" height="31" rx="4" transform="rotate(-7 19 28.5)"/><rect x="34" y="20" width="22" height="31" rx="4" transform="rotate(7 45 35.5)"/><circle cx="19" cy="28.5" r="5"/><circle cx="45" cy="35.5" r="5"/></svg>',
    css: pickCss('pairs') + `
.am-gamebox.fs .gm-pairs.g-root{background:var(--sunk)}
.gm-pairs{gap:14px}
.gm-pairs .board{touch-action:none;display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));gap:clamp(6px,1.6vw,12px);width:min(var(--mw),100%,calc((100dvh - 360px) * var(--cols) / var(--rows) * .8))}
.gm-pairs .pcard{position:relative;display:block;width:100%;aspect-ratio:4/5;padding:0;border:0;border-radius:14%/11%;background:none;cursor:pointer;perspective:700px;transition:transform .3s var(--ease);animation:gm-pairs-in .5s var(--ease) var(--d,0ms) backwards}
.gm-pairs .board.lock .pcard{cursor:default}
.gm-pairs .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .3s cubic-bezier(.3,.7,.3,1)}
.gm-pairs .up .in{transform:rotateY(180deg)}
.gm-pairs .back,.gm-pairs .face{position:absolute;inset:0;display:grid;place-items:center;border-radius:14%/11%;-webkit-backface-visibility:hidden;backface-visibility:hidden}
.gm-pairs .back{background:radial-gradient(circle at 28% 16%,rgba(255,255,255,.32),rgba(255,255,255,0) 42%),repeating-linear-gradient(45deg,rgba(255,255,255,.1) 0 4px,rgba(255,255,255,0) 4px 9px),linear-gradient(150deg,var(--b1),var(--b2));box-shadow:inset 0 0 0 3px rgba(255,255,255,.92),inset 0 0 0 6px var(--b2),0 4px 0 var(--b3),0 9px 14px -8px rgba(31,29,43,.45)}
.gm-pairs .back::after{content:"";width:30%;aspect-ratio:1;rotate:45deg;border-radius:22%;background:linear-gradient(135deg,#fff,rgba(255,255,255,.55));box-shadow:0 0 0 4px rgba(255,255,255,.22),0 3px 0 rgba(0,0,0,.15)}
.gm-pairs .face{transform:rotateY(180deg);background:linear-gradient(#fff,#f5f3fb);box-shadow:inset 0 0 0 2px #ebe7f5,0 4px 0 #dcd5ec,0 9px 14px -8px rgba(31,29,43,.35)}
.gm-pairs .face svg{width:68%;height:68%;filter:drop-shadow(0 2px 0 rgba(31,29,43,.14))}
.gm-pairs .pcard.done{transform:scale(.94);cursor:default}
.gm-pairs .done .face{box-shadow:inset 0 0 0 3px #22b07d,0 4px 0 #1b8e64,0 0 20px rgba(34,176,125,.45)}
.gm-pairs .pcard.done .face svg{animation:gm-pairs-yay .5s var(--spring)}
@media (hover:hover){.gm-pairs .pcard:not(.up):not(.done):hover{transform:translateY(-3px)}}
.gm-pairs .pcard:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
@keyframes gm-pairs-in{from{opacity:0;transform:translateY(10px) scale(.94)}}
@keyframes gm-pairs-yay{40%{transform:scale(1.25) rotate(-8deg)}}`,
    mount(root, api) {
      const saved = api.load() || {};
      const cfg = { size: PSIZE[saved.size] ? saved.size : '4x4', theme: THEMES[saved.theme] ? saved.theme : 'shapes', best: saved.best && typeof saved.best === 'object' ? saved.best : {} };
      root.innerHTML = '<div class="g-hud"><div class="g-stat"><span class="k">Moves</span><span class="v">0</span></div><div class="g-stat"><span class="k">Time</span><span class="v">0:00</span></div><div class="g-stat"><span class="k">Pairs</span><span class="v">0/8</span></div></div><div class="board"></div><span class="chip"></span>';
      const [mEl, tEl, pEl] = root.querySelectorAll('.v'), board = root.querySelector('.board'), chip = root.querySelector('.chip'), T = timers(api);
      let cards = [], first = null, pending = null, moves = 0, found = 0, total = 8, cols = 4, locked = true, running = false, t0 = 0, secs = 0, peeking = false, pAt = 0;
      const hud = () => { mEl.textContent = moves; pEl.textContent = found + '/' + total; };
      const wave = i => (Math.floor(i / cols) + i % cols) * 60;
      const flip = (c, up) => { c.up = up; c.el.classList.toggle('up', up); c.el.setAttribute('aria-label', up ? c.name : 'Hidden card'); };
      const opts = () => pick('pairs', [['size', 'Grid', [['4x4', '4×4'], ['5x4', '5×4'], ['6x6', '6×6']]], ['theme', 'Theme', [['shapes', 'Shapes'], ['fruit', 'Fruit'], ['letters', 'Letters']]]], cfg);
      api.interval(() => { if (running) { secs = (performance.now() - t0) / 1000; tEl.textContent = clock(secs); } }, 200);

      function deal(peek) {
        T.clear();
        if (pending) clearTimeout(pending.id);
        const [c, r] = PSIZE[cfg.size], [set, b1, b2, b3] = THEMES[cfg.theme];
        cols = c; total = c * r / 2;
        first = pending = null; moves = found = secs = 0; running = false; locked = true; peeking = !!peek;
        tEl.textContent = '0:00'; hud(); api.score('—');
        board.style.cssText = `--cols:${c};--rows:${r};--mw:${c === 6 ? 560 : c === 5 ? 540 : 470}px;--b1:${b1};--b2:${b2};--b3:${b3}`;
        const best = cfg.best[cfg.size];
        chip.textContent = `${cfg.size.replace('x', '×')} · ${cfg.theme}${best ? ' · best ' + best : ''}`;
        board.textContent = '';
        const syms = shuffle(set.slice()).slice(0, total);
        cards = shuffle([...syms, ...syms]).map((s, i) => {
          const el = document.createElement('button');
          el.type = 'button'; el.className = 'pcard'; el.style.setProperty('--d', wave(i) * .6 + 'ms');
          el.innerHTML = `<span class="in"><span class="back"></span><span class="face"><svg viewBox="0 0 40 40" aria-hidden="true">${s[1]}</svg></span></span>`;
          const card = { el, s, name: s[0], i, up: false, done: false };
          el.setAttribute('aria-label', 'Hidden card');
          tap(el, () => pickCard(card));
          board.append(el);
          return card;
        });
        board.classList.add('lock');
        if (!peek) return;
        const last = wave(cards.length - 1), hide = 600 + last + 450 + 1200 + Math.max(0, total - 8) * 70;
        T.later(() => cards.forEach(c => T.later(() => flip(c, true), wave(c.i))), 600);
        T.later(() => cards.forEach(c => T.later(() => flip(c, false), wave(c.i))), hide);
        T.later(() => { locked = false; peeking = false; board.classList.remove('lock'); }, hide + last);
      }

      function resolve() {
        if (!pending) return;
        clearTimeout(pending.id); flip(pending.a, false); flip(pending.b, false); pending = null;
      }

      function pickCard(c) {
        if (locked || c.done) return;
        if (pending) { const own = c === pending.a || c === pending.b; resolve(); if (own) return; }
        if (c.up) return;
        if (!running) { running = true; t0 = performance.now(); }
        flip(c, true); api.sfx('tap');
        if (!first) { first = c; return; }
        const a = first;
        first = null; moves++; api.score(moves);
        if (a.s === c.s) {
          a.done = c.done = true; found++;
          T.later(() => { a.el.classList.add('done'); c.el.classList.add('done'); api.sfx('good'); }, 260);
          if (found === total) {
            running = false; locked = true; secs = (performance.now() - t0) / 1000; tEl.textContent = clock(secs);
            T.later(win, 1100);
          }
        } else pending = { a, b: c, id: api.timeout(resolve, 750) };
        hud();
      }

      function win() {
        const pb = cfg.best[cfg.size], own = !pb || moves < pb;
        if (own) { cfg.best[cfg.size] = moves; api.save(cfg); }
        const best = api.submit(moves);
        api.sfx('win');
        api.overlay({ kicker: own || best ? 'New best!' : 'Cleared', title: 'All pairs found', text: opts(), stats: [['Moves', moves], ['Time', clock(secs)], [cfg.size.replace('x', '×') + ' best', cfg.best[cfg.size]]], button: 'Play again', onAction: () => deal(true) });
      }

      bindPick(api, root, 'pairs', cfg, () => { if (locked && !running) deal(false); });
      api.on(window, 'keydown', e => {
        const i = cards.findIndex(c => c.el === document.activeElement);
        const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
        if (d) {
          e.preventDefault();
          const n = i < 0 ? 0 : i + d;
          if (n >= 0 && n < cards.length) cards[n].el.focus();
        } else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) {
          e.preventDefault();
          cards[i].el._pd = true;
          if (!e.repeat) pickCard(cards[i]);
        }
      });

      onPause(api, () => { pAt = performance.now(); }, () => { if (running) t0 += performance.now() - pAt; if (peeking) deal(true); });
      deal(false);
      api.overlay({ kicker: 'Memory', title: 'Pairs', text: 'Every card is revealed for a moment. Then flip two at a time and find all the pairs in as few moves as you can.' + opts(), button: 'Play', onAction: () => deal(true) });
    }
  });
})();

