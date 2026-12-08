
(() => {
  'use strict';

  const DIRS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
  const STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const mods = e => e.ctrlKey || e.metaKey || e.altKey;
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

  function swipe(target, fn) {
    let sx = 0, sy = 0, id = null;
    target.style.touchAction = 'none';
    target.addEventListener('pointerdown', e => { id = e.pointerId; sx = e.clientX; sy = e.clientY; });
    target.addEventListener('pointermove', e => {
      if (id !== e.pointerId) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      id = null;
      fn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
    const end = e => { if (id === e.pointerId) id = null; };
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  }

  const SIZES = [3, 4, 5, 6], TARGET = { 3: 512, 4: 2048, 5: 4096, 6: 8192 };
  const LINES = {};
  function lines(n) {
    if (LINES[n]) return LINES[n];
    const L = { left: [], right: [], up: [], down: [] };
    for (let a = 0; a < n; a++) {
      const row = [], col = [];
      for (let b = 0; b < n; b++) { row.push(a * n + b); col.push(b * n + a); }
      L.left.push(row); L.right.push([...row].reverse()); L.up.push(col); L.down.push([...col].reverse());
    }
    return (LINES[n] = L);
  }
  function slide(vals, dir) {
    const n = Math.round(Math.sqrt(vals.length)), out = Array(vals.length).fill(0), ops = [], merged = [];
    let gained = 0;
    for (const line of lines(n)[dir]) {
      let k = -1, canMerge = false;
      for (const i of line) {
        const v = vals[i];
        if (!v) continue;
        if (canMerge && out[line[k]] === v) {
          out[line[k]] = v * 2; gained += v * 2; merged.push(line[k]); canMerge = false;
        } else {
          out[line[++k]] = v; canMerge = true;
        }
        ops.push([i, line[k]]);
      }
    }
    return { vals: out, gained, ops, merged, moved: ops.some(([a, b]) => a !== b) };
  }
  const canMove = v => {
    const n = Math.round(Math.sqrt(v.length));
    return v.some((x, i) => !x || (i % n < n - 1 && x === v[i + 1]) || (i < v.length - n && x === v[i + n]));
  };
  let left2048 = -1e9;
  const validGrid = v => Array.isArray(v) && SIZES.includes(Math.sqrt(v.length)) && v.every(x => x === 0 || (Number.isInteger(x) && x >= 2 && (x & (x - 1)) === 0));
  const TILE = { 2: ['#eee4da', '#776e65'], 4: ['#ede0c8', '#776e65'], 8: ['#f2b179', '#f9f6f2'], 16: ['#f59563', '#f9f6f2'], 32: ['#f67c5f', '#f9f6f2'], 64: ['#f65e3b', '#f9f6f2'], 128: ['#edcf72', '#f9f6f2'], 256: ['#edcc61', '#f9f6f2'], 512: ['#edc850', '#f9f6f2'], 1024: ['#edc53f', '#f9f6f2'], 2048: ['#edc22e', '#f9f6f2'] };

  Ameplay.register({
    id: '2048',
    title: '2048',
    category: 'Puzzle',
    better: 'high',
    width: 640,
    blurb: 'Slide, merge, and build your way to the 2048 tile.',
    help: '<kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> or swipe to slide · <kbd>Z</kbd> undo · pick a board size up top',
    icon: ICON('<rect x="8" y="8" width="21" height="21" rx="5"/><rect x="35" y="8" width="21" height="21" rx="5"/><rect x="8" y="35" width="21" height="21" rx="5" fill="currentColor" opacity=".3"/><rect x="35" y="35" width="21" height="21" rx="5" fill="currentColor"/>'),
    css: segCss('.gm-2048') + `
.gm-2048{gap:14px;background:#faf8ef;border-radius:14px;padding:18px 14px 20px;color:#776e65;font-family:"Clear Sans","Helvetica Neue",Arial,sans-serif}
.gm-2048 .sizes .seg{background:#e9e1d4}
.gm-2048 .sizes .seg button{color:#8f7a66}
.gm-2048 .sizes .seg button[aria-checked="true"]{background:#8f7a66;color:#f9f6f2}
.gm-2048{--bw:min(460px,100%,max(300px,calc(100dvh - var(--goff,250px) - 170px)))}
.gm-2048 .top{width:var(--bw);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.gm-2048 .ttl{margin:0;font:700 clamp(44px,13vw,64px)/1 "Clear Sans","Helvetica Neue",Arial,sans-serif;color:#776e65;letter-spacing:-.02em}
.gm-2048 .row{flex-basis:100%;display:flex;align-items:center;justify-content:space-between;gap:10px}
.gm-2048 .row p{margin:0;font-size:16px;line-height:1.3;color:#776e65}
.gm-2048 .boxes,.gm-2048 .btns{display:flex;gap:6px}
.gm-2048 .box{position:relative;min-width:70px;padding:6px 14px 5px;border-radius:3px;background:#bbada0;color:#fff;text-align:center}
.gm-2048 .box .k{display:block;font:700 12px/1.3 "Clear Sans","Helvetica Neue",Arial,sans-serif;text-transform:uppercase;color:#eee4da}
.gm-2048 .box .v{display:block;font:700 23px/1.1 "Clear Sans","Helvetica Neue",Arial,sans-serif;font-variant-numeric:tabular-nums}
.gm-2048 .btns button{height:40px;padding:0 16px;border:0;border-radius:3px;background:#8f7a66;color:#f9f6f2;font:700 15px/40px "Clear Sans","Helvetica Neue",Arial,sans-serif;cursor:pointer;white-space:nowrap}
.gm-2048 .btns button:disabled{opacity:.45;cursor:default}
.gm-2048 .plus{position:absolute;right:30px;top:6px;font:700 22px/1 "Clear Sans","Helvetica Neue",Arial,sans-serif;color:rgba(119,110,101,.9);pointer-events:none;animation:gm2048-plus .6s ease-in both;z-index:3}
@keyframes gm2048-plus{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-50px)}}
.gm-2048 .board{position:relative;width:var(--bw);aspect-ratio:1;background:#bbada0;border-radius:6px;container-type:inline-size;--g:calc(12cqw / var(--n))}
.gm-2048 .cells{position:absolute;inset:0;display:grid;grid-template:repeat(var(--n),minmax(0,1fr))/repeat(var(--n),minmax(0,1fr));gap:var(--g);padding:var(--g)}
.gm-2048 .cells i{border-radius:3px;background:rgba(238,228,218,.35)}
.gm-2048 .t{position:absolute;left:var(--g);top:var(--g);z-index:1;width:calc((100% - (var(--n) + 1) * var(--g)) / var(--n));aspect-ratio:1;border-radius:3px;display:grid;place-items:center;background:var(--bg);color:var(--fg);font:700 calc(var(--k) * 44cqw / var(--n))/1 "Clear Sans","Helvetica Neue",Arial,sans-serif;font-variant-numeric:tabular-nums;box-shadow:var(--gl,0 0 0 transparent);transition:translate .1s ease-in-out}
.gm-2048 .t.gone{z-index:0}
.gm-2048 .t.new{animation:gm2048-in .2s ease .1s both}
.gm-2048 .t.pop{z-index:2;animation:gm2048-pop .2s ease .1s both}
.gm-2048 .t.fade{animation:gm2048-fade .22s ease both}
.gm-2048 .board.snap .t{transition:none!important;animation:none!important}
@keyframes gm2048-in{0%{opacity:0;scale:0}100%{opacity:1;scale:1}}
@keyframes gm2048-pop{0%{scale:0}50%{scale:1.2}100%{scale:1}}
@keyframes gm2048-fade{0%{opacity:0}}
.gm-2048 .board.nope{animation:gm2048-nope .22s ease}
@keyframes gm2048-nope{35%{translate:var(--nx) var(--ny)}}
@media (max-width:520px){.gm-2048 .box{min-width:58px;padding:5px 9px 4px}.gm-2048 .box .v{font-size:19px}.gm-2048 .seg button{padding:8px 10px}.gm-2048 .row p{font-size:13px}.gm-2048 .btns button{padding:0 11px;font-size:14px}}
`,
    mount(root, api) {
      let mac = null;
      const mergeTone = v => {
        if (api.muted) return;
        try {
          mac = mac || new (window.AudioContext || window.webkitAudioContext)();
          if (mac.state === 'suspended') mac.resume();
          const lv = Math.log2(v), now = mac.currentTime, f = 220 * Math.pow(2, (lv - 1) / 4), vol = Math.min(.12, .035 + lv * .006);
          for (const [m, d] of [[1, 0], [1.5, .04]]) {
            const o = mac.createOscillator(), g = mac.createGain();
            o.type = lv >= 9 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * m, now + d);
            g.gain.setValueAtTime(.0001, now + d); g.gain.exponentialRampToValueAtTime(vol / m, now + d + .012); g.gain.exponentialRampToValueAtTime(.0001, now + d + .18 + lv * .012);
            o.connect(g).connect(mac.destination); o.start(now + d); o.stop(now + d + .45);
          }
        } catch (e) {}
      };
      const saved = api.load() || {};
      const st = {
        size: SIZES.includes(+saved.size) ? +saved.size : 4,
        best: saved.best && typeof saved.best === 'object' ? saved.best : {},
        g: saved.g && typeof saved.g === 'object' ? saved.g : {}
      };
      if (validGrid(saved.vals) && saved.vals.length === 16 && !st.g[4]) st.g[4] = { vals: saved.vals, score: saved.score, prev: saved.prev, won: saved.won };
      const sizes = el('div', 'sizes', seg('size', SIZES.map(n => [n, n + '×' + n]), st.size));
      const top = el('div', 'top', '<h1 class="ttl">2048</h1><div class="boxes"><div class="box sc"><span class="k">Score</span><span class="v">0</span></div><div class="box bt"><span class="k">Best</span><span class="v">0</span></div></div><div class="row"><p>Join the tiles, get to <b class="tg">2048!</b></p><div class="btns"><button type="button" data-u>Undo</button><button type="button" data-n>New Game</button></div></div>');
      const board = el('div', 'board', '<div class="cells"></div>');
      root.append(top, board, sizes);
      const scBox = top.querySelector('.sc'), scEl = scBox.querySelector('.v'), btEl = top.querySelector('.bt .v');
      const undoBtn = top.querySelector('[data-u]'), newBtn = top.querySelector('[data-n]'), cellsEl = board.firstChild;
      let n = st.size, vals, score, prev, won, over, busy, tiles = [], animEnd = 0;

      function make(v, i, anim) {
        const t = el('div', 't' + (anim ? ' ' + anim : ''), v);
        const [bg, fg] = TILE[v] || ['#3c3a32', '#f9f6f2'], d = String(v).length, gk = { 128: .238, 256: .317, 512: .397, 1024: .476, 2048: .556 }[v];
        t.style.cssText = `--bg:${bg};--fg:${fg};--k:${d < 3 ? 1 : d === 3 ? .82 : d === 4 ? .64 : .55};translate:${pos(i, n)}` + (gk ? `;--gl:0 0 calc(28cqw / var(--n)) calc(9cqw / var(--n)) rgba(243,215,116,${gk}),inset 0 0 0 1px rgba(255,255,255,${(gk * .6).toFixed(3)})` : '');
        board.append(t);
        return t;
      }
      function hud() {
        scEl.textContent = score; api.score(score); undoBtn.disabled = !prev;
        btEl.textContent = Math.max(+st.best[n] || 0, score);
      }
      function render(anim) {
        board.querySelectorAll('.t').forEach(t => t.remove());
        tiles = vals.map((v, i) => v ? make(v, i, anim) : null);
        hud();
      }
      const persist = () => { st.g[n] = over ? null : { vals, score, prev, won }; st.size = n; api.save(st); };
      function spawn() {
        const empty = [];
        vals.forEach((v, i) => { if (!v) empty.push(i); });
        const i = empty[Math.floor(Math.random() * empty.length)];
        vals[i] = Math.random() < 0.9 ? 2 : 4;
        tiles[i] = make(vals[i], i, 'new');
      }

      function settle() {
        if (performance.now() >= animEnd) return;
        board.classList.add('snap');
        board.querySelectorAll('.t.gone').forEach(t => t.remove());
        board.querySelectorAll('.t.new,.t.pop,.t.fade').forEach(t => t.classList.remove('new', 'pop', 'fade'));
        void board.offsetWidth;
        board.classList.remove('snap');
        animEnd = 0;
      }
      function newGame() {
        vals = Array(n * n).fill(0); score = 0; prev = null; won = false; over = false; busy = false;
        render(); spawn(); spawn(); persist();
      }
      function setSize(m, fresh) {
        n = m;
        board.style.setProperty('--n', n);
        top.querySelector('.ttl').textContent = TARGET[n]; top.querySelector('.tg').textContent = TARGET[n] + '!';
        cellsEl.innerHTML = '<i></i>'.repeat(n * n);
        const s = st.g[n];
        if (fresh && s && +s.score > 0) api.submit(+s.score);
        if (!fresh && s && validGrid(s.vals) && s.vals.length === n * n && s.vals.some(Boolean) && canMove(s.vals)) {
          vals = s.vals.slice(); score = +s.score || 0; won = !!s.won; over = false; busy = false;
          prev = s.prev && validGrid(s.prev.vals) && s.prev.vals.length === n * n ? { vals: s.prev.vals, score: +s.prev.score || 0 } : null;
          render('fade'); persist();
        } else newGame();
      }
      function abandon() {
        if (score > 0) api.submit(score);
        newGame();
      }
      function nudge(dir) {
        const [x, y] = STEP[dir];
        board.style.setProperty('--nx', x * 4 + 'px'); board.style.setProperty('--ny', y * 4 + 'px');
        board.classList.remove('nope'); void board.offsetWidth; board.classList.add('nope');
      }
      function plus(v) {
        const p = el('span', 'plus', '+' + v);
        scBox.append(p);
        api.timeout(() => p.remove(), 720);
      }
      function move(dir) {
        if (busy || over) return;
        const r = slide(vals, dir);
        if (!r.moved) return nudge(dir);
        settle();
        prev = { vals: vals.slice(), score };
        const old = tiles, merged = new Set(r.merged);
        tiles = Array(n * n).fill(null);
        for (const [a, b] of r.ops) {
          const t = old[a];
          t.style.translate = pos(b, n);
          if (merged.has(b)) { t.classList.add('gone'); api.timeout(() => t.remove(), 110); }
          else tiles[b] = t;
        }
        vals = r.vals;
        for (const i of r.merged) tiles[i] = make(vals[i], i, 'pop');
        if (r.gained) { score += r.gained; plus(r.gained); mergeTone(Math.max(...r.merged.map(i => vals[i]))); }
        animEnd = performance.now() + 300;
        spawn();
        if (score > (+st.best[n] || 0)) st.best[n] = score;
        hud();
        const hit = !won && r.merged.some(i => vals[i] >= TARGET[n]);
        if (hit) won = true;
        over = !canMove(vals);
        persist();
        if (over) { const nb = api.submit(score); api.timeout(() => end(nb), 650); }
        else if (hit) { busy = true; api.timeout(win, 420); }
      }
      function undo() {
        if (!prev || busy || over) return;
        settle();
        ({ vals, score } = prev);
        prev = null;
        render('fade'); persist(); api.sfx('tap');
      }
      function win() {
        api.sfx('win');
        api.overlay({
          kicker: 'Milestone', title: 'You made ' + TARGET[n],
          text: 'The board is still open. Keep merging to push your score higher.',
          stats: [['Score', score], ['Board', n + '×' + n], ['Best', Math.max(+st.best[n] || 0, score)]],
          button: 'Keep going', onAction: () => { busy = false; },
          secondary: 'New game', onSecondary: abandon
        });
      }
      function end(nb) {
        const top = Math.max(...vals);
        api.sfx('lose');
        api.overlay({
          kicker: nb ? 'New best!' : top >= TARGET[n] ? 'You made ' + TARGET[n] : 'Game over', title: 'No moves left',
          stats: [['Score', score], ['Highest tile', top], [n + '×' + n + ' best', Math.max(+st.best[n] || 0, score)]],
          button: 'Play again', onAction: newGame
        });
      }

      bindSeg(sizes, (k, v) => { settle(); persist(); setSize(+v); api.sfx('tap'); });
      top.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
      undoBtn.addEventListener('click', undo);
      newBtn.addEventListener('click', () => { if (busy || over) return; abandon(); api.sfx('tap'); });
      api.on(window, 'keydown', e => {
        if (mods(e)) return;
        if (DIRS[e.code]) move(DIRS[e.code]);
        else if (e.code === 'KeyZ') undo();
      });
      swipe(board, move);

      setSize(n, performance.now() - left2048 < 80);
      return { destroy() { left2048 = performance.now(); if (mac) { try { const p = mac.close(); if (p && p.catch) p.catch(() => {}); } catch (e) {} mac = null; } } };
    }
  });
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
})();

