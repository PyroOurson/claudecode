
(() => {
  'use strict';

  const ICON = inner => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const SVG = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const I_UNDO = SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>');
  const I_ERASE = SVG('<path d="M20 20H9.5L4 14.5a2 2 0 0 1 0-2.8L12.7 3a2 2 0 0 1 2.8 0l4.5 4.5a2 2 0 0 1 0 2.8L10.5 19"/><path d="M8 10.5l6.5 6.5"/>');
  const I_PEN = SVG('<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>');
  const I_BULB = SVG('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>');

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stat = (k, v, cls = '') => `<div class="g-stat ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const mods = e => e.ctrlKey || e.metaKey || e.altKey;
  const KEYDIR = { ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1, ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3 };
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function press(api, node, sel, fn) {
    api.on(node, 'pointerdown', e => { const b = e.target.closest(sel); if (!b || b.disabled || e.button) return; e.preventDefault(); fn(b, e); });
    api.on(node, 'click', e => { const b = e.target.closest(sel); if (b && !b.disabled && e.detail === 0) fn(b, e); });
  }

  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const rnd = n => Math.floor(Math.random() * n);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };

  const SD_BOX = Array.from({ length: 81 }, (_, i) => ((i / 27) | 0) * 3 + (((i % 9) / 3) | 0));
  const SD_UNITS = [];
  for (let k = 0; k < 9; k++) {
    SD_UNITS.push(Array.from({ length: 9 }, (_, j) => k * 9 + j));
    SD_UNITS.push(Array.from({ length: 9 }, (_, j) => j * 9 + k));
    SD_UNITS.push(Array.from({ length: 9 }, (_, j) => (((k / 3) | 0) * 3 + ((j / 3) | 0)) * 9 + (k % 3) * 3 + j % 3));
  }
  const SD_PEERS = Array.from({ length: 81 }, (_, i) => {
    const out = [];
    for (let j = 0; j < 81; j++) if (j !== i && (((j / 9) | 0) === ((i / 9) | 0) || j % 9 === i % 9 || SD_BOX[j] === SD_BOX[i])) out.push(j);
    return out;
  });
  const POP = new Uint8Array(1024);
  for (let i = 1; i < 1024; i++) POP[i] = POP[i >> 1] + (i & 1);
  const lowDigit = m => 31 - Math.clz32(m & -m);

  function sdSolve(g, limit, out) {
    const a = Array.from(g), rows = new Uint16Array(9), cols = new Uint16Array(9), boxs = new Uint16Array(9), cells = [];
    for (let i = 0; i < 81; i++) {
      const v = a[i];
      if (!v) { cells.push(i); continue; }
      const b = 1 << v, r = (i / 9) | 0, c = i % 9, x = SD_BOX[i];
      if ((rows[r] | cols[c] | boxs[x]) & b) return 0;
      rows[r] |= b; cols[c] |= b; boxs[x] |= b;
    }
    let count = 0;
    const rec = k => {
      if (k === cells.length) { count++; if (out && count === 1) for (let i = 0; i < 81; i++) out[i] = a[i]; return count >= limit; }
      let best = k, bestN = 10, bestM = 0;
      for (let j = k; j < cells.length; j++) {
        const i = cells[j], m = ~(rows[(i / 9) | 0] | cols[i % 9] | boxs[SD_BOX[i]]) & 0x3FE, n = POP[m];
        if (n < bestN) { bestN = n; best = j; bestM = m; if (n <= 1) break; }
      }
      if (!bestN) return false;
      const t = cells[k]; cells[k] = cells[best]; cells[best] = t;
      const i = cells[k], r = (i / 9) | 0, c = i % 9, x = SD_BOX[i];
      let m = bestM;
      while (m) {
        const b = m & -m; m ^= b;
        a[i] = 31 - Math.clz32(b); rows[r] |= b; cols[c] |= b; boxs[x] |= b;
        if (rec(k + 1)) return true;
        rows[r] ^= b; cols[c] ^= b; boxs[x] ^= b;
      }
      a[i] = 0;
      return false;
    };
    rec(0);
    return count;
  }
  function sdFull() {
    const g = new Array(81).fill(0);
    for (const b of [0, 4, 8]) {
      const ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), r0 = ((b / 3) | 0) * 3, c0 = (b % 3) * 3;
      for (let k = 0; k < 9; k++) g[(r0 + ((k / 3) | 0)) * 9 + c0 + k % 3] = ds[k];
    }
    const out = new Array(81);
    sdSolve(g, 1, out);
    return out;
  }

  function sdGrade(g) {
    const v = Array.from(g), cand = new Uint16Array(81);
    for (let i = 0; i < 81; i++) if (!v[i]) { let m = 0x3FE; for (const p of SD_PEERS[i]) if (v[p]) m &= ~(1 << v[p]); cand[i] = m; }
    const place = (i, d) => { v[i] = d; cand[i] = 0; const b = ~(1 << d); for (const p of SD_PEERS[i]) cand[p] &= b; };
    let level = 0;
    for (;;) {
      let prog = false;
      for (let i = 0; i < 81; i++) if (!v[i] && POP[cand[i]] === 1) { place(i, lowDigit(cand[i])); prog = true; }
      if (!prog) for (const u of SD_UNITS) for (let d = 1; d <= 9; d++) {
        let at = -1, n = 0; const b = 1 << d;
        for (const i of u) if (cand[i] & b) { n++; at = i; }
        if (n === 1) { place(at, d); prog = true; }
      }
      if (prog) continue;
      let elim = false;
      for (let ui = 0; ui < 27; ui++) {
        const u = SD_UNITS[ui];
        for (let d = 1; d <= 9; d++) {
          const b = 1 << d, cs = u.filter(i => cand[i] & b);
          if (cs.length < 2 || cs.length > 3) continue;
          const sameBox = cs.every(i => SD_BOX[i] === SD_BOX[cs[0]]), sameRow = cs.every(i => ((i / 9) | 0) === ((cs[0] / 9) | 0)), sameCol = cs.every(i => i % 9 === cs[0] % 9);
          const targets = [];
          if (ui % 3 !== 2 && sameBox) targets.push(SD_UNITS[SD_BOX[cs[0]] * 3 + 2]);
          if (ui % 3 === 2 && sameRow) targets.push(SD_UNITS[((cs[0] / 9) | 0) * 3]);
          if (ui % 3 === 2 && sameCol) targets.push(SD_UNITS[(cs[0] % 9) * 3 + 1]);
          for (const t of targets) for (const i of t) if (!cs.includes(i) && cand[i] & b) { cand[i] &= ~b; elim = true; }
        }
        for (let a = 0; a < 9; a++) {
          const ia = u[a];
          if (POP[cand[ia]] !== 2) continue;
          for (let c = a + 1; c < 9; c++) {
            if (cand[u[c]] !== cand[ia]) continue;
            for (const i of u) if (i !== ia && i !== u[c] && cand[i] & cand[ia]) { cand[i] &= ~cand[ia]; elim = true; }
          }
        }
      }
      if (!elim) break;
      level = 1;
    }
    return v.every(x => x) ? level : 2;
  }
  const SD_DIFFS = ['Easy', 'Medium', 'Hard', 'Expert'];
  const SD_TARGET = [40, 33, 29, 0];

  function sdMake(diff) {
    let best = null, bs = -1;
    for (let attempt = 0; attempt < 40; attempt++) {
      const sol = sdFull(), g = sol.slice();
      let clues = 81;
      for (const i of shuffle(Array.from({ length: 41 }, (_, k) => k))) {
        if (clues <= SD_TARGET[diff]) break;
        const j = 80 - i, a = g[i], b = g[j];
        g[i] = 0; g[j] = 0;
        if (sdSolve(g, 2) !== 1) { g[i] = a; g[j] = b; } else clues -= i === j ? 1 : 2;
      }
      const grade = sdGrade(g);
      const sc = diff < 2 ? (grade === 0 ? 2 : 0) : diff === 2 ? [0, 2, 1][grade] : grade * 2 - (clues > 26 ? 1 : 0);
      if (sc > bs) { bs = sc; best = { puzzle: g, solution: sol, clues, grade }; }
      if (sc >= (diff === 3 ? 4 : 2)) break;
    }
    return best;
  }

  Ameplay.register({
    id: 'sudoku',
    title: 'Sudoku',
    category: 'Puzzle',
    better: 'low',
    format: v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'),
    width: 820,
    blurb: 'Fill the grid so every row, column and box holds 1 to 9.',
    help: '<kbd>1</kbd>–<kbd>9</kbd> place · <kbd>Shift</kbd>+digit or <kbd>N</kbd> notes · <kbd>Z</kbd> undo · <kbd>H</kbd> hint · arrows move',
    icon: ICON('<rect x="8" y="8" width="48" height="48" rx="7"/><path d="M24 8v48M40 8v48M8 24h48M8 40h48"/><rect x="27" y="27" width="10" height="10" rx="2" fill="currentColor"/>'),
    css: `
.gm-sudoku{container-type:inline-size;gap:0}
.gm-sudoku .wrap{display:flex;gap:26px;align-items:center;justify-content:center;width:100%}
.gm-sudoku .g-canvas{background:#fff;border-radius:18px;box-shadow:0 0 0 1px #dfe6f5,0 18px 40px -22px rgba(30,60,120,.55);flex:none}
.gm-sudoku .side{width:256px;flex:none;display:flex;flex-direction:column;gap:14px}
.gm-sudoku .seg{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;padding:4px;border-radius:14px;background:var(--sunk)}
.gm-sudoku .seg button{height:34px;border:0;border-radius:10px;background:none;font:800 12.5px/1 var(--sans);color:var(--muted);cursor:pointer;transition:background .2s,color .2s}
.gm-sudoku .seg button:hover{color:var(--ink)}
.gm-sudoku .seg button.on{background:#fff;color:#2f6fe0;box-shadow:0 3px 10px -4px rgba(30,60,120,.4)}
.gm-sudoku .g-hud{gap:4px 10px;justify-content:space-between;padding:0 4px}
.gm-sudoku .g-stat{min-width:0}
.gm-sudoku .mk.hot .v{color:var(--bad)}
.gm-sudoku .tools{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}
.gm-sudoku .tools button{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:4px 0;border:0;background:none;cursor:pointer;color:var(--ink-2);font:800 11.5px/1 var(--sans)}
.gm-sudoku .tools svg{width:22px;height:22px;padding:11px;box-sizing:content-box;border-radius:50%;background:#edf3ff;color:#2f6fe0;transition:transform .3s var(--spring),background .2s}
.gm-sudoku .tools button:hover svg{transform:translateY(-2px)}
.gm-sudoku .tools button:active svg{transform:scale(.9)}
.gm-sudoku .tools button.on svg{background:#2f6fe0;color:#fff}
.gm-sudoku .tools button:disabled{opacity:.4;cursor:default}
.gm-sudoku .tools b{position:absolute;top:-3px;left:calc(50% + 10px);min-width:22px;height:18px;padding:0 5px;border-radius:999px;background:#2f6fe0;color:#fff;font-size:10px;line-height:18px;box-shadow:0 0 0 2px #fff}
.gm-sudoku .tools .off b{background:var(--soft)}
.gm-sudoku .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.gm-sudoku .pad button{position:relative;height:60px;border:0;border-radius:16px;background:linear-gradient(#f5f8ff,#e6eeff);box-shadow:inset 0 -3px 0 #cddbf7;color:#2f6fe0;font:900 28px/1 var(--sans);cursor:pointer;touch-action:manipulation}
.gm-sudoku .pad button:hover{background:linear-gradient(#eef4ff,#dce7ff)}
.gm-sudoku .pad button:active{transform:translateY(2px);box-shadow:inset 0 -1px 0 #cddbf7}
.gm-sudoku .pad small{position:absolute;right:8px;bottom:6px;font-size:10.5px;font-weight:800;color:#8a97b8}
.gm-sudoku .pad button.done{opacity:.3}
.gm-sudoku .pad.notes button{color:#7a86a6;font-size:22px;font-weight:800}
.gm-sudoku .lim{display:flex;gap:10px;align-items:center;justify-content:center;font-weight:800;font-size:12.5px;color:var(--muted);cursor:pointer}
.gm-sudoku .lim input{position:absolute;opacity:0;pointer-events:none}
.gm-sudoku .lim i{position:relative;width:36px;height:21px;flex:none;border-radius:999px;background:var(--line-2);transition:background .25s}
.gm-sudoku .lim i::after{content:"";position:absolute;left:3px;top:3px;width:15px;height:15px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .3s var(--spring)}
.gm-sudoku .lim input:checked+i{background:var(--bad)}
.gm-sudoku .lim input:checked+i::after{transform:translateX(15px)}
.gm-sudoku .lim input:focus-visible+i{outline:2.5px solid var(--accent);outline-offset:2px}
@container (max-width:800px){
  .gm-sudoku .wrap{flex-direction:column;gap:14px}
  .gm-sudoku .side{width:min(504px,100%)}
  .gm-sudoku .side .seg{order:-2}
  .gm-sudoku .side .g-hud{order:-1}
  .gm-sudoku .pad{grid-template-columns:repeat(9,1fr);gap:5px}
  .gm-sudoku .pad button{height:54px;font-size:24px;border-radius:12px}
  .gm-sudoku .pad small{right:0;left:0;bottom:3px;text-align:center;font-size:9px}
}
@media (pointer:coarse){.gm-sudoku .seg{padding:1px}.gm-sudoku .seg button{height:40px}.gm-sudoku .lim{padding:10px 0;margin:-10px 0}}
`,
    mount(root, api) {
      const saved = api.load() || {};
      let diff = Number.isInteger(saved.diff) && saved.diff >= 0 && saved.diff < 4 ? saved.diff : 0;
      let limitOn = !!saved.limit;
      const bests = saved.bests && typeof saved.bests === 'object' ? saved.bests : {};
      const persist = () => api.save({ diff, limit: limitOn, bests });

      const wrap = el('div', 'wrap');
      root.append(wrap);
      const S = 504, P = 5, CS = (S - P * 2) / 9;
      const { canvas, ctx, toLocal } = api.canvas(S, S, wrap);
      const side = el('div', 'side', `
        <div class="seg">${SD_DIFFS.map((d, i) => `<button type="button" data-d="${i}">${d}</button>`).join('')}</div>
        <div class="g-hud">${stat('Time', '0:00', 'tm')}${stat('Mistakes', '0', 'mk')}${stat('Clues', '—', 'cl')}</div>
        <div class="tools">
          <button type="button" data-t="undo">${I_UNDO}<span>Undo</span></button>
          <button type="button" data-t="erase">${I_ERASE}<span>Erase</span></button>
          <button type="button" data-t="notes" class="off">${I_PEN}<span>Notes</span><b>OFF</b></button>
          <button type="button" data-t="hint">${I_BULB}<span>Hint</span><b>3</b></button>
        </div>
        <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button type="button" data-n="${d}">${d}<small></small></button>`).join('')}</div>
        <label class="lim"><input type="checkbox"${limitOn ? ' checked' : ''}><i></i><span>Lose after 3 mistakes</span></label>`);
      wrap.append(side);
      const tmV = side.querySelector('.tm .v'), mkS = side.querySelector('.mk'), mkV = mkS.querySelector('.v'), clV = side.querySelector('.cl .v');
      const segBtns = [...side.querySelectorAll('[data-d]')], padEl = side.querySelector('.pad'), padBtns = [...side.querySelectorAll('[data-n]')];
      const notesBtn = side.querySelector('[data-t="notes"]'), hintBtn = side.querySelector('[data-t="hint"]'), undoBtn = side.querySelector('[data-t="undo"]');
      const limBox = side.querySelector('.lim input');

      let gen = 0, puzzle, sol, vals, notes, given, hinted, conflict, undoStack, sel, notesOn = false, mistakes, hints, time, over, won, winT, shownSec, clues;
      const anim = new Float32Array(81), flash = new Float32Array(81).fill(-9), shakeA = new Float32Array(81);
      let now = 0;

      function setGame(p) {
        gen++; puzzle = p.puzzle; sol = p.solution; clues = p.clues;
        vals = Int8Array.from(puzzle); notes = new Uint16Array(81); given = Uint8Array.from(puzzle, v => v ? 1 : 0); hinted = new Uint8Array(81);
        undoStack = []; sel = 40; mistakes = 0; hints = 3; time = 0; over = false; won = false; winT = -1; shownSec = -1;
        anim.fill(0); shakeA.fill(0);
        for (let i = 0; i < 81; i++) flash[i] = now + .25 + (((i / 9) | 0) + i % 9) * .025;
        refresh();
      }
      function newGame(d) {
        diff = d; persist();
        api.hideOverlay();
        setGame(sdMake(diff));
      }
      function retry() {
        setGame({ puzzle, solution: sol, clues });
      }
      function refresh() {
        conflict = new Uint8Array(81);
        for (const u of SD_UNITS) {
          const seen = new Int8Array(10).fill(-1);
          for (const i of u) {
            const v = vals[i];
            if (!v) continue;
            if (seen[v] >= 0) { conflict[i] = 1; conflict[seen[v]] = 1; } else seen[v] = i;
          }
        }
        const cnt = new Uint8Array(10);
        for (let i = 0; i < 81; i++) if (vals[i] && vals[i] === sol[i]) cnt[vals[i]]++;
        padBtns.forEach((b, k) => { b.classList.toggle('done', cnt[k + 1] >= 9); b.querySelector('small').textContent = 9 - cnt[k + 1] || ''; });
        segBtns.forEach((b, k) => b.classList.toggle('on', k === diff));
        mkV.textContent = limitOn ? `${mistakes}/3` : mistakes; mkS.classList.toggle('hot', mistakes > 0);
        clV.textContent = clues;
        notesBtn.classList.toggle('on', notesOn); notesBtn.classList.toggle('off', !notesOn); notesBtn.querySelector('b').textContent = notesOn ? 'ON' : 'OFF';
        padEl.classList.toggle('notes', notesOn);
        hintBtn.querySelector('b').textContent = hints; hintBtn.classList.toggle('off', !hints);
        undoBtn.disabled = !undoStack.length || over;
        tmV.textContent = clock(time);
      }
      const snap = () => { undoStack.push([vals.slice(), notes.slice()]); if (undoStack.length > 400) undoStack.shift(); };
      function unitsDone(i) {
        const r = (i / 9) | 0, c = i % 9, out = [];
        for (const u of [SD_UNITS[r * 3], SD_UNITS[c * 3 + 1], SD_UNITS[SD_BOX[i] * 3 + 2]]) if (u.every(j => vals[j] === sol[j])) out.push(u);
        return out;
      }
      function placed(i) {
        const b = ~(1 << vals[i]);
        for (const p of SD_PEERS[i]) notes[p] &= b;
        const units = unitsDone(i);
        for (const u of units) for (const j of u) flash[j] = Math.max(flash[j] < now ? -9 : flash[j], now + (Math.abs(((j / 9) | 0) - ((i / 9) | 0)) + Math.abs(j % 9 - i % 9)) * .035);
        if (vals.every((v, k) => v === sol[k])) { win(); return; }
        api.sfx(units.length ? 'good' : 'tap');
      }
      function input(d, noteKey) {
        if (over || sel < 0 || given[sel] || hinted[sel]) { if (sel >= 0 && !over) shakeA[sel] = 1; return; }
        if (notesOn !== !!noteKey) {
          if (vals[sel]) return;
          snap(); notes[sel] ^= 1 << d; api.sfx('tick'); refresh(); return;
        }
        if (vals[sel] === d) return;
        snap();
        vals[sel] = d; notes[sel] = 0; anim[sel] = 1;
        if (d !== sol[sel]) {
          mistakes++; shakeA[sel] = 1; api.sfx('bad');
          refresh();
          if (limitOn && mistakes >= 3) lose();
          return;
        }
        placed(sel);
        refresh();
      }
      function erase() {
        if (over || sel < 0 || given[sel] || hinted[sel] || (!vals[sel] && !notes[sel])) return;
        snap(); vals[sel] = 0; notes[sel] = 0; api.sfx('tap'); refresh();
      }
      function undo() {
        if (over || !undoStack.length) return;
        const [v, n] = undoStack.pop();
        for (let i = 0; i < 81; i++) if (v[i] !== vals[i]) { sel = i; anim[i] = .6; hinted[i] = 0; }
        vals = v; notes = n; api.sfx('tap'); refresh();
      }
      function hint() {
        if (over) return;
        if (!hints) { api.toast('No hints left'); return; }
        let i = sel >= 0 && !given[sel] && vals[sel] !== sol[sel] ? sel : -1;
        if (i < 0) {
          let bestN = 10;
          for (let j = 0; j < 81; j++) {
            if (vals[j] === sol[j]) continue;
            let m = 0x3FE;
            for (const p of SD_PEERS[j]) if (vals[p] && vals[p] === sol[p]) m &= ~(1 << vals[p]);
            if (POP[m] < bestN) { bestN = POP[m]; i = j; }
          }
        }
        if (i < 0) return;
        snap();
        hints--; sel = i; vals[i] = sol[i]; notes[i] = 0; hinted[i] = 1; anim[i] = 1; flash[i] = now;
        placed(i);
        refresh();
      }
      function win() {
        over = true; won = true; winT = 0;
        const secs = Math.max(1, Math.floor(time));
        const nb = api.submit(secs);
        const prev = bests[diff];
        if (!prev || secs < prev) bests[diff] = secs;
        persist();
        api.sfx('win');
        for (let i = 0; i < 81; i++) flash[i] = now + (((i / 9) | 0) + i % 9) * .045;
        const g0 = gen;
        api.timeout(() => g0 === gen && api.overlay({
          kicker: nb ? 'New best!' : SD_DIFFS[diff],
          title: 'Solved!',
          text: !prev || secs < prev ? `Your fastest ${SD_DIFFS[diff]} solve yet.` : `${SD_DIFFS[diff]} record: ${clock(prev)}.`,
          stats: [['Time', clock(secs)], ['Mistakes', mistakes], ['Hints', 3 - hints], [`Best ${SD_DIFFS[diff]}`, clock(bests[diff])]],
          button: 'New puzzle', onAction: () => newGame(diff),
          secondary: diff < 3 ? `Try ${SD_DIFFS[diff + 1]}` : null, onSecondary: () => newGame(diff + 1)
        }), 1300);
        refresh();
      }
      function lose() {
        over = true;
        api.sfx('lose');
        refresh();
        const g0 = gen;
        api.timeout(() => g0 === gen && api.overlay({
          kicker: SD_DIFFS[diff], title: 'Out of mistakes',
          text: 'Three wrong numbers. Shake it off and go again.',
          stats: [['Time', clock(time)], ['Filled', `${vals.reduce((a, v, i) => a + (v && v === sol[i] ? 1 : 0), 0)}/81`]],
          button: 'New puzzle', onAction: () => newGame(diff),
          secondary: 'Retry this one', onSecondary: retry
        }), 500);
      }

      press(api, side, '[data-d]', b => { const d = +b.dataset.d; api.sfx('tap'); newGame(d); });
      press(api, side, '[data-n]', b => input(+b.dataset.n, false));
      press(api, side, '[data-t]', b => {
        const t = b.dataset.t;
        if (t === 'undo') undo(); else if (t === 'erase') erase(); else if (t === 'hint') hint();
        else { notesOn = !notesOn; api.sfx('tick'); refresh(); }
      });
      api.on(limBox, 'change', () => {
        limitOn = limBox.checked; limBox.blur(); persist(); refresh();
        if (limitOn && mistakes >= 3 && !over) lose();
      });
      api.on(canvas, 'pointerdown', e => {
        const p = toLocal(e), c = Math.floor((p.x - P) / CS), r = Math.floor((p.y - P) / CS);
        if (c < 0 || r < 0 || c > 8 || r > 8) return;
        e.preventDefault();
        sel = r * 9 + c; api.sfx('tick');
      });
      api.on(window, 'keydown', e => {
        if (e.target && e.target.closest && e.target.closest('textarea,input:not([type=checkbox])')) return;
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
        if (mods(e)) return;
        const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
        if (m) { e.preventDefault(); if (m[1] === '0') erase(); else input(+m[1], e.shiftKey); return; }
        const d = KEYDIR[e.code];
        if (d !== undefined) { e.preventDefault(); if (sel < 0) sel = 40; const r = ((sel / 9) | 0) + DY[d], c = sel % 9 + DX[d]; sel = ((r + 9) % 9) * 9 + (c + 9) % 9; return; }
        if (e.code === 'Backspace' || e.code === 'Delete') { e.preventDefault(); erase(); }
        else if (e.code === 'KeyN') { notesOn = !notesOn; api.sfx('tick'); refresh(); }
        else if (e.code === 'KeyZ') undo();
        else if (e.code === 'KeyH') hint();
      });

      api.loop((dt, tms) => {
        now = tms / 1000;
        if (!over) { time += dt; const s = Math.floor(time); if (s !== shownSec) { shownSec = s; tmV.textContent = clock(s); api.score(s); } }
        for (let i = 0; i < 81; i++) {
          if (anim[i] > 0) anim[i] = Math.max(0, anim[i] - dt * 5);
          if (shakeA[i] > 0) shakeA[i] = Math.max(0, shakeA[i] - dt * 3.5);
        }
        if (winT >= 0) winT += dt;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, S, S);
        const sv = sel >= 0 ? vals[sel] : 0, sr = (sel / 9) | 0, sc = sel % 9, sb = SD_BOX[sel];
        for (let i = 0; i < 81; i++) {
          const r = (i / 9) | 0, c = i % 9, x = P + c * CS, y = P + r * CS;
          let col = SD_BOX[i] % 2 ? '#f6f8fe' : '#ffffff';
          if (sel >= 0 && !won) {
            if (r === sr || c === sc || SD_BOX[i] === sb) col = '#e8effd';
            if (sv && vals[i] === sv) col = '#c9dcff';
            if (i === sel) col = '#a9c7ff';
          }
          if (conflict[i] && vals[i] && !won) col = i === sel ? '#ffb3b3' : '#ffe0e0';
          ctx.fillStyle = col; ctx.fillRect(x, y, CS + .5, CS + .5);
          const f = (now - flash[i]) / .5;
          if (f > 0 && f < 1) { ctx.fillStyle = won ? `rgba(110,200,140,${Math.sin(f * Math.PI) * .55})` : `rgba(120,170,255,${Math.sin(f * Math.PI) * .45})`; ctx.fillRect(x, y, CS + .5, CS + .5); }
        }
        ctx.strokeStyle = '#d6deee'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 1; k < 9; k++) { if (k % 3) { const o = Math.round(P + k * CS) + .5; ctx.moveTo(o, P); ctx.lineTo(o, S - P); ctx.moveTo(P, o); ctx.lineTo(S - P, o); } }
        ctx.stroke();
        ctx.strokeStyle = '#34466e'; ctx.lineWidth = 2.5; ctx.beginPath();
        for (let k = 3; k < 9; k += 3) { const o = P + k * CS; ctx.moveTo(o, P); ctx.lineTo(o, S - P); ctx.moveTo(P, o); ctx.lineTo(S - P, o); }
        ctx.stroke();
        ctx.lineWidth = 3; rr(ctx, P, P, S - P * 2, S - P * 2, 12); ctx.stroke();
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let i = 0; i < 81; i++) {
          const r = (i / 9) | 0, c = i % 9, x = P + c * CS + CS / 2, y = P + r * CS + CS / 2, v = vals[i];
          if (v) {
            const wv = Math.max(0, Math.sin((now - flash[i]) / .5 * Math.PI));
            const s = 1 + anim[i] * anim[i] * .35 + (won && (now - flash[i]) > 0 && (now - flash[i]) < .5 ? wv * .25 : 0);
            const jx = shakeA[i] > 0 ? Math.sin(shakeA[i] * 30) * shakeA[i] * 4 : 0;
            ctx.save(); ctx.translate(x + jx, y + 1.5); ctx.scale(s, s);
            ctx.font = `${given[i] ? 800 : 900} ${Math.round(CS * .56)}px Nunito, system-ui, sans-serif`;
            ctx.fillStyle = given[i] ? '#1f2a44' : v !== sol[i] ? '#e5484d' : hinted[i] ? '#8b5cf6' : '#2f6fe0';
            ctx.fillText(v, 0, 0);
            ctx.restore();
          } else if (notes[i]) {
            ctx.font = `800 ${Math.round(CS * .23)}px Nunito, system-ui, sans-serif`;
            for (let d = 1; d <= 9; d++) {
              if (!(notes[i] & (1 << d))) continue;
              const nx = x + ((d - 1) % 3 - 1) * CS * .29, ny = y + (((d - 1) / 3 | 0) - 1) * CS * .29 + 1;
              if (d === sv) { ctx.fillStyle = '#2f6fe0'; ctx.beginPath(); ctx.arc(nx, ny - 1, CS * .13, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; }
              else ctx.fillStyle = '#7a86a6';
              ctx.fillText(d, nx, ny);
            }
          } else if (shakeA[i] > 0) {
            ctx.fillStyle = `rgba(239,79,79,${shakeA[i] * .25})`; ctx.fillRect(x - CS / 2, y - CS / 2, CS, CS);
          }
        }
        if (sel >= 0 && !won) {
          ctx.strokeStyle = '#2f6fe0'; ctx.lineWidth = 2.5;
          rr(ctx, P + sc * CS + 2, P + sr * CS + 2, CS - 4, CS - 4, 8); ctx.stroke();
        }
      });

      newGame(diff);
    }
  });
})();

