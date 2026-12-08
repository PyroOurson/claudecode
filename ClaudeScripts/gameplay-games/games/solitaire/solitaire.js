
(() => {
  'use strict';
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mmss = v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0');

  const RED = [0, 1, 1, 0];
  const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const PIPS = [null, null,
    [[.5, .2], [.5, .8]],
    [[.5, .2], [.5, .5], [.5, .8]],
    [[.32, .2], [.68, .2], [.32, .8], [.68, .8]],
    [[.32, .2], [.68, .2], [.5, .5], [.32, .8], [.68, .8]],
    [[.32, .2], [.68, .2], [.32, .5], [.68, .5], [.32, .8], [.68, .8]],
    [[.32, .2], [.68, .2], [.5, .35], [.32, .5], [.68, .5], [.32, .8], [.68, .8]],
    [[.32, .2], [.68, .2], [.5, .35], [.32, .5], [.68, .5], [.5, .65], [.32, .8], [.68, .8]],
    [[.32, .2], [.68, .2], [.32, .4], [.68, .4], [.5, .5], [.32, .6], [.68, .6], [.32, .8], [.68, .8]],
    [[.32, .2], [.68, .2], [.5, .3], [.32, .4], [.68, .4], [.32, .6], [.68, .6], [.5, .7], [.32, .8], [.68, .8]]
  ];

  function suitPath(g, s, x, y, size, flip) {
    g.save(); g.translate(x, y); if (flip) g.rotate(Math.PI); g.scale(size, size);
    g.beginPath();
    if (s === 1) {
      g.moveTo(0, .5); g.bezierCurveTo(-.2, .32, -.5, .12, -.5, -.14);
      g.arc(-.25, -.14, .25, Math.PI, 0); g.arc(.25, -.14, .25, Math.PI, 0);
      g.bezierCurveTo(.5, .12, .2, .32, 0, .5);
    } else if (s === 2) {
      g.moveTo(0, -.5); g.quadraticCurveTo(.14, -.2, .4, 0); g.quadraticCurveTo(.14, .2, 0, .5);
      g.quadraticCurveTo(-.14, .2, -.4, 0); g.quadraticCurveTo(-.14, -.2, 0, -.5);
    } else if (s === 0) {
      g.moveTo(0, -.5); g.bezierCurveTo(.2, -.28, .5, -.1, .5, .12);
      g.arc(.25, .12, .25, 0, Math.PI); g.arc(-.25, .12, .25, 0, Math.PI);
      g.bezierCurveTo(-.5, -.1, -.2, -.28, 0, -.5);
      g.moveTo(0, .1); g.quadraticCurveTo(.04, .4, .2, .5); g.lineTo(-.2, .5); g.quadraticCurveTo(-.04, .4, 0, .1);
    } else {
      g.moveTo(.22, -.25); g.arc(0, -.25, .22, 0, Math.PI * 2);
      g.moveTo(-.02, .08); g.arc(-.24, .08, .22, 0, Math.PI * 2);
      g.moveTo(.46, .08); g.arc(.24, .08, .22, 0, Math.PI * 2);
      g.moveTo(.13, 0); g.arc(0, 0, .13, 0, Math.PI * 2);
      g.moveTo(0, .02); g.quadraticCurveTo(.04, .4, .2, .5); g.lineTo(-.2, .5); g.quadraticCurveTo(-.04, .4, 0, .02);
    }
    g.restore();
  }
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  const line = (g, a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };

  function court(g, r, s, x, y, w, h) {
    const red = RED[s], main = red ? '#d2343f' : '#3457b8', alt = red ? '#3457b8' : '#d2343f';
    const gold = '#f1b531', ink = '#2a2638', skin = '#f9d6b5';
    g.save();
    g.beginPath(); g.roundRect(x, y, w, h, w * .07);
    g.fillStyle = '#fff5df'; g.fill(); g.clip();
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let k = 0; k < 2; k++) {
      g.save();
      if (k) { g.translate(x + w, y + h); g.rotate(Math.PI); } else g.translate(x, y);
      const u = w, hh = h / 2, cx = u / 2, hy = hh * .4, hr = u * .15;
      if (r === 13) {
        g.strokeStyle = '#a3abbd'; g.lineWidth = u * .045; line(g, u * .85, hh * .1, u * .85, hh);
        g.strokeStyle = gold; g.lineWidth = u * .05; line(g, u * .76, hh * .34, u * .94, hh * .34);
      } else if (r === 12) {
        g.strokeStyle = '#3f9a55'; g.lineWidth = u * .03; line(g, u * .16, hh, u * .16, hh * .42);
        g.fillStyle = alt;
        for (let i = 0; i < 5; i++) dot(g, u * .16 + Math.cos(i * 1.2566) * u * .055, hh * .34 + Math.sin(i * 1.2566) * u * .055, u * .04);
        g.fillStyle = gold; dot(g, u * .16, hh * .34, u * .035);
      } else {
        g.strokeStyle = '#8a5a2b'; g.lineWidth = u * .04; line(g, u * .15, hh * .16, u * .15, hh);
        g.fillStyle = '#b9c0cf'; g.beginPath(); g.moveTo(u * .15, hh * .02); g.lineTo(u * .21, hh * .2); g.lineTo(u * .09, hh * .2); g.closePath(); g.fill();
      }
      g.beginPath(); g.moveTo(u * .05, hh); g.bezierCurveTo(u * .07, hh * .72, u * .26, hh * .62, cx, hh * .62); g.bezierCurveTo(u * .74, hh * .62, u * .93, hh * .72, u * .95, hh); g.closePath();
      g.fillStyle = main; g.fill();
      g.beginPath(); g.moveTo(u * .35, hh); g.lineTo(u * .41, hh * .66); g.lineTo(u * .59, hh * .66); g.lineTo(u * .65, hh); g.closePath(); g.fillStyle = alt; g.fill();
      g.strokeStyle = gold; g.lineWidth = u * .035;
      g.beginPath(); g.moveTo(u * .41, hh * .66); g.lineTo(u * .35, hh); g.moveTo(u * .59, hh * .66); g.lineTo(u * .65, hh); g.stroke();
      g.fillStyle = gold;
      for (const [px, py] of [[.17, .9], [.25, .78], [.83, .9], [.75, .78], [.5, .8], [.5, .93]]) dot(g, u * px, hh * py, u * .022);
      g.beginPath(); g.ellipse(cx, hh * .64, u * .2, hh * .07, 0, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
      g.strokeStyle = ink; g.lineWidth = .7; g.stroke();
      if (r === 12) { g.beginPath(); g.ellipse(cx, hy + hr * .5, hr * 1.4, hr * 1.35, 0, 0, Math.PI * 2); g.fillStyle = '#e8a33a'; g.fill(); }
      g.beginPath(); g.arc(cx, hy, hr, 0, Math.PI * 2); g.fillStyle = skin; g.fill(); g.strokeStyle = ink; g.lineWidth = .7; g.stroke();
      if (r === 13) {
        g.beginPath(); g.moveTo(cx - hr * .92, hy + hr * .05); g.quadraticCurveTo(cx, hy + hr * 2.1, cx + hr * .92, hy + hr * .05);
        g.quadraticCurveTo(cx, hy + hr * .85, cx - hr * .92, hy + hr * .05); g.fillStyle = '#efe7da'; g.fill(); g.stroke();
      }
      g.fillStyle = ink; dot(g, cx - hr * .38, hy - hr * .08, u * .017); dot(g, cx + hr * .38, hy - hr * .08, u * .017);
      g.fillStyle = 'rgba(232,90,90,.35)'; dot(g, cx - hr * .55, hy + hr * .3, u * .028); dot(g, cx + hr * .55, hy + hr * .3, u * .028);
      if (r !== 13) { g.strokeStyle = '#c0392b'; g.lineWidth = .9; g.beginPath(); g.arc(cx, hy + hr * .2, hr * .3, .2 * Math.PI, .8 * Math.PI); g.stroke(); }
      g.strokeStyle = ink; g.lineWidth = .7;
      if (r === 13) {
        g.beginPath(); g.moveTo(cx - hr, hy - hr * .55); g.lineTo(cx - hr * 1.08, hy - hr * 1.6); g.lineTo(cx - hr * .5, hy - hr * 1.05); g.lineTo(cx, hy - hr * 1.8);
        g.lineTo(cx + hr * .5, hy - hr * 1.05); g.lineTo(cx + hr * 1.08, hy - hr * 1.6); g.lineTo(cx + hr, hy - hr * .55); g.closePath();
        g.fillStyle = gold; g.fill(); g.stroke(); g.fillStyle = alt; dot(g, cx, hy - hr * .85, u * .025);
      } else if (r === 12) {
        g.beginPath(); g.moveTo(cx - hr * .95, hy - hr * .5);
        g.quadraticCurveTo(cx - hr * .8, hy - hr * 1.45, cx - hr * .4, hy - hr * .95); g.quadraticCurveTo(cx, hy - hr * 1.9, cx + hr * .4, hy - hr * .95);
        g.quadraticCurveTo(cx + hr * .8, hy - hr * 1.45, cx + hr * .95, hy - hr * .5); g.closePath();
        g.fillStyle = gold; g.fill(); g.stroke(); g.fillStyle = alt; dot(g, cx, hy - hr * 1.05, u * .025);
      } else {
        g.beginPath(); g.ellipse(cx, hy - hr * .72, hr * 1.18, hr * .5, -.12, 0, Math.PI * 2); g.fillStyle = alt; g.fill(); g.stroke();
        g.strokeStyle = gold; g.lineWidth = u * .03; g.beginPath(); g.moveTo(cx + hr * .5, hy - hr * .95); g.quadraticCurveTo(cx + hr * 1.3, hy - hr * 2.2, cx + hr * 2, hy - hr * 1.6); g.stroke();
      }
      g.restore();
    }
    g.restore();
    g.strokeStyle = main; g.lineWidth = .8; line(g, x + w * .06, y + h / 2, x + w * .94, y + h / 2);
    g.beginPath(); g.roundRect(x, y, w, h, w * .07); g.lineWidth = 1.3; g.stroke();
  }

  Ameplay.register({
    id: 'solitaire',
    title: 'Solitaire',
    category: 'Board',
    better: 'low',
    format: mmss,
    width: 960,
    blurb: 'Classic Klondike. Build four suits from Ace to King.',
    help: 'Drag cards · double-click to send home · touch: tap a card to auto-move it, tap the deck to draw · <kbd>Space</kbd> draws · <kbd>H</kbd> hint · <kbd>Z</kbd> undo',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="16" width="26" height="38" rx="4" transform="rotate(-12 21 35)" opacity=".3" fill="currentColor"/><rect x="28" y="10" width="28" height="40" rx="4"/><path d="M42 36c-5-3.5-8-6-8-9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 3-3 5.5-8 9z" fill="currentColor"/></svg>',
    css: `
.gm-solitaire{gap:12px}
.gm-solitaire .sol-bar{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px 20px;width:100%}
.gm-solitaire .sol-bar .g-stat{min-width:58px}
.gm-solitaire .sol-bar .g-stat .v{font-size:20px}
.gm-solitaire .sol-seg{display:inline-flex;padding:3px;border-radius:999px;background:var(--sunk);border:1px solid var(--line)}
.gm-solitaire .sol-seg button{height:30px;padding:0 14px;border:0;border-radius:999px;background:none;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer}
.gm-solitaire .sol-seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(31,29,43,.14)}
.gm-solitaire .sol-btns{display:flex;gap:8px}
.gm-solitaire .sol-btns .warn{background:var(--bad);border-color:var(--bad);color:#fff}
.gm-solitaire canvas{background:#1d6b3c;box-shadow:0 14px 34px -18px rgba(10,60,30,.7)}
@media (pointer:coarse){.gm-solitaire .sol-seg{padding:1px}.gm-solitaire .sol-seg button{height:40px}.gm-solitaire .sol-btns .g-btn{height:40px}}
`,
    mount(root, api) {
      const narrow = root.clientWidth < 620;
      const W = narrow ? 520 : 960, H = narrow ? 600 : 640;
      const CW = narrow ? 68 : 100, CH = Math.round(CW * 1.4), R = CW * .08;
      const MX = narrow ? 8 : 30, GAP = (W - 2 * MX - 7 * CW) / 6;
      const TOP = narrow ? 10 : 18, TABY = TOP + CH + (narrow ? 14 : 22);
      const FD = narrow ? 8 : 12, FU = narrow ? 22 : 36, FAN = narrow ? 14 : 24, PAD = 2;
      const STOCK = 0, WASTE = 1, FND = 2, TAB = 6;
      const SC = Math.min(window.devicePixelRatio || 1, 2);
      const saved = api.load() || {};
      let pref = saved.draw === 3 ? 3 : 1, drawN = pref;

      root.innerHTML = `<div class="sol-bar">
        <div class="g-stat"><span class="k">Score</span><span class="v" data-s>0</span></div>
        <div class="g-stat"><span class="k">Time</span><span class="v" data-t>0:00</span></div>
        <div class="g-stat"><span class="k">Moves</span><span class="v" data-m>0</span></div>
        <div class="sol-seg"><button type="button" data-d="1">Draw 1</button><button type="button" data-d="3">Draw 3</button></div>
        <div class="sol-btns"><button type="button" class="g-btn sm ghost" data-h>Hint</button><button type="button" class="g-btn sm ghost" data-u>Undo</button><button type="button" class="g-btn sm" data-n>New deal</button></div>
      </div>`;
      const tEl = root.querySelector('[data-t]'), mEl = root.querySelector('[data-m]'), sEl = root.querySelector('[data-s]'), newBtn = root.querySelector('[data-n]');
      const segBtns = [...root.querySelectorAll('[data-d]')];
      const { canvas: cv, ctx } = api.canvas(W, H);

      const colX = i => MX + i * (CW + GAP);
      const slotX = p => p === STOCK ? colX(0) : p === WASTE ? colX(1) : p < TAB ? colX(p + 1) : colX(p - TAB);
      const slotY = p => p < TAB ? TOP : TABY;

      const sprite = (w = CW, h = CH, pad = PAD) => {
        const cvs = document.createElement('canvas');
        cvs.width = Math.ceil((w + 2 * pad) * SC); cvs.height = Math.ceil((h + 2 * pad) * SC);
        const g = cvs.getContext('2d'); g.setTransform(SC, 0, 0, SC, pad * SC, pad * SC);
        return { cvs, g };
      };
      const cardBase = g => {
        g.beginPath(); g.roundRect(.5, .5, CW - 1, CH - 1, R);
        const gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#f3f1ec');
        g.fillStyle = gr; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(40,36,60,.22)'; g.stroke();
      };
      function makeFace(s, r) {
        const { cvs, g } = sprite();
        cardBase(g);
        const col = RED[s] ? '#d42a3c' : '#1f1d2b';
        g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'top';
        const rankText = (x, y, size) => {
          g.font = `700 ${size}px Georgia, "Times New Roman", serif`;
          g.save(); g.translate(x, y); if (r === 10) g.scale(.74, 1); g.fillText(RANK[r], 0, 0); g.restore();
        };
        if (narrow) {
          rankText(CW * .25, CH * .05, CW * .31);
          suitPath(g, s, CW * .76, CH * .14, CW * .26); g.fill();
        } else {
          for (let k = 0; k < 2; k++) {
            g.save(); if (k) { g.translate(CW, CH); g.rotate(Math.PI); }
            rankText(CW * .12, CH * .03, CW * .19);
            suitPath(g, s, CW * .12, CH * .2, CW * .12); g.fill();
            g.restore();
          }
        }
        if (r > 10) {
          if (narrow) court(g, r, s, CW * .13, CH * .33, CW * .74, CH * .6);
          else court(g, r, s, CW * .22, CH * .1, CW * .56, CH * .8);
        } else if (narrow) {
          g.fillStyle = col; suitPath(g, s, CW * .5, CH * .64, CW * (r === 1 ? .56 : .46)); g.fill();
        } else if (r === 1) {
          g.fillStyle = col; suitPath(g, s, CW / 2, CH / 2, CW * .46); g.fill();
          g.strokeStyle = RED[s] ? 'rgba(212,42,60,.25)' : 'rgba(31,29,43,.18)'; g.lineWidth = 1.2;
          g.beginPath(); g.ellipse(CW / 2, CH / 2, CW * .34, CW * .34, 0, 0, Math.PI * 2); g.stroke();
        } else {
          g.fillStyle = col;
          for (const [px, py] of PIPS[r]) { suitPath(g, s, CW * px, CH * py, CW * .17, py > .5); g.fill(); }
        }
        return cvs;
      }
      function makeBack() {
        const { cvs, g } = sprite();
        cardBase(g);
        const m = CW * .055;
        g.save();
        g.beginPath(); g.roundRect(m, m, CW - 2 * m, CH - 2 * m, R * .6);
        const gr = g.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, '#3a7ae0'); gr.addColorStop(1, '#173f9a');
        g.fillStyle = gr; g.fill(); g.clip();
        g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.1;
        for (let d = -CH; d < CW + CH; d += CW * .1) { line(g, d, 0, d + CH, CH); line(g, d, CH, d + CH, 0); }
        g.beginPath(); g.ellipse(CW / 2, CH / 2, CW * .24, CH * .2, 0, 0, Math.PI * 2);
        g.fillStyle = '#1f56b8'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.stroke();
        g.fillStyle = '#fff'; suitPath(g, 2, CW / 2, CH / 2, CW * .2); g.fill();
        g.restore();
        g.beginPath(); g.roundRect(m, m, CW - 2 * m, CH - 2 * m, R * .6); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.stroke();
        return cvs;
      }
      function makeShadow(blur, alpha) {
        const pad = Math.ceil(blur * 2 + 2), { cvs, g } = sprite(CW, CH, pad);
        g.shadowColor = `rgba(0,0,0,${alpha})`; g.shadowBlur = blur * SC;
        g.fillStyle = `rgba(0,0,0,${alpha})`; g.beginPath(); g.roundRect(1, 1, CW - 2, CH - 2, R); g.fill();
        return { cvs, pad };
      }
      const faces = [], back = makeBack(), shadow = makeShadow(3, .28), lift = makeShadow(10, .32);
      for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) faces.push(makeFace(s, r));

      const bg = document.createElement('canvas');
      bg.width = Math.round(W * SC); bg.height = Math.round(H * SC);
      {
        const g = bg.getContext('2d'); g.setTransform(SC, 0, 0, SC, 0, 0);
        const gr = g.createRadialGradient(W / 2, H * .38, 20, W / 2, H * .45, Math.max(W, H) * .78);
        gr.addColorStop(0, '#2f9b5b'); gr.addColorStop(.55, '#22804a'); gr.addColorStop(1, '#155a33');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        for (let i = 0; i < W * H / 30; i++) {
          g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.06)';
          g.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2);
        }
        const slot = (x, y) => {
          g.beginPath(); g.roundRect(x + 1, y + 1, CW - 2, CH - 2, R);
          g.fillStyle = 'rgba(0,0,0,.14)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke();
        };
        for (let p = 0; p < 13; p++) slot(slotX(p), slotY(p));
        g.fillStyle = 'rgba(255,255,255,.2)';
        [0, 1, 2, 3].forEach(s => { suitPath(g, s, slotX(FND + s) + CW / 2, TOP + CH / 2, CW * .4); g.fill(); });
        g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = CW * .05; g.lineCap = 'round';
        const sx = slotX(STOCK) + CW / 2, sy = TOP + CH / 2, rr = CW * .2;
        g.beginPath(); g.arc(sx, sy, rr, -Math.PI * .35, Math.PI * 1.45); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.32)'; g.beginPath();
        const ax = sx + Math.cos(-Math.PI * .35) * rr, ay = sy + Math.sin(-Math.PI * .35) * rr;
        g.moveTo(ax + CW * .1, ay - CW * .01); g.lineTo(ax - CW * .04, ay - CW * .09); g.lineTo(ax - CW * .02, ay + CW * .08); g.closePath(); g.fill();
        const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .75);
        v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.28)');
        g.fillStyle = v; g.fillRect(0, 0, W, H);
      }

      const cards = [];
      for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) cards.push({ id: cards.length, s, r, up: false, f: 0, x: 0, y: 0, tx: 0, ty: 0, delay: 0, p: 0, i: 0, drag: false });
      let piles = [], hist = [], moves = 0, score = 0, recycles = 0, hintG = null, secs = 0, shown = -1, running = false, won = false, auto = false, autoT = 0;
      let drag = null, lastTap = { c: null, t: 0 }, cascade = null, newTok = 0, confirmNew = false;

      function layout() {
        for (let p = 0; p < 13; p++) {
          const pile = piles[p], n = pile.length, x0 = slotX(p), y0 = slotY(p);
          let fd = FD, fu = FU;
          if (p >= TAB) {
            let nd = 0; for (const c of pile) if (!c.up) nd++;
            const nu = n - nd, avail = H - y0 - CH - 8;
            if (nd * fd + Math.max(0, nu - 1) * fu > avail) {
              fd = Math.min(fd, narrow ? 5 : 8);
              fu = Math.max(narrow ? 9 : 12, (avail - nd * fd) / Math.max(1, nu - 1));
            }
          }
          const fan = drawN === 3 ? 3 : 1;
          let y = y0;
          for (let i = 0; i < n; i++) {
            const c = pile[i]; c.p = p; c.i = i;
            if (p >= TAB) { c.tx = x0; c.ty = y; y += c.up ? fu : fd; }
            else if (p === WASTE) { c.tx = x0 + Math.max(0, i - (n - fan)) * FAN; c.ty = y0; }
            else { c.tx = x0; c.ty = y0 - Math.floor(i / 6) * 1.2; }
          }
        }
      }
      function hud() { mEl.textContent = moves; sEl.textContent = score; }
      const pts = n => { score = Math.max(0, score + n); hud(); };
      function setDraw(n) {
        pref = n; segBtns.forEach(b => b.classList.toggle('on', +b.dataset.d === n));
        api.save({ draw: n });
      }
      function deal() {
        piles = Array.from({ length: 13 }, () => []); drawN = pref;
        hist = []; moves = 0; score = 0; recycles = 0; hintG = null; secs = 0; shown = -1; running = false; won = false; auto = false; cascade = null; drag = null;
        confirmNew = false; newBtn.textContent = 'New deal'; newBtn.classList.remove('warn');
        const deck = shuffle(cards.slice());
        for (const c of deck) { c.up = false; c.f = 0; c.drag = false; c.delay = 0; c.x = slotX(STOCK); c.y = TOP; }
        let k = 0, seq = 0;
        for (let row = 0; row < 7; row++) for (let col = row; col < 7; col++) {
          const c = deck[k++]; c.up = row === col; c.delay = .15 + seq++ * .032; piles[TAB + col].push(c);
        }
        while (k < 52) piles[STOCK].push(deck[k++]);
        layout(); hud(); tEl.textContent = '0:00'; api.score(0);
        api.sfx('pop');
      }
      const snapshot = () => { hintG = null; hist.push({ p: piles.map(a => a.slice()), up: cards.map(c => c.up), score, recycles }); };
      function begin() { if (!running && !won) running = true; }
      function after() {
        moves++; hud(); layout();
        let home = 0; for (let f = 0; f < 4; f++) home += piles[FND + f].length;
        if (home === 52) return win();
        if (!auto) {
          let hidden = false;
          for (let t = TAB; t < 13 && !hidden; t++) for (const c of piles[t]) if (!c.up) { hidden = true; break; }
          if (!hidden) { auto = true; autoT = .45; }
        }
      }
      function canMove(c, n, p) {
        const pile = piles[p], top = pile[pile.length - 1];
        if (p >= FND && p < TAB) return n === 1 && (top ? top.s === c.s && c.r === top.r + 1 : c.r === 1 && c.s === p - FND);
        if (p >= TAB) return top ? top.up && RED[top.s] !== RED[c.s] && c.r === top.r - 1 : c.r === 13;
        return false;
      }
      function move(from, i, to) {
        snapshot(); begin();
        const moved = piles[from].splice(i);
        piles[to].push(...moved);
        const src = piles[from], last = src[src.length - 1];
        if (from >= TAB && last && !last.up) { last.up = true; pts(5); api.timeout(() => api.sfx('tick'), 120); }
        if (to < TAB) pts(from < FND || from >= TAB ? 10 : 0);
        else if (from === WASTE) pts(5);
        else if (from < TAB) pts(-15);
        api.sfx(to < TAB ? 'good' : 'tap');
        after();
      }
      function drawStock() {
        if (won || auto || drag) return;
        const s = piles[STOCK], w = piles[WASTE];
        if (!s.length && !w.length) return;
        snapshot(); begin();
        if (s.length) {
          const n = Math.min(drawN, s.length);
          for (let k = 0; k < n; k++) { const c = s.pop(); c.up = true; c.delay = k * .07; w.push(c); }
          api.sfx('tick');
        } else {
          while (w.length) { const c = w.pop(); c.up = false; s.push(c); }
          recycles++; if (drawN === 1) pts(-100); else if (recycles >= 3) pts(-20);
          api.sfx('pop');
        }
        after();
      }
      function undo() {
        if (!hist.length || won || auto || drag) return;
        const h = hist.pop();
        piles = h.p; cards.forEach((c, i) => { c.up = h.up[i]; });
        score = h.score; recycles = h.recycles; hintG = null;
        moves++; hud(); layout(); api.sfx('tap');
      }
      function hint() {
        if (won || auto || drag || cascade) return;
        const tops = [], ok = c => c.up && c.delay <= 0;
        if (piles[WASTE].length) tops.push(piles[WASTE][piles[WASTE].length - 1]);
        for (let t = TAB; t < 13; t++) if (piles[t].length) tops.push(piles[t][piles[t].length - 1]);
        const dst = p => piles[p].length ? piles[p][piles[p].length - 1] : { tx: slotX(p), ty: slotY(p) };
        let found = null;
        const set = (c, p) => { if (!found) found = { c, d: dst(p) }; };
        for (const c of tops) if (ok(c)) for (let f = FND; f < TAB; f++) if (canMove(c, 1, f)) set(c, f);
        const grp = [];
        for (let t = TAB; t < 13; t++) piles[t].forEach((c, i) => { if (ok(c)) grp.push(c); });
        for (const pass of [0, 1]) for (const c of grp) {
          const pile = piles[c.p], n = pile.length - c.i, reveal = c.i > 0 && !pile[c.i - 1].up;
          if (pass === 0 ? !reveal : c.i !== 0) continue;
          for (let t = TAB; t < 13; t++) if (t !== c.p && piles[t].length && canMove(c, n, t)) set(c, t);
          if (pass === 0) for (let t = TAB; t < 13; t++) if (t !== c.p && !piles[t].length && canMove(c, n, t)) set(c, t);
        }
        const w = piles[WASTE][piles[WASTE].length - 1];
        if (w && ok(w)) for (let t = TAB; t < 13; t++) if (canMove(w, 1, t)) set(w, t);
        if (found) { hintG = { s: found.c, d: found.d, t: 2.4 }; api.sfx('tick'); return; }
        const reach = [...piles[STOCK], ...piles[WASTE]].some(c => { for (let q = FND; q < 13; q++) if (canMove(c, 1, q) && (q < TAB || piles[q].length || c.r === 13)) return true; return false; });
        if (reach) { hintG = { s: { tx: slotX(STOCK), ty: TOP }, d: null, t: 2.4 }; api.toast(piles[STOCK].length ? 'Draw from the deck' : 'Turn the deck over'); return; }
        api.toast('No moves left · undo or deal again');
      }
      function autoSend(c) {
        const pile = piles[c.p], top = c.i === pile.length - 1;
        if (c.p >= FND && c.p < TAB) return;
        if (top) for (let f = FND; f < TAB; f++) if (canMove(c, 1, f)) return move(c.p, c.i, f);
        if (c.p === WASTE && !top) return;
        const n = pile.length - c.i;
        let empty = -1;
        for (let t = TAB; t < 13; t++) {
          if (t === c.p || !canMove(c, n, t)) continue;
          if (piles[t].length) return move(c.p, c.i, t);
          if (empty < 0) empty = t;
        }
        if (empty >= 0 && !(c.p >= TAB && c.i === 0)) return move(c.p, c.i, empty);
        api.sfx('bad');
      }
      function autoStep() {
        let best = null;
        const consider = c => { if (!best || c.r < best.r) best = c; };
        for (const p of [STOCK, WASTE]) piles[p].forEach(consider);
        for (let t = TAB; t < 13; t++) { const pile = piles[t]; if (pile.length) consider(pile[pile.length - 1]); }
        if (!best) return;
        for (let f = FND; f < TAB; f++) {
          if (!canMove(best, 1, f)) continue;
          piles[best.p].splice(best.i, 1); best.up = true; best.delay = 0; piles[f].push(best);
          pts(10); api.sfx('tick'); after(); return;
        }
        auto = false;
      }
      function win() {
        won = true; running = false; auto = false;
        const t = Math.max(1, Math.round(secs));
        if (t >= 30) pts(Math.round(7e5 / t));
        tEl.textContent = mmss(t); api.score(t);
        const isBest = api.submit(t);
        api.sfx('win');
        const done = () => {
          if (!cascade || cascade.done) return;
          cascade.done = true;
          api.overlay({
            kicker: isBest ? 'New best!' : 'Solved',
            title: 'You win!',
            stats: [['Score', score], ['Time', mmss(t)], ['Moves', moves], ['Best', api.best != null ? mmss(api.best) : '—']],
            button: 'Play again', onAction: deal
          });
        };
        api.timeout(() => {
          if (!won) return;
          const trail = document.createElement('canvas');
          trail.width = bg.width; trail.height = bg.height;
          const tg = trail.getContext('2d'); tg.drawImage(bg, 0, 0); tg.setTransform(SC, 0, 0, SC, 0, 0);
          const order = [];
          for (let r = 13; r >= 1; r--) for (let f = 0; f < 4; f++) { const c = piles[FND + f][r - 1]; if (c) order.push(c); }
          cascade = { trail, tg, order, fly: [], next: 0, t: 0, done: false, finish: done };
        }, 550);
      }
      function stepCascade(dt) {
        const cs = cascade;
        if (cs.done) return;
        cs.t -= dt;
        if (cs.t <= 0 && cs.next < cs.order.length) {
          cs.t = .16;
          const c = cs.order[cs.next++];
          piles[c.p].pop();
          c.vx = (Math.random() < .5 ? -1 : 1) * (140 + Math.random() * 260);
          c.vy = -Math.random() * 380;
          cs.fly.push(c);
        }
        for (let k = cs.fly.length - 1; k >= 0; k--) {
          const c = cs.fly[k];
          c.vy += 1700 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
          if (c.y + CH > H) { c.y = H - CH; c.vy *= -.72; }
          if (c.x + CW < 0 || c.x > W) { cs.fly.splice(k, 1); continue; }
          cs.tg.drawImage(faces[c.id], c.x - PAD, c.y - PAD, CW + 2 * PAD, CH + 2 * PAD);
        }
        if (cs.next >= cs.order.length && !cs.fly.length) cs.finish();
      }

      function hit(x, y) {
        const inR = (rx, ry) => x >= rx && x <= rx + CW && y >= ry && y <= ry + CH;
        if (inR(slotX(STOCK), TOP)) return { p: STOCK, c: null };
        const w = piles[WASTE];
        if (w.length) { const c = w[w.length - 1]; if (inR(c.tx, c.ty)) return { p: WASTE, c }; }
        for (let f = FND; f < TAB; f++) { const pile = piles[f]; if (pile.length && inR(slotX(f), TOP)) return { p: f, c: pile[pile.length - 1] }; }
        for (let t = TAB; t < 13; t++) {
          const pile = piles[t];
          for (let i = pile.length - 1; i >= 0; i--) if (inR(pile[i].tx, pile[i].ty)) return { p: t, c: pile[i] };
        }
        return null;
      }
      function dropTarget(lead, n) {
        let best = -1, bestA = 0;
        for (let p = FND; p < 13; p++) {
          if (p === lead.p) continue;
          const pile = piles[p], top = pile[pile.length - 1];
          const rx = top ? top.tx : slotX(p), ry = top ? top.ty : slotY(p);
          const ox = Math.min(lead.x + CW, rx + CW) - Math.max(lead.x, rx);
          const oy = Math.min(lead.y + CH, ry + CH + (p >= TAB ? 24 : 0)) - Math.max(lead.y, ry);
          const a = ox > 0 && oy > 0 ? ox * oy : 0;
          if (a > bestA && canMove(lead, n, p)) { bestA = a; best = p; }
        }
        return best;
      }

      cv.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        e.preventDefault();
        if (cascade && !cascade.done) { cascade.finish(); return; }
        if (won || auto || drag) return;
        const pt = toLocal(e), h = hit(pt.x, pt.y);
        if (!h) return;
        if (h.p === STOCK) { drawStock(); return; }
        const c = h.c;
        if (!c || !c.up || c.delay > 0) return;
        const now = performance.now(), touch = e.pointerType === 'touch' || e.pointerType === 'pen';
        if (!touch && lastTap.c === c && now - lastTap.t < 420) { lastTap.c = null; autoSend(c); return; }
        lastTap.c = c; lastTap.t = now;
        const pile = piles[c.p];
        const group = pile.slice(c.i);
        drag = { id: e.pointerId, group, sx: pt.x, sy: pt.y, dx: pt.x - c.x, dy: pt.y - c.y, rel: group.map(g => g.ty - c.ty), moved: false, touch };
        try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      });
      cv.addEventListener('pointermove', e => {
        const pt = toLocal(e);
        if (!drag) {
          if (e.pointerType === 'mouse') { const h = hit(pt.x, pt.y), on = !!h && !won && (h.p === STOCK || (h.c && h.c.up)); const cur = on ? 'pointer' : ''; if (cv.style.cursor !== cur) cv.style.cursor = cur; }
          return;
        }
        if (e.pointerId !== drag.id) return;
        if (!drag.moved) {
          if (Math.abs(pt.x - drag.sx) + Math.abs(pt.y - drag.sy) < (drag.touch ? 12 : 5)) return;
          drag.moved = true; lastTap.c = null;
          drag.group.forEach(c => { c.drag = true; });
          api.sfx('tap');
        }
        drag.group.forEach((c, k) => { c.x = pt.x - drag.dx; c.y = pt.y - drag.dy + drag.rel[k]; });
      });
      const release = e => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null;
        d.group.forEach(c => { c.drag = false; });
        if (!d.moved) { if (d.touch && e.type === 'pointerup') autoSend(d.group[0]); return; }
        const lead = d.group[0], to = dropTarget(lead, d.group.length);
        if (to >= 0) move(lead.p, lead.i, to);
      };
      cv.addEventListener('pointerup', release);
      cv.addEventListener('pointercancel', release);
      const toLocal = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };

      segBtns.forEach(b => b.addEventListener('click', () => {
        const n = +b.dataset.d;
        if (n === pref) return;
        setDraw(n);
        if (!moves || won) deal(); else { api.toast(`Draw ${n} starts with the next deal`); }
      }));
      root.querySelector('[data-u]').addEventListener('click', undo);
      root.querySelector('[data-h]').addEventListener('click', hint);
      newBtn.addEventListener('click', () => {
        if (moves && !won && !confirmNew) {
          confirmNew = true; newBtn.textContent = 'Sure?'; newBtn.classList.add('warn');
          const tok = ++newTok;
          api.timeout(() => { if (tok === newTok && confirmNew) { confirmNew = false; newBtn.textContent = 'New deal'; newBtn.classList.remove('warn'); } }, 2500);
          return;
        }
        newTok++; api.hideOverlay(); deal();
      });
      api.on(window, 'keydown', e => {
        if (cascade && !cascade.done) { cascade.finish(); return; }
        if (e.ctrlKey && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        if (e.code === 'Space' || e.code === 'KeyD') drawStock();
        else if (e.code === 'KeyH') hint();
        else if (e.code === 'KeyZ' || e.code === 'KeyU' || e.code === 'Backspace') { e.preventDefault(); undo(); }
      });

      function drawCard(c, lifted) {
        const flipS = Math.abs(1 - 2 * c.f), img = c.f >= .5 ? faces[c.id] : back;
        const sh = lifted ? lift : shadow;
        const yl = c.y - (c.f > 0 && c.f < 1 ? Math.sin(c.f * Math.PI) * 6 : 0);
        if (flipS > .999) {
          ctx.drawImage(sh.cvs, c.x - sh.pad, c.y - sh.pad + (lifted ? 7 : 1.5), CW + 2 * sh.pad, CH + 2 * sh.pad);
          ctx.drawImage(img, c.x - PAD, yl - PAD, CW + 2 * PAD, CH + 2 * PAD);
        } else {
          ctx.save(); ctx.translate(c.x + CW / 2, 0); ctx.scale(Math.max(.02, flipS), 1);
          ctx.drawImage(sh.cvs, -CW / 2 - sh.pad, c.y - sh.pad + 3, CW + 2 * sh.pad, CH + 2 * sh.pad);
          ctx.drawImage(img, -CW / 2 - PAD, yl - PAD, CW + 2 * PAD, CH + 2 * PAD);
          ctx.restore();
        }
      }
      const moving = c => c.delay > 0 || Math.abs(c.x - c.tx) + Math.abs(c.y - c.ty) > .8;
      function render() {
        if (cascade) {
          ctx.drawImage(cascade.trail, 0, 0, W, H);
          for (let f = FND; f < TAB; f++) { const p = piles[f]; if (p.length) drawCard(p[p.length - 1], false); }
          return;
        }
        ctx.drawImage(bg, 0, 0, W, H);
        for (let p = 0; p < 13; p++) for (const c of piles[p]) if (!c.drag && !moving(c)) drawCard(c, false);
        for (let p = 0; p < 13; p++) for (const c of piles[p]) if (!c.drag && moving(c)) drawCard(c, true);
        if (drag && drag.moved) for (const c of drag.group) drawCard(c, true);
        if (hintG) {
          ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd23f'; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 14;
          ctx.globalAlpha = .55 + .45 * Math.sin(hintG.t * 9);
          for (const c of [hintG.s, hintG.d]) if (c) { ctx.beginPath(); ctx.roundRect(c.tx, c.ty, CW, CH, R); ctx.stroke(); }
          ctx.restore();
        }
      }

      api.loop(dt => {
        if (running) {
          secs += dt;
          const s = Math.floor(secs);
          if (s !== shown) { shown = s; tEl.textContent = mmss(s); api.score(s); if (s && s % 10 === 0) pts(-2); }
        }
        if (hintG && (hintG.t -= dt) <= 0) hintG = null;
        const k = 1 - Math.exp(-dt * 16);
        if (!cascade) for (const c of cards) {
          if (c.drag) continue;
          if (c.delay > 0) { c.delay -= dt; continue; }
          const ex = c.tx - c.x, ey = c.ty - c.y;
          if (Math.abs(ex) + Math.abs(ey) < .4) { c.x = c.tx; c.y = c.ty; } else { c.x += ex * k; c.y += ey * k; }
          const ft = c.up ? 1 : 0;
          if (c.f !== ft) c.f = ft > c.f ? Math.min(1, c.f + dt * 4.5) : Math.max(0, c.f - dt * 4.5);
        }
        if (auto && !won) { autoT -= dt; if (autoT <= 0) { autoT = .085; autoStep(); } }
        if (cascade) stepCascade(dt);
        render();
      });

      setDraw(pref);
      deal();
    }
  });
})();

