
(() => {
  'use strict';

  const DIRS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
  const STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const mods = e => e.ctrlKey || e.metaKey || e.altKey;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const pos = (i, n) => `calc(${i % n} * (100% + var(--g))) calc(${Math.floor(i / n)} * (100% + var(--g)))`;
  const ICON = inner => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const seg = (k, opts, cur) => `<div class="seg" data-k="${k}" role="radiogroup">${opts.map(([v, t]) => `<button type="button" role="radio" data-v="${v}" aria-checked="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
  const segCss = p => `
${p} .seg{display:inline-flex;padding:4px;gap:2px;border-radius:999px;background:var(--sunk);box-shadow:inset 0 1px 2px rgba(31,29,43,.08)}
${p} .seg button{border:0;background:none;padding:8px 13px;border-radius:999px;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap;transition:background .2s,color .2s,box-shadow .2s}
${p} .seg button:hover{color:var(--ink)}
${p} .seg button[aria-checked="true"]{background:#fff;color:var(--accent);box-shadow:0 1px 2px rgba(31,29,43,.08),0 4px 10px -4px rgba(31,29,43,.3)}
@media (pointer:coarse){${p} .seg button{min-height:40px}${p} .g-btn.sm{height:42px}}`;
  function bindSeg(wrap, fn) {
    wrap.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    wrap.addEventListener('click', e => {
      const b = e.target.closest('.seg button');
      if (!b || b.getAttribute('aria-checked') === 'true') return;
      b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
      fn(b.parentNode.dataset.k, b.dataset.v);
    });
  }
  const nbCache = {};
  function nbOf(R, K) {
    const key = R + 'x' + K;
    if (nbCache[key]) return nbCache[key];
    return (nbCache[key] = Array.from({ length: R * K }, (_, i) => {
      const r = Math.floor(i / K), c = i % K, out = [];
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if ((dr || dc) && rr >= 0 && rr < R && cc >= 0 && cc < K) out.push(rr * K + cc);
      }
      return out;
    }));
  }
  const NB = nbOf(12, 12);

  const isSolved = b => b.every((v, i) => v === (i + 1) % b.length);
  const adj = (g, n) => [g - n, g + n, g % n ? g - 1 : -1, g % n < n - 1 ? g + 1 : -1].filter(j => j >= 0 && j < n * n);
  function shuffle15(rnd = Math.random, n = 4) {
    const b = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
    let g = n * n - 1, last = -1;
    for (let k = 0; k < n * n * 14 || isSolved(b); k++) {
      const opts = adj(g, n).filter(j => j !== last), j = opts[Math.floor(rnd() * opts.length)];
      b[g] = b[j]; b[j] = 0; last = g; g = j;
    }
    return b;
  }
  function slideAt(b, i, n = Math.round(Math.sqrt(b.length))) {
    const g = b.indexOf(0);
    const step = i === g ? 0 : Math.floor(i / n) === Math.floor(g / n) ? Math.sign(i - g) : i % n === g % n ? n * Math.sign(i - g) : 0;
    if (!step) return 0;
    let k = 0;
    for (let p = g; p !== i; p += step) { b[p] = b[p + step]; b[p + step] = 0; k++; }
    return k;
  }
  const movesFmt = v => v + ' moves';
  const rr = (a, b) => a + Math.random() * (b - a);
  const cloud = (x, y, s) => `<g fill="#fff" opacity=".92" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="44" ry="17"/><ellipse cx="-14" cy="-12" rx="20" ry="16"/><ellipse cx="12" cy="-16" rx="24" ry="20"/></g>`;
  const grad = (id, a, b, x2 = 0) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const SCENES = [
    () => {
      const sx = rr(240, 330), hx = rr(60, 150);
      let fl = '';
      for (let i = 0; i < 26; i++) fl += `<circle cx="${rr(0, 400) | 0}" cy="${rr(352, 396) | 0}" r="${rr(4, 7) | 0}" fill="${['#ff6b9a', '#ffd43b', '#fff', '#b197fc', '#ff922b'][i % 5]}"/>`;
      return `<defs>${grad('s', '#3fa9ff', '#ffe1f0', 1)}</defs><rect width="400" height="400" fill="url(#s)"/><g fill="none" stroke-width="13" opacity=".75">${['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#9775fa'].map((c, i) => `<path d="M${-10 + i * 13} 300a${150 - i * 13} ${150 - i * 13} 0 0 1 ${300 - i * 26} 0" stroke="${c}"/>`).join('')}</g><path d="M200 60q9-9 18 0q9-9 18 0M150 110q7-7 14 0q7-7 14 0" stroke="#3b3f4f" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="${sx}" cy="92" r="72" fill="#fff6c2" opacity=".55"/><circle cx="${sx}" cy="92" r="46" fill="#ffd43b"/>${cloud(rr(60, 120), 80, 1)}${cloud(rr(170, 220), 150, .7)}<path d="M0 238Q90 168 190 222T400 196V400H0Z" fill="#a3e15d"/><path d="M0 288Q130 222 250 276T400 266V400H0Z" fill="#5cc15a"/><path d="M0 344Q150 298 280 338T400 328V400H0Z" fill="#2f9e44"/><rect x="${hx}" y="246" width="62" height="46" rx="3" fill="#fff4e0"/><path d="M${hx - 8} 250 ${hx + 31} 214 ${hx + 70} 250Z" fill="#e5383b"/><rect x="${hx + 24}" y="266" width="15" height="26" fill="#8d5524"/><rect x="${hx + 6}" y="258" width="12" height="12" fill="#74c0fc"/><rect x="${hx + 200}" y="258" width="9" height="34" fill="#7a4a1f"/><circle cx="${hx + 204}" cy="246" r="24" fill="#2b8a3e"/><circle cx="${hx + 194}" cy="240" r="10" fill="#40c057" opacity=".8"/>${fl}`;
    },
    () => {
      const bx = rr(70, 170);
      return `<defs>${grad('s', '#ff4f9a', '#ffd08a', 1)}${grad('w', '#3aa6ee', '#0b4f8a')}</defs><rect width="400" height="400" fill="url(#s)"/>${(() => { const sx = rr(170, 240); let r = ""; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = a + .16; r += `<path d="M${sx} 232L${sx + Math.cos(a) * 420} ${232 + Math.sin(a) * 420}L${sx + Math.cos(b) * 420} ${232 + Math.sin(b) * 420}Z" fill="#fff" opacity=".16"/>`; } return r + `<circle cx="${sx}" cy="232" r="92" fill="#fff3b8" opacity=".45"/><circle cx="${sx}" cy="232" r="74" fill="#fff0a0"/>`; })()}${cloud(60, 70, .7)}${cloud(330, 170, .6)}<circle cx="310" cy="70" r="3" fill="#fff"/><path d="M250 100q10-10 20 0q10-10 20 0M300 140q8-8 16 0q8-8 16 0" stroke="#7a2e5a" stroke-width="4" fill="none" stroke-linecap="round"/><rect y="228" width="400" height="172" fill="url(#w)"/><g fill="#ffe8a3" opacity=".7"><rect x="150" y="246" width="110" height="6" rx="3"/><rect x="170" y="266" width="70" height="6" rx="3"/><rect x="186" y="286" width="40" height="5" rx="2.5"/></g><g stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"><path d="M30 320q15-10 30 0t30 0M260 350q15-10 30 0t30 0M120 375q15-10 30 0t30 0"/></g><path d="M${bx} 300h120l-20 30h-82Z" fill="#d9480f"/><rect x="${bx}" y="296" width="120" height="7" rx="3" fill="#a33a0b"/><path d="M${bx + 62} 194v104" stroke="#5a3214" stroke-width="5"/><path d="M${bx + 67} 200 ${bx + 67} 290 ${bx + 128} 290Z" fill="#fff"/><path d="M${bx + 57} 212 ${bx + 57} 290 ${bx + 10} 290Z" fill="#ffd43b"/><ellipse cx="335" cy="250" rx="58" ry="14" fill="#f2c27b"/><path d="M335 248q-6-48 10-78" stroke="#7a4a1f" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#2f9e44"><path d="M345 170q-34-14-52 6q26-6 52-6Z"/><path d="M345 170q30-20 52 0q-28-6-52 0Z"/><path d="M345 170q-10-30 6-44q0 22-6 44Z"/></g>`;
    },
    () => {
      const cols = ['#ff6b6b', '#ffd43b', '#4dabf7', '#b197fc', '#38d9a9', '#ff922b'];
      let bl = '';
      [[90, 120, 46], [250, 90, 40], [330, 220, 34], [160, 250, 38], [60, 300, 26]].forEach(([x, y, r], i) => {
        const c = cols[(i + (Math.random() * 6 | 0)) % 6];
        x += rr(-18, 18); y += rr(-14, 14);
        bl += `<path d="M${x - r * .5} ${y + r * .95}L${x - r * .22} ${y + r * 1.55}M${x + r * .5} ${y + r * .95}L${x + r * .22} ${y + r * 1.55}" stroke="#6b4a2a" stroke-width="2.5"/><rect x="${x - r * .26}" y="${y + r * 1.5}" width="${r * .52}" height="${r * .38}" rx="3" fill="#a0522d"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="${r * .42}" ry="${r * 1.12}" fill="#fff" opacity=".35"/><ellipse cx="${x - r * .45}" cy="${y - r * .45}" rx="${r * .18}" ry="${r * .3}" fill="#fff" opacity=".6"/>`;
      });
      return `<defs>${grad('s', '#74d3ff', '#fde8ff')}</defs><rect width="400" height="400" fill="url(#s)"/>${cloud(300, 300, 1.1)}${cloud(80, 200, .8)}${cloud(200, 40, .9)}<path d="M0 360Q100 330 200 352T400 342V400H0Z" fill="#69db7c"/>${bl}`;
    },
    () => {
      let stars = '';
      for (let i = 0; i < 46; i++) stars += `<circle cx="${rr(0, 400) | 0}" cy="${rr(0, 400) | 0}" r="${rr(1, 3).toFixed(1)}" fill="#fff" opacity="${rr(.4, 1).toFixed(2)}"/>`;
      const px = rr(90, 150);
      return `<defs>${grad('s', '#1a1446', '#4b2a86')}</defs><rect width="400" height="400" fill="url(#s)"/>${stars}<circle cx="305" cy="92" r="46" fill="#fff3c4"/><circle cx="290" cy="80" r="9" fill="#f1dc9a"/><circle cx="318" cy="108" r="12" fill="#f1dc9a"/><circle cx="${px}" cy="262" r="66" fill="#ff8fab"/><path d="M${px - 66} 262a66 66 0 0 0 132 0" fill="#e0607e" opacity=".55"/><rect x="${px - 64}" y="240" width="128" height="10" fill="#ffd6e0" opacity=".6"/><ellipse cx="${px}" cy="262" rx="112" ry="22" fill="none" stroke="#ffd166" stroke-width="9" transform="rotate(-14 ${px} 262)"/><g transform="translate(${rr(250, 300)} 250) rotate(28)"><path d="M0-56q22 24 22 62h-44q0-38 22-62Z" fill="#f1f3f5"/><circle cy="-8" r="9" fill="#4dabf7" stroke="#495057" stroke-width="3"/><path d="M-22 6l-14 22h14zM22 6l14 22h-14z" fill="#e5383b"/><path d="M-12 10q12 44 24 0Z" fill="#ffa94d"/></g>`;
    }
  ];
  const picture = () => 'url("data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${SCENES[Math.random() * SCENES.length | 0]()}</svg>`) + '")';

  Ameplay.register({
    id: 'slide',
    title: 'Slide 15',
    category: 'Puzzle',
    better: 'low',
    format: movesFmt,
    width: 600,
    blurb: 'Slide the tiles back into order in the fewest moves.',
    help: 'Tap a tile in line with the gap · <kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> slide a tile into the gap · numbers or picture mode',
    icon: ICON('<rect x="7" y="7" width="14" height="14" rx="3.5"/><rect x="25" y="7" width="14" height="14" rx="3.5"/><rect x="43" y="7" width="14" height="14" rx="3.5"/><rect x="7" y="25" width="14" height="14" rx="3.5"/><rect x="25" y="25" width="14" height="14" rx="3.5"/><rect x="43" y="25" width="14" height="14" rx="3.5"/><rect x="7" y="43" width="14" height="14" rx="3.5"/><rect x="25" y="43" width="14" height="14" rx="3.5" fill="currentColor" opacity=".3"/><path d="M45 50h8M50 47l3 3-3 3"/>'),
    css: segCss('.gm-slide') + `
.am-gamebox.fs .gm-slide.g-root{background:var(--sunk)}
.gm-slide{gap:14px}
.gm-slide .opts{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.gm-slide .g-hud{gap:6px 30px}
.gm-slide .board{position:relative;width:min(440px,100%);aspect-ratio:1;border-radius:22px;background:linear-gradient(150deg,#73304d,#4a1d33);box-shadow:inset 0 3px 0 rgba(255,255,255,.14),inset 0 -5px 0 rgba(0,0,0,.28),inset 0 0 0 calc(var(--g) * .5) rgba(0,0,0,.12),0 18px 34px -16px rgba(74,29,51,.75);container-type:inline-size;touch-action:none;--g:calc(8cqw / var(--n))}
.gm-slide .t{position:absolute;left:var(--g);top:var(--g);width:calc((100% - (var(--n) + 1) * var(--g)) / var(--n));aspect-ratio:1;display:grid;place-items:center;border-radius:calc(9cqw / var(--n));background:radial-gradient(130% 80% at 28% 10%,rgba(255,255,255,.6),rgba(255,255,255,0) 50%),repeating-linear-gradient(100deg,rgba(150,85,30,0) 0 7px,rgba(150,85,30,.13) 7px 8px,rgba(150,85,30,0) 8px 17px),linear-gradient(160deg,#ffe3b3,#f2b56b 58%,#d9914a);box-shadow:inset 0 2px 0 rgba(255,255,255,.75),inset 0 calc(-3.6cqw / var(--n)) 0 rgba(120,55,15,.38),0 calc(2.4cqw / var(--n)) calc(4cqw / var(--n)) rgba(30,5,15,.55);color:#6b3415;cursor:pointer;transition:translate .11s ease-out}
.gm-slide .t .n{font:900 calc(34cqw / var(--n))/1 var(--sans);font-variant-numeric:tabular-nums;letter-spacing:-.03em;text-shadow:0 1px 0 rgba(255,255,255,.6),0 -1px 0 rgba(90,40,10,.25)}
.gm-slide .t::after{content:"";position:absolute;bottom:10%;left:50%;width:16%;height:5%;margin-left:-8%;border-radius:9px;background:#22b07d;box-shadow:0 0 6px rgba(34,176,125,.7);opacity:0;transition:opacity .2s}
.gm-slide .t.ok::after{opacity:1}
.gm-slide .board.pic .t{background:radial-gradient(130% 80% at 28% 10%,rgba(255,255,255,.35),rgba(255,255,255,0) 45%),var(--pic);background-size:100% 100%,calc(var(--n) * 100%) calc(var(--n) * 100%);background-position:0 0,var(--bp);box-shadow:inset 0 2px 0 rgba(255,255,255,.55),inset 0 -3px 0 rgba(0,0,0,.22),0 calc(2.4cqw / var(--n)) calc(4cqw / var(--n)) rgba(30,5,15,.55)}
.gm-slide .board.pic .t .n{position:absolute;left:7%;top:7%;min-width:1.7em;padding:.22em .35em;border-radius:999px;background:rgba(31,29,43,.55);color:#fff;font-size:calc(13cqw / var(--n));text-align:center;text-shadow:none}
.gm-slide .board.pic .t::after{display:none}
.gm-slide .t.last{animation:gmsl-in .5s var(--ease) both}
.gm-slide .board.won.pic .t .n{opacity:0;transition:opacity .4s}
@media (hover:hover){.gm-slide .t.can:hover{filter:brightness(1.07)}}
.gm-slide .board.mix .t{transition:translate .5s var(--ease)}
.gm-slide .board.won .t{animation:gmsl-wave .55s var(--ease) var(--w) both}
@keyframes gmsl-wave{40%{scale:1.08}}
@keyframes gmsl-in{0%{opacity:0;scale:.6}100%{opacity:1;scale:1}}
`,
    mount(root, api) {
      const saved = api.load() || {};
      const st = { n: [3, 4, 5].includes(+saved.n) ? +saved.n : 4, pic: !!saved.pic, best: saved.best && typeof saved.best === 'object' ? saved.best : {} };
      const opts = el('div', 'opts', seg('n', [[3, '3×3'], [4, '4×4'], [5, '5×5']], st.n) + seg('pic', [['0', 'Numbers'], ['1', 'Picture']], st.pic ? '1' : '0'));
      const bar = el('div', 'g-hud', '<div class="g-stat"><span class="k">Moves</span><span class="v">0</span></div><div class="g-stat"><span class="k">Time</span><span class="v">0:00</span></div><div class="g-stat"><span class="k">Best</span><span class="v">—</span></div>');
      const board = el('div', 'board');
      root.append(opts, bar, board);
      const [movesEl, timeEl, bestEl] = bar.querySelectorAll('.v');
      let n, els, b, moves = 0, t0 = 0, timer = 0, locked = true, gen = 0, pAt = 0;
      api.interval(() => {
        const now = performance.now();
        if (api.paused) { if (!pAt) pAt = now; return; }
        if (pAt) { if (t0) t0 += now - pAt; pAt = 0; }
      }, 80);

      function place() {
        const g = b.indexOf(0);
        b.forEach((v, i) => {
          if (!v) return;
          const t = els[v];
          t.style.translate = pos(i, n);
          t.classList.toggle('ok', v === i + 1);
          t.classList.toggle('can', Math.floor(i / n) === Math.floor(g / n) || i % n === g % n);
        });
      }
      function tile(v) {
        const t = el('div', 't', `<span class="n">${v}</span>`), h = v - 1;
        t.dataset.v = v;
        t.style.setProperty('--w', ((h % n) + Math.floor(h / n)) * 45 + 'ms');
        t.style.setProperty('--bp', `${(h % n) / (n - 1) * 100}% ${Math.floor(h / n) / (n - 1) * 100}%`);
        return t;
      }
      function reset() {
        clearInterval(timer);
        const g = ++gen;
        n = st.n; moves = t0 = timer = 0; locked = true;
        board.style.setProperty('--n', n);
        board.classList.toggle('pic', st.pic);
        board.classList.remove('won');
        if (st.pic) board.style.setProperty('--pic', picture());
        board.textContent = '';
        els = [null];
        for (let v = 1; v < n * n; v++) els.push(tile(v));
        board.append(...els.slice(1));
        b = Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
        place();
        movesEl.textContent = 0; timeEl.textContent = '0:00'; bestEl.textContent = st.best[n] ? st.best[n] : '—'; api.score(null);
        api.timeout(() => {
          if (g !== gen) return;
          b = shuffle15(Math.random, n); board.classList.add('mix'); place();
          api.timeout(() => { if (g === gen) { board.classList.remove('mix'); locked = false; } }, 520);
        }, 380);
      }
      function finish() {
        locked = true; clearInterval(timer);
        const s = (performance.now() - t0) / 1000;
        timeEl.textContent = clock(s);
        const own = !st.best[n] || moves < st.best[n];
        if (own) { st.best[n] = moves; api.save(st); bestEl.textContent = moves; }
        const nb = api.submit(moves);
        const last = tile(n * n);
        last.classList.add('last'); last.style.translate = pos(n * n - 1, n);
        board.append(last);
        const g = gen;
        api.timeout(() => { if (g === gen) { board.classList.add('won'); api.sfx('win'); } }, 260);
        api.timeout(() => g === gen && api.overlay({
          kicker: own || nb ? 'New best!' : 'Puzzle complete', title: 'Solved',
          stats: [['Moves', moves], ['Time', clock(s)], [n + '×' + n + ' best', movesFmt(st.best[n])]],
          button: 'Play again', onAction: reset
        }), 1500);
      }
      function tryMove(i) {
        if (locked || i < 0) return;
        const k = slideAt(b, i, n);
        if (!k) return;
        if (!t0) {
          t0 = performance.now();
          timer = api.interval(() => { if (!pAt && !api.paused) timeEl.textContent = clock((performance.now() - t0) / 1000); }, 250);
        }
        moves += k; movesEl.textContent = moves; api.score(String(moves)); api.sfx('tick');
        place();
        if (isSolved(b)) finish();
      }

      board.addEventListener('pointerdown', e => {
        if (e.button) return;
        const t = e.target.closest('.t');
        if (t && !t.classList.contains('last')) tryMove(b.indexOf(+t.dataset.v));
      });
      bindSeg(opts, (k, v) => {
        if (k === 'n') st.n = +v; else st.pic = v === '1';
        api.save(st); api.hideOverlay(); api.sfx('tap'); reset();
      });
      api.on(window, 'keydown', e => {
        const d = DIRS[e.code];
        if (!d || mods(e)) return;
        const g = b.indexOf(0), [dx, dy] = STEP[d], r = Math.floor(g / n) - dy, c = g % n - dx;
        if (r >= 0 && r < n && c >= 0 && c < n) tryMove(r * n + c);
      });

      reset();
    }
  });
})();

