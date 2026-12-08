
(() => {
  'use strict';

  const ICON = inner => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const SVG = inner => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const I_UNDO = SVG('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>');
  const I_RESET = SVG('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>');
  const I_GRID = SVG('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>');
  const I_BULB = SVG('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/>');
  const I_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const I_LOCK = SVG('<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>');
  const ARROW = d => SVG(['<path d="M12 19V5M5 12l7-7 7 7"/>', '<path d="M5 12h14M12 5l7 7-7 7"/>', '<path d="M12 5v14M5 12l7 7 7-7"/>', '<path d="M19 12H5M12 5l-7 7 7 7"/>'][d]);

  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const stat = (k, v, cls = '') => `<div class="g-stat ${cls}"><span class="k">${k}</span><span class="v">${v}</span></div>`;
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
  function particles() {
    const list = [];
    return {
      list,
      burst(x, y, n, colors, spd = 180, life = .8, size = 4, grav = 420) {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, s = spd * (.3 + Math.random() * .7);
          list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * .35, life: life * (.6 + Math.random() * .4), max: life, c: colors[i % colors.length], r: size * (.6 + Math.random() * .8), g: grav, rot: Math.random() * 6, vr: (Math.random() - .5) * 14, sq: Math.random() < .5 });
        }
      },
      step(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          const p = list[i];
          p.life -= dt;
          if (p.life <= 0) { list[i] = list[list.length - 1]; list.pop(); continue; }
          p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.2; p.rot += p.vr * dt;
        }
      },
      draw(ctx) {
        for (const p of list) {
          ctx.globalAlpha = Math.min(1, p.life / p.max * 2.2);
          ctx.fillStyle = p.c;
          if (p.sq) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); ctx.restore(); }
          else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1;
      }
    };
  }
  const CONFETTI = ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#a06cd5', '#ff9f43'];

  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

  const BP_LEVELS = [
    ['#######', '#     #', '# @$ .#', '#     #', '#######'],
    ['#######', '#.    #', '#  #  #', '# $@  #', '#     #', '#######'],
    ['########', '#      #', '# $  $ #', '#  @   #', '#.    .#', '########'],
    [' ######', ' #    #', '##.## ##', '#  $   #', '# @$ . #', '###  ###', '  ####'],
    ['#######', '#.  $ #', '#.#$# #', '#.  $@#', '#     #', '#######'],
    ['#######', '#@  . ##', '#   #  #', '## # $ #', ' #   $ #', ' #.    #', ' #######'],
    ['########', '#@ ##  #', '# $ #$ #', '#   #  #', '## . . #', ' #  #  #', ' #######'],
    [' #########', ' #  #  ..#', ' #.      #', ' #$# @   #', '##   ### #', '# $$  ## #', '#        #', '##########'],
    ['#######', '#.    ##', '#..    ##', '#   #   #', '#   @   #', '# $  $$##', '####   #', '   #####'],
    ['########', '#. # . ###', '#      . #', '#  $#@## #', '### $    #', '  #  ##$##', '  #     #', '  #######'],
    ['  ########', '###      #', '#. . # $ #', '#   # $@##', '#   # #$ #', '###      #', '  #.   ###', '  ######'],
    ['#########', '#   ##@ #', '#   # $$#', '#. # $  ##', '# .  ##  #', '#.       #', '#        #', '##########'],
    ['###########', '#.  . ##  #', '#    @##  #', '#.   $  $ #', '#    $$   #', '#####  .###', '    #####'],
    ['###########', '#  #   #  #', '#. .      #', '# # #    ##', '#  $@$.  #', '##$# ##  #', ' # .  $ ##', ' ########'],
    ['######', '#.  .#', '#    ##', '# .   #', '#. #@ ###', '#   $$  #', '## $  $ #', ' ###  ###', '   ####'],
    [' #########', ' #     ..#', ' #.   .# #', '##       #', '#@$     ##', '# #    ##', '# $$ $ #', '#   ####', '#####'],
    ['########', '#   .. #', '#      ###', '#. #   $ #', '# ##  #  #', '#.  # #  #', '### $ $$##', '  #  #@ #', '  #######'],
    ['    #####', '#####@..#', '#    $$ #', '#   # $###', '#  ##  ..#', '#####$   #', '    #    #', '    ######'],
    ['######', '#   .#####', '#  #.##@ #', '##. . .$$##', '#    $$#  #', '#   #   $ #', '#####  #  #', '    ##   ##', '     #####'],
    ['  ####', '###  ####', '#   ..  ###', '#   # # $ #', '# #    $$ #', '#   ###@# #', '###. #.$  #', '  # .$    #', '  #########'],
    ['  #######', '  #     #', '  #$    ###', '###@#.# . #', '#. $#     #', '# # $  . .#', '# $ $#  ###', '#       #', '#########'],
    ['###########', '#..   $ $ #', '#       # #', '#  ###.   #', '#  $@### .#', '#  $$##   #', '###    .  #', '  #########'],
    ['   ####', '####. ###', '#.   $ .###', '#..  #$ $ #', '##   # $#@#', '#  #    $ #', '#      ####', '#  #   #', '########'],
    ['##########', '#   .## .#', '# ##  .  #', '# $.$    #', '#   .#. ##', '# $$  ###', '#  $$ #', '### @##', '  ####'],
    ['######', '#    #', '#..  #', '#  $ ######', '#   #     #', '# . # # $ #', '###. $   ##', '#  $##$ ##', '# .. $@##', '########'],
    ['###########', '#..   ##@ #', '#.$ #   $ #', '##     # ##', ' ##$####  #', '###  ####$#', '#     . # #', '#  $#$#  .#', '### .     #', '  #########']
  ];
  function bpParse(rows) {
    const h = rows.length, w = Math.max(...rows.map(r => r.length)), n = w * h;
    const wall = new Uint8Array(n), goal = new Uint8Array(n), inside = new Uint8Array(n), boxes = [];
    let player = 0;
    rows.forEach((r, y) => {
      for (let x = 0; x < w; x++) {
        const ch = r[x] || ' ', i = y * w + x;
        if (ch === '#') wall[i] = 1;
        if ('.*+'.includes(ch)) goal[i] = 1;
        if ('$*'.includes(ch)) boxes.push(i);
        if ('@+'.includes(ch)) player = i;
      }
    });
    const st = [player]; inside[player] = 1;
    while (st.length) {
      const i = st.pop();
      for (let d = 0; d < 4; d++) {
        const x = i % w + DX[d], y = ((i / w) | 0) + DY[d], j = y * w + x;
        if (x >= 0 && y >= 0 && x < w && y < h && !wall[j] && !inside[j]) { inside[j] = 1; st.push(j); }
      }
    }
    return { w, h, n, wall, goal, inside, boxes, player };
  }

  function bpSolve(L, start, p0, limit, wt = 1) {
    const { w, n, wall, goal, inside } = L;
    const free = i => i >= 0 && i < n && inside[i] && !wall[i];
    const live = new Uint8Array(n), st = [];
    for (let i = 0; i < n; i++) if (goal[i] && inside[i]) { live[i] = 1; st.push(i); }
    while (st.length) {
      const i = st.pop();
      for (let d = 0; d < 4; d++) { const o = DX[d] + DY[d] * w, j = i - o, k = j - o; if (free(j) && free(k) && !live[j]) { live[j] = 1; st.push(j); } }
    }
    const goals = []; for (let i = 0; i < n; i++) if (goal[i] && inside[i]) goals.push(i);
    const hf = bs => { let s = 0; for (const b of bs) { let m = 1e9; for (const g of goals) { const d = Math.abs(b % w - g % w) + Math.abs(((b / w) | 0) - ((g / w) | 0)); if (d < m) m = d; } s += m; } return s; };
    const reach = (occ, p) => { const seen = new Uint8Array(n), q = [p]; seen[p] = 1; let mn = p; for (let h = 0; h < q.length; h++) { const i = q[h]; if (i < mn) mn = i; for (let d = 0; d < 4; d++) { const j = i + DX[d] + DY[d] * w; if (free(j) && !seen[j] && !occ.has(j)) { seen[j] = 1; q.push(j); } } } return { seen, mn }; };
    const s0 = start.slice().sort((a, b) => a - b);
    if (s0.some(b => !live[b])) return null;
    const k0 = s0.join(',') + '|' + reach(new Set(s0), p0).mn;
    const info = new Map([[k0, { g: 0, par: null, push: null }]]);
    const heap = [], hpush = x => { heap.push(x); let i = heap.length - 1; while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
    const hpop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; const a = 2 * i + 1, b = a + 1; if (a < heap.length && heap[a][0] < heap[m][0]) m = a; if (b < heap.length && heap[b][0] < heap[m][0]) m = b; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    hpush([hf(s0), 0, s0, p0, k0]);
    let ex = 0;
    while (heap.length && ex++ < limit) {
      const [, g, bs, p, key] = hpop();
      if (info.get(key).g < g) continue;
      if (bs.every(b => goal[b])) {
        const path = [];
        for (let k = key; info.get(k).par; k = info.get(k).par) path.unshift(info.get(k).push);
        return { pushes: g, path, ex };
      }
      const occ = new Set(bs), rs = reach(occ, p).seen;
      for (const b of bs) for (let d = 0; d < 4; d++) {
        const o = DX[d] + DY[d] * w, from = b - o, to = b + o;
        if (!rs[from] || !free(to) || occ.has(to) || !live[to]) continue;
        const nb = bs.map(x => x === b ? to : x).sort((a, c) => a - c), no = new Set(nb);
        let dead = false;
        for (const [ax, ay] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
          const tl = to + ax + ay * w, cs = [tl, tl + 1, tl + w, tl + w + 1];
          if (cs.every(c => wall[c] || no.has(c)) && cs.some(c => no.has(c) && !goal[c])) { dead = true; break; }
        }
        if (dead) continue;
        const k = nb.join(',') + '|' + reach(no, b).mn, old = info.get(k);
        if (old && old.g <= g + 1) continue;
        info.set(k, { g: g + 1, par: key, push: [from, d] });
        hpush([g + 1 + wt * hf(nb), g + 1, nb, b, k]);
      }
    }
    return heap.length ? undefined : null;
  }

  function bpCrate(ctx, x, y, T, on, sc) {
    const s = T * .8 * sc, h = s * .13, x0 = x - s / 2, y0 = y - s / 2 - h * .45, r = s * .14, b = s * .15;
    ctx.fillStyle = 'rgba(40,22,8,.28)'; rr(ctx, x0 + T * .04, y0 + h + T * .06, s, s, r); ctx.fill();
    ctx.fillStyle = on ? '#178a51' : '#94531f'; rr(ctx, x0, y0 + h, s, s, r); ctx.fill();
    ctx.fillStyle = on ? '#36c178' : '#de9a4a'; rr(ctx, x0, y0, s, s, r); ctx.fill();
    ctx.fillStyle = on ? '#63dc9b' : '#f2bf72'; rr(ctx, x0 + b, y0 + b, s - 2 * b, s - 2 * b, s * .05); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(10,90,50,.3)' : 'rgba(130,70,20,.3)'; ctx.lineWidth = Math.max(1, s * .025);
    ctx.beginPath();
    for (let k = 1; k < 3; k++) { const yy = y0 + b + (s - 2 * b) * k / 3; ctx.moveTo(x0 + b, yy); ctx.lineTo(x0 + s - b, yy); }
    ctx.stroke();
    ctx.lineCap = 'round'; ctx.strokeStyle = on ? '#2aa865' : '#c97f35'; ctx.lineWidth = s * .13;
    ctx.beginPath(); ctx.moveTo(x0 + b * 1.25, y0 + s - b * 1.25); ctx.lineTo(x0 + s - b * 1.25, y0 + b * 1.25); ctx.stroke();
    ctx.strokeStyle = on ? 'rgba(255,255,255,.35)' : 'rgba(255,240,210,.4)'; ctx.lineWidth = s * .035;
    ctx.beginPath(); ctx.moveTo(x0 + r, y0 + s * .045); ctx.lineTo(x0 + s - r, y0 + s * .045); ctx.stroke();
    ctx.strokeStyle = on ? '#0f6b3d' : '#7c4216'; ctx.lineWidth = Math.max(1.4, s * .04);
    rr(ctx, x0, y0, s, s + h, r); ctx.stroke();
    ctx.fillStyle = on ? '#eafff2' : '#fff0d2';
    for (const [nx, ny] of [[b * .5, b * .5], [s - b * .5, b * .5], [b * .5, s - b * .5], [s - b * .5, s - b * .5]]) { ctx.beginPath(); ctx.arc(x0 + nx, y0 + ny, s * .032, 0, 7); ctx.fill(); }
  }

  function bpWorker(ctx, x, y, T, face, ph, mv, push, t) {
    const u = T / 64, sw = Math.sin(ph) * mv;
    const box = (bx, by, w, h, r, c) => { ctx.fillStyle = c; rr(ctx, bx, by, w, h, r); ctx.fill(); };
    const dot = (cx, cy, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); };
    const SH = '#3d8bfd', SHD = '#2c6fd8', VEST = '#ff8a3d', SKIN = '#f8cba3', PANTS = '#2e3d6b', BOOT = '#3a2416', HAT = '#ffcc33', HATD = '#eaa400', HAIR = '#6b4226';
    ctx.save(); ctx.translate(x, y); ctx.scale(u, u);
    ctx.fillStyle = 'rgba(30,18,8,.26)'; ctx.beginPath(); ctx.ellipse(0, 25, 17, 6, 0, 0, 7); ctx.fill();
    ctx.translate(0, -Math.abs(Math.sin(ph)) * mv * 3.2 - Math.sin(t * 2.4) * .8 * (1 - mv) - 2);
    if (face === 3) ctx.scale(-1, 1);
    const side = face === 1 || face === 3, back = face === 0;
    if (side) {
      for (const lx of [-5 - sw * 6, -3 + sw * 6]) { box(lx, 8, 8, 15, 4, PANTS); box(lx - 1, 19, 12, 6, 3, BOOT); }
      box(-10, -6, 20, 21, 8, SH); box(-10, -5, 20, 19, 7, VEST);
      ctx.fillStyle = '#fff0a8'; ctx.fillRect(-10, 6, 20, 3.5);
      if (push) { box(2, -2, 16, 7, 3.5, SHD); dot(19, 1.5, 4.2, SKIN); }
      else { box(-3 - sw * 5, -4, 7, 15, 3.5, SHD); dot(.5 - sw * 5, 12, 4, SKIN); }
      dot(1, -17, 12, SKIN);
      ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(1, -17, 12, Math.PI * .55, Math.PI * 1.2); ctx.fill();
      dot(12.5, -14.5, 2.6, '#eaae84'); dot(7.5, -16.5, 2.1, '#2a1d14'); dot(8.1, -17.2, .7, '#fff'); dot(4.5, -11.5, 2.6, 'rgba(255,110,110,.35)');
      ctx.fillStyle = HAT; ctx.beginPath(); ctx.arc(0, -20, 13, Math.PI, 0); ctx.fill();
      box(-12, -21.5, 30, 5, 2.5, HATD);
    } else {
      const l1 = Math.max(0, sw) * 4, l2 = Math.max(0, -sw) * 4;
      box(-10, 8 - l1, 8, 15, 4, PANTS); box(-11, 19 - l1, 10, 6, 3, BOOT);
      box(2, 8 - l2, 8, 15, 4, PANTS); box(1, 19 - l2, 10, 6, 3, BOOT);
      if (push && back) { box(-18, -24, 7, 18, 3.5, SHD); box(11, -24, 7, 18, 3.5, SHD); dot(-14.5, -25, 4.2, SKIN); dot(14.5, -25, 4.2, SKIN); }
      box(-14, -6, 28, 21, 9, SH);
      if (back) box(-14, -5, 28, 19, 8, VEST); else { box(-14, -5, 11, 19, 6, VEST); box(3, -5, 11, 19, 6, VEST); }
      ctx.fillStyle = '#fff0a8'; ctx.fillRect(-14, 6, back ? 28 : 11, 3.5); if (!back) ctx.fillRect(3, 6, 11, 3.5);
      if (push && !back) { box(-13, 3, 7, 13, 3.5, SHD); box(6, 3, 7, 13, 3.5, SHD); dot(-9.5, 17, 4.2, SKIN); dot(9.5, 17, 4.2, SKIN); }
      else if (!push) { box(-20, -4 + sw * 2, 7, 15, 3.5, SHD); box(13, -4 - sw * 2, 7, 15, 3.5, SHD); dot(-16.5, 12 + sw * 2, 4, SKIN); dot(16.5, 12 - sw * 2, 4, SKIN); }
      dot(0, -17, 12, SKIN);
      if (back) { ctx.fillStyle = HAIR; ctx.beginPath(); ctx.arc(0, -17, 12, 0, Math.PI); ctx.fill(); }
      else {
        dot(-4.6, -16, 2.1, '#2a1d14'); dot(4.6, -16, 2.1, '#2a1d14'); dot(-4, -16.7, .7, '#fff'); dot(5.2, -16.7, .7, '#fff');
        dot(-7.5, -11.5, 2.6, 'rgba(255,110,110,.35)'); dot(7.5, -11.5, 2.6, 'rgba(255,110,110,.35)');
        ctx.strokeStyle = '#a0583a'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -12, 3, .2 * Math.PI, .8 * Math.PI); ctx.stroke();
      }
      ctx.fillStyle = HAT; ctx.beginPath(); ctx.arc(0, -20, 13, Math.PI, 0); ctx.fill();
      box(-15.5, -21.5, 31, 5, 2.5, HATD);
    }
    box(-2, -33, 4, 12, 2, '#ffe27a');
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-6, -27, 3.2, 2, -.5, 0, 7); ctx.fill();
    ctx.restore();
  }

  Ameplay.register({
    id: 'box-pusher',
    title: 'Box Pusher',
    category: 'Puzzle',
    better: 'high',
    format: v => 'Level ' + v,
    blurb: 'Shove every crate onto its target across 26 tricky warehouses.',
    help: '<kbd>←</kbd> <kbd>↑</kbd> <kbd>→</kbd> <kbd>↓</kbd> or <kbd>WASD</kbd> move · <kbd>Z</kbd> undo · <kbd>R</kbd> restart · <kbd>H</kbd> hint · drag, swipe or tap to walk',
    icon: ICON('<rect x="24" y="16" width="32" height="32" rx="5"/><path d="M24 26h32M24 38h32"/><path d="M30 44l20-24"/><path d="M6 32h11M13 27l5 5-5 5"/><path d="M8 56h50"/>'),
    css: `
.gm-box-pusher{gap:14px}
.gm-box-pusher .bar{width:min(720px,100%);display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap}
.gm-box-pusher .g-hud{gap:4px 22px;justify-content:flex-start}
.gm-box-pusher .g-stat{align-items:flex-start;min-width:0}
.gm-box-pusher .g-btn svg{width:17px;height:17px}
.gm-box-pusher .g-canvas{box-shadow:0 18px 40px -22px rgba(40,30,90,.7)}
.gm-box-pusher .dpad{display:none;grid-template-columns:repeat(3,58px);grid-template-rows:repeat(2,52px);gap:6px}
.gm-box-pusher .dpad button{display:grid;place-items:center;border:0;border-radius:16px;background:linear-gradient(#f3f0ff,#e4dfff);box-shadow:inset 0 -3px 0 #cfc7fb;color:var(--accent);cursor:pointer;touch-action:none}
.gm-box-pusher .dpad button:active{transform:translateY(2px);box-shadow:inset 0 -1px 0 #cfc7fb}
.gm-box-pusher .dpad svg{width:24px;height:24px}
.gm-box-pusher .dpad [data-d="0"]{grid-column:2}
.gm-box-pusher .dpad [data-d="3"]{grid-column:1;grid-row:2}
.gm-box-pusher .dpad [data-d="2"]{grid-column:2;grid-row:2}
.gm-box-pusher .dpad [data-d="1"]{grid-column:3;grid-row:2}
@media (pointer:coarse){.gm-box-pusher .dpad{display:grid}.gm-box-pusher .g-btn.sm{height:40px}}
.gm-box-pusher .pick{position:absolute;inset:0;z-index:6;display:grid;place-items:center;padding:16px;border-radius:20px;background:rgba(255,255,255,.8);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:gmbp-in .3s var(--ease)}
@keyframes gmbp-in{from{opacity:0}}
.gm-box-pusher .pick-card{width:min(460px,100%);text-align:center;animation:gmbp-up .45s var(--spring)}
@keyframes gmbp-up{from{transform:translateY(14px) scale(.96)}}
.gm-box-pusher .pick h3{margin:0 0 4px}
.gm-box-pusher .pick p{margin:0 0 16px;font-weight:700;color:var(--muted)}
.gm-box-pusher .lvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:9px;margin-bottom:18px}
.gm-box-pusher .lvb{position:relative;height:58px;border:0;border-radius:16px;background:linear-gradient(#fff4e3,#f6e1c2);box-shadow:inset 0 -3px 0 #e2c497;font:900 19px/1 var(--sans);color:#8a5426;cursor:pointer;transition:transform .3s var(--spring)}
.gm-box-pusher .lvb:hover{transform:translateY(-3px)}
.gm-box-pusher .lvb.done{background:linear-gradient(#e2fbee,#c4f0d8);box-shadow:inset 0 -3px 0 #95dcb6;color:#187a48}
.gm-box-pusher .lvb.cur{outline:3px solid var(--accent);outline-offset:2px}
.gm-box-pusher .lvb:disabled{background:var(--sunk);box-shadow:inset 0 -3px 0 var(--line);color:var(--soft);cursor:default;transform:none}
.gm-box-pusher .lvb svg{width:18px;height:18px}
.gm-box-pusher .lvb i{position:absolute;right:-5px;top:-5px;width:21px;height:21px;display:grid;place-items:center;border-radius:50%;background:var(--good);color:#fff;box-shadow:0 3px 8px -2px rgba(34,176,125,.8)}
.gm-box-pusher .lvb i svg{width:12px;height:12px}
`,
    mount(root, api) {
      const N = BP_LEVELS.length;
      const saved = api.load() || {};
      const done = new Set((Array.isArray(saved.done) ? saved.done : []).filter(i => Number.isInteger(i) && i >= 0 && i < N));
      const best = saved.best && typeof saved.best === 'object' ? saved.best : {};
      const firstOpen = () => { for (let i = 0; i < N; i++) if (!done.has(i)) return i; return N; };
      const unlocked = i => i <= firstOpen() + 2 || done.has(i) || done.has(i - 1);
      const topDone = () => { let m = 0; done.forEach(i => { m = Math.max(m, i + 1); }); return m; };

      const bar = el('div', 'bar', `<div class="g-hud">${stat('Level', '1', 'lv')}${stat('Moves', 0, 'mv')}${stat('Pushes', 0, 'ps')}${stat('Best', '—', 'bs')}</div>
        <div class="g-row" style="gap:8px"><button type="button" class="g-btn ghost sm" data-a="hint">${I_BULB}Hint</button><button type="button" class="g-btn ghost sm" data-a="undo">${I_UNDO}Undo</button><button type="button" class="g-btn ghost sm" data-a="reset">${I_RESET}Restart</button><button type="button" class="g-btn sm" data-a="levels">${I_GRID}Levels</button></div>`);
      root.append(bar);
      const narrow = root.clientWidth < 600;
      const { canvas, ctx, w: W, h: H, toLocal } = narrow ? api.canvas(440, 400) : api.canvas(720, 500);
      const dpad = el('div', 'dpad', [0, 3, 2, 1].map(d => `<button type="button" data-d="${d}" aria-label="${['Up', 'Right', 'Down', 'Left'][d]}">${ARROW(d)}</button>`).join(''));
      const picker = el('div', 'pick'); picker.hidden = true;
      root.append(dpad, picker);
      const V = k => bar.querySelector('.' + k + ' .v');
      const lvV = V('lv'), mvV = V('mv'), psV = V('ps'), bsV = V('bs'), undoBtn = bar.querySelector('[data-a="undo"]');
      const fx = particles(), bg = document.createElement('canvas');

      let L, li = 0, boxes, boxAt, player, face = 2, moves = 0, pushes = 0, hist = [], solved = false, T = 48, ox = 0, oy = 0;
      let pvx = 0, pvy = 0, bvx = [], bvy = [], pop = [], phase = 0, mv = 0, pushT = 0, bumpT = 0, bumpD = 0, winT = -1, shown = false, newBest = false, shake = 0;
      const queue = [], order = [];
      let time = 0;

      const persist = () => api.save({ done: [...done], best, cur: li });
      const scoreTop = () => { const t = topDone(); api.score(t || '—'); };
      function hud() {
        lvV.textContent = `${li + 1}/${N}`; mvV.textContent = moves; psV.textContent = pushes;
        bsV.textContent = best[li] ? best[li] : '—';
        undoBtn.disabled = !hist.length || solved;
      }
      function buildStatic() {
        const dpr = canvas.width / W;
        bg.width = canvas.width; bg.height = canvas.height;
        const g = bg.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const grd = g.createLinearGradient(0, 0, W, H);
        grd.addColorStop(0, '#433a72'); grd.addColorStop(1, '#2a2450');
        g.fillStyle = grd; g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,.055)';
        for (let y = 11; y < H; y += 22) for (let x = (y / 22 | 0) % 2 ? 22 : 11; x < W; x += 22) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
        const at = (x, y) => x >= 0 && y >= 0 && x < L.w && y < L.h ? y * L.w + x : -1;
        const isWall = (x, y) => { const i = at(x, y); return i >= 0 && L.wall[i]; };
        const isIn = (x, y) => { const i = at(x, y); return i >= 0 && L.inside[i]; };
        g.fillStyle = 'rgba(10,6,30,.35)';
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (L.wall[y * L.w + x] || L.inside[y * L.w + x]) { rr(g, ox + x * T + 6, oy + y * T + 10, T, T, T * .2); g.fill(); }
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
          if (!isIn(x, y)) continue;
          const x0 = ox + x * T, y0 = oy + y * T;
          g.fillStyle = (x + y) % 2 ? '#efe1c6' : '#f6ead4'; g.fillRect(x0, y0, T, T);
          g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x0 + 2, y0 + 2, T - 4, 2);
          g.fillStyle = 'rgba(150,110,60,.13)'; g.fillRect(x0, y0 + T - 2, T, 2); g.fillRect(x0 + T - 2, y0, 2, T);
          g.fillStyle = 'rgba(150,110,60,.18)';
          if ((x * 7 + y * 13) % 5 === 0) { g.beginPath(); g.arc(x0 + T * .3, y0 + T * .65, T * .035, 0, 7); g.arc(x0 + T * .72, y0 + T * .32, T * .025, 0, 7); g.fill(); }
          if (isWall(x - 1, y)) { const sg = g.createLinearGradient(x0, 0, x0 + T * .2, 0); sg.addColorStop(0, 'rgba(60,40,90,.22)'); sg.addColorStop(1, 'rgba(60,40,90,0)'); g.fillStyle = sg; g.fillRect(x0, y0, T * .2, T); }
        }
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
          if (!isWall(x, y) || isWall(x, y + 1) || !isIn(x, y + 1)) continue;
          const x0 = ox + x * T, y0 = oy + (y + 1) * T, fh = T * .24;
          const fg = g.createLinearGradient(0, y0, 0, y0 + fh); fg.addColorStop(0, '#5b4fb0'); fg.addColorStop(1, '#43398f');
          g.fillStyle = fg; g.fillRect(x0, y0, T, fh);
          g.strokeStyle = 'rgba(30,20,80,.35)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(x0, y0 + fh / 2); g.lineTo(x0 + T, y0 + fh / 2);
          for (let k = 0; k < 3; k++) { const bx = x0 + T * (k + (x % 2 ? .5 : 0)) / 2; g.moveTo(bx, y0); g.lineTo(bx, y0 + fh / 2); g.moveTo(bx + T / 4, y0 + fh / 2); g.lineTo(bx + T / 4, y0 + fh); }
          g.stroke();
          g.fillStyle = 'rgba(30,15,60,.18)'; g.fillRect(x0, y0 + fh, T, T * .1);
        }
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
          if (!isWall(x, y)) continue;
          const x0 = ox + x * T, y0 = oy + y * T;
          g.fillStyle = '#3a3080'; g.fillRect(x0, y0, T, T);
          const wg = g.createLinearGradient(0, y0, 0, y0 + T); wg.addColorStop(0, '#9a8ef0'); wg.addColorStop(1, '#7b6ed8');
          g.fillStyle = wg; rr(g, x0 + 1.5, y0 + 1.5, T - 3, T - 3, T * .16); g.fill();
          g.fillStyle = 'rgba(255,255,255,.22)'; rr(g, x0 + T * .14, y0 + T * .1, T * .72, T * .14, T * .07); g.fill();
          g.fillStyle = 'rgba(40,25,110,.16)'; g.beginPath(); g.arc(x0 + T * .7, y0 + T * .66, T * .07, 0, 7); g.arc(x0 + T * .32, y0 + T * .5, T * .045, 0, 7); g.fill();
        }
      }
      function load(i) {
        api.hideOverlay();
        li = i; L = bpParse(BP_LEVELS[i]);
        boxes = L.boxes.slice(); boxAt = new Int16Array(L.n); boxes.forEach((b, k) => { boxAt[b] = k + 1; });
        player = L.player; face = 2; moves = pushes = 0; hist = []; solved = false; winT = -1; shown = false; queue.length = 0;
        T = narrow ? Math.min(72, Math.floor(Math.min((W - 20) / L.w, (H - 30) / L.h))) : Math.min(64, Math.floor(Math.min((W - 36) / L.w, (H - 40) / L.h)));
        ox = Math.round((W - L.w * T) / 2); oy = Math.round((H - L.h * T) / 2) - 4;
        pvx = player % L.w; pvy = (player / L.w) | 0;
        bvx = boxes.map(b => b % L.w); bvy = boxes.map(b => (b / L.w) | 0); pop = boxes.map(() => 0);
        order.length = 0; for (let k = 0; k <= boxes.length; k++) order.push(k);
        fx.list.length = 0;
        buildStatic(); hud(); persist();
      }
      const dirTo = (a, b) => { for (let d = 0; d < 4; d++) if (a + DX[d] + DY[d] * L.w === b) return d; return -1; };
      function tryMove(d) {
        if (solved || !picker.hidden) return false;
        face = d;
        const j = player + DX[d] + DY[d] * L.w;
        if (L.wall[j] || !L.inside[j]) { bumpT = .16; bumpD = d; queue.length = 0; return false; }
        const b = boxAt[j];
        if (b) {
          const k = j + DX[d] + DY[d] * L.w;
          if (L.wall[k] || boxAt[k] || !L.inside[k]) { bumpT = .16; bumpD = d; queue.length = 0; return false; }
          boxAt[j] = 0; boxAt[k] = b; boxes[b - 1] = k; pushes++; pushT = .22;
          if (L.goal[k] && !L.goal[j]) { pop[b - 1] = 1; fx.burst(ox + (k % L.w + .5) * T, oy + (((k / L.w) | 0) + .4) * T, 14, ['#7ef0b0', '#ffffff', '#ffd166'], 160, .6, T * .07, 300); api.sfx('pop'); }
          else api.sfx('tick');
          hist.push(player, b - 1);
        } else hist.push(player, -1);
        player = j; moves++;
        if (boxes.every(x => L.goal[x])) win();
        hud();
        return true;
      }
      function undo() {
        if (!hist.length || solved || !picker.hidden) return;
        queue.length = 0;
        const bi = hist.pop(), p = hist.pop(), d = dirTo(p, player);
        if (bi >= 0) { const cur = boxes[bi], back = player; boxAt[cur] = 0; boxAt[back] = bi + 1; boxes[bi] = back; pushes--; }
        player = p; face = d; moves--;
        api.sfx('tap'); hud();
      }
      function restart() { if (!picker.hidden) return; load(li); api.sfx('tap'); }
      function hint() {
        if (solved || !picker.hidden) return;
        const r = bpSolve(L, boxes, player, 40000, 6);
        if (r === null) { api.toast('Stuck: a crate can no longer reach a target. Undo or restart.'); api.sfx('bad'); return; }
        if (r === undefined) { api.toast('No quick hint here. Try undoing a few moves.'); return; }
        const [from, d] = r.path[0];
        const prev = new Int32Array(L.n).fill(-1), q = [player]; prev[player] = player;
        for (let h = 0; h < q.length && prev[from] < 0; h++) {
          const i = q[h];
          for (let k = 0; k < 4; k++) { const j = i + DX[k] + DY[k] * L.w; if (prev[j] < 0 && L.inside[j] && !L.wall[j] && !boxAt[j]) { prev[j] = i; q.push(j); } }
        }
        if (prev[from] < 0) return;
        queue.length = 0;
        for (let c = from; c !== player; c = prev[c]) queue.unshift(dirTo(prev[c], c));
        queue.push(d);
        api.toast(r.pushes + ' pushes to go');
        tryMove(queue.shift());
      }
      function win() {
        solved = true; queue.length = 0;
        done.add(li);
        if (!best[li] || moves < best[li]) best[li] = moves;
        persist();
        const top = topDone();
        api.score(top);
        newBest = api.submit(top);
      }
      function showWin() {
        const last = li === N - 1;
        api.overlay({
          kicker: newBest ? 'New best!' : `Level ${li + 1} of ${N}`,
          title: last ? 'Warehouse cleared!' : 'Level clear!',
          text: last ? 'Every crate in every warehouse is home. Replay any level to beat your move count.' : moves <= best[li] ? 'All crates delivered. Nice and tidy.' : 'All crates delivered.',
          stats: [['Moves', moves], ['Pushes', pushes], ['Best', best[li]]],
          button: last ? 'Level select' : 'Next level',
          onAction: () => last ? openPicker() : load(li + 1),
          secondary: 'Replay', onSecondary: () => load(li)
        });
      }
      function openPicker() {
        api.hideOverlay();
        picker.innerHTML = `<div class="pick-card"><h3 class="g-title">Choose a level</h3><p>${done.size} of ${N} cleared</p><div class="lvgrid">${BP_LEVELS.map((_, i) => {
          const open = unlocked(i);
          return `<button type="button" class="lvb${done.has(i) ? ' done' : ''}${i === li ? ' cur' : ''}" data-i="${i}"${open ? '' : ' disabled'} aria-label="Level ${i + 1}">${open ? i + 1 : I_LOCK}${done.has(i) ? `<i>${I_CHECK}</i>` : ''}</button>`;
        }).join('')}</div><button type="button" class="g-btn ghost sm" data-x>Close</button></div>`;
        picker.hidden = false;
      }
      function closePicker() {
        picker.hidden = true;
        if (solved) showWin();
      }
      press(api, picker, '[data-i],[data-x]', b => {
        if (b.dataset.x != null) { closePicker(); return; }
        picker.hidden = true; api.sfx('tap'); load(+b.dataset.i);
      });
      press(api, bar, '[data-a]', b => { const a = b.dataset.a; if (a === 'undo') undo(); else if (a === 'reset') restart(); else if (a === 'hint') hint(); else if (picker.hidden) { api.sfx('tap'); openPicker(); } else closePicker(); });
      press(api, dpad, '[data-d]', b => { queue.length = 0; tryMove(+b.dataset.d); });

      api.on(window, 'keydown', e => {
        if (!picker.hidden) return;
        const d = KEYDIR[e.code];
        if (d !== undefined && !mods(e)) { e.preventDefault(); queue.length = 0; tryMove(d); return; }
        if (e.code === 'KeyZ' || e.code === 'Backspace' || e.code === 'KeyU') { e.preventDefault(); undo(); }
        else if (e.code === 'KeyR' && !mods(e)) { e.preventDefault(); restart(); }
        else if (e.code === 'KeyH' && !mods(e)) { e.preventDefault(); hint(); }
      });

      let drag = null;
      api.on(canvas, 'pointerdown', e => {
        if (e.button) return;
        if (e.pointerType === 'touch') dpad.style.display = 'grid';
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {   }
      });
      api.on(canvas, 'pointermove', e => {
        if (!drag || drag.id !== e.pointerId) return;
        const r = canvas.getBoundingClientRect(), step = Math.max(20, T * r.width / W * .75), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < step) return;
        drag.moved = true; drag.x = e.clientX; drag.y = e.clientY; queue.length = 0;
        tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
      });
      api.on(canvas, 'pointerup', e => {
        if (!drag || drag.id !== e.pointerId) return;
        const moved = drag.moved; drag = null;
        if (!moved && !solved) walkTo(toLocal(e));
      });
      api.on(canvas, 'pointercancel', () => { drag = null; });
      function walkTo(p) {
        const x = Math.floor((p.x - ox) / T), y = Math.floor((p.y - oy) / T);
        if (x < 0 || y < 0 || x >= L.w || y >= L.h) return;
        const t = y * L.w + x;
        if (!L.inside[t] || t === player) return;
        const d0 = dirTo(player, t);
        if (boxAt[t]) { if (d0 >= 0) { queue.length = 0; tryMove(d0); } return; }
        const prev = new Int32Array(L.n).fill(-1), q = [player]; prev[player] = player;
        for (let h = 0; h < q.length && prev[t] < 0; h++) {
          const i = q[h];
          for (let d = 0; d < 4; d++) { const j = i + DX[d] + DY[d] * L.w; if (prev[j] < 0 && L.inside[j] && !boxAt[j]) { prev[j] = i; q.push(j); } }
        }
        if (prev[t] < 0) { api.sfx('tick'); return; }
        queue.length = 0;
        for (let c = t; c !== player; c = prev[c]) queue.unshift(dirTo(prev[c], c));
        tryMove(queue.shift());
      }

      const sortY = (a, b) => (a === order.length - 1 ? pvy + .01 : bvy[a]) - (b === order.length - 1 ? pvy + .01 : bvy[b]);
      api.loop((dt, tms) => {
        time = tms / 1000;
        const tx = player % L.w, ty = (player / L.w) | 0, dx = tx - pvx, dy = ty - pvy, dist = Math.hypot(dx, dy);
        const speed = 8.5 + 14 * Math.max(0, dist - 1);
        if (dist > 1e-4) { const s = Math.min(dist, speed * dt); pvx += dx / dist * s; pvy += dy / dist * s; phase += s * Math.PI; }
        mv += ((dist > 1e-3 ? 1 : 0) - mv) * Math.min(1, dt * 14);
        let settled = dist < 1e-3;
        for (let k = 0; k < boxes.length; k++) {
          const bx = boxes[k] % L.w, by = (boxes[k] / L.w) | 0, ex = bx - bvx[k], ey = by - bvy[k], bd = Math.hypot(ex, ey);
          if (bd > 1e-4) { const s = Math.min(bd, speed * dt); bvx[k] += ex / bd * s; bvy[k] += ey / bd * s; settled = false; }
          if (pop[k] > 0) pop[k] = Math.max(0, pop[k] - dt * 3.2);
        }
        if (pushT > 0) pushT -= dt;
        if (bumpT > 0) bumpT -= dt;
        if (shake > 0) shake = Math.max(0, shake - dt * 2);
        if (queue.length && dist < .08 && !solved) tryMove(queue.shift());
        if (solved && settled && winT < 0) {
          winT = 0; shake = .35; api.sfx('win');
          for (const b of boxes) fx.burst(ox + (b % L.w + .5) * T, oy + (((b / L.w) | 0) + .4) * T, 18, CONFETTI, 260, 1.1, T * .08, 380);
        }
        if (winT >= 0) { winT += dt; if (winT > .9 && !shown) { shown = true; if (picker.hidden) showWin(); } }
        fx.step(dt);

        ctx.save();
        if (shake > 0) ctx.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10);
        ctx.drawImage(bg, 0, 0, W, H);
        ctx.lineCap = 'round';
        for (let i = 0; i < L.n; i++) {
          if (!L.goal[i]) continue;
          const cx = ox + (i % L.w + .5) * T, cy = oy + (((i / L.w) | 0) + .5) * T, covered = boxAt[i] > 0;
          if (covered) continue;
          const pl = .5 + .5 * Math.sin(time * 3.2 + i);
          ctx.fillStyle = `rgba(255,150,60,${.16 + pl * .1})`; ctx.beginPath(); ctx.arc(cx, cy, T * .36, 0, 7); ctx.fill();
          ctx.strokeStyle = '#ff8f3a'; ctx.lineWidth = T * .065; ctx.setLineDash([T * .1, T * .085]); ctx.lineDashOffset = -time * T * .25;
          ctx.beginPath(); ctx.arc(cx, cy, T * .27, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#ff8f3a'; ctx.beginPath(); ctx.arc(cx, cy, T * (.075 + pl * .02), 0, 7); ctx.fill();
        }
        order.sort(sortY);
        const bump = bumpT > 0 ? Math.sin(bumpT / .16 * Math.PI) * T * .07 : 0;
        for (const k of order) {
          if (k === boxes.length) {
            bpWorker(ctx, ox + (pvx + .5) * T + DX[bumpD] * bump, oy + (pvy + .5) * T + DY[bumpD] * bump, T, face, phase, mv, pushT > 0, time);
          } else {
            const on = !!L.goal[boxes[k]] && Math.abs(bvx[k] - boxes[k] % L.w) + Math.abs(bvy[k] - ((boxes[k] / L.w) | 0)) < .5;
            const sc = 1 + Math.sin(pop[k] * Math.PI) * .14;
            if (on) { ctx.fillStyle = `rgba(80,240,150,${.18 + (solved ? .2 : 0)})`; ctx.beginPath(); ctx.arc(ox + (bvx[k] + .5) * T, oy + (bvy[k] + .5) * T, T * .55, 0, 7); ctx.fill(); }
            bpCrate(ctx, ox + (bvx[k] + .5) * T, oy + (bvy[k] + .5) * T, T, on, sc);
          }
        }
        fx.draw(ctx);
        ctx.restore();
        if (winT >= 0) {
          const a = Math.min(1, winT * 2);
          ctx.fillStyle = `rgba(255,255,255,${a * .16})`; ctx.fillRect(0, 0, W, H);
        }
      });

      const start = Number.isInteger(saved.cur) && saved.cur >= 0 && saved.cur < N && unlocked(saved.cur) && !done.has(saved.cur) ? saved.cur : Math.min(firstOpen(), N - 1);
      load(start);
      scoreTop();
    }
  });
})();

