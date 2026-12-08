(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const mmss = v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0');
  const shuffle = (a, rnd = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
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

  const AUD = { ac: null };
  function audio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      AUD.ac = AUD.ac || new AC();
      if (AUD.ac.state === 'suspended') AUD.ac.resume();
      return AUD.ac;
    } catch (e) { return null; }
  }
  function mkSnd(api) {
    const nz = (() => { let b = null; return a => b || (b = (() => { const n = a.sampleRate * .3, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return buf; })()); })();
    const burst = (f, q, dur, vol, at = 0, bend = 1) => {
      if (api.muted) return;
      const a = audio(); if (!a) return;
      const t = a.currentTime + at, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = nz(a); fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(60, f * bend), t + dur); fl.Q.value = q;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      s.connect(fl).connect(g).connect(a.destination); s.start(t); s.stop(t + dur + .02);
    };
    const tone = (f, dur, type, vol, at = 0, f2 = 0) => {
      if (api.muted) return;
      const a = audio(); if (!a) return;
      const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
    };
    return {
      card: () => burst(2400, 1.2, .07, .16, 0, .5),
      flip: () => burst(3200, 1.5, .045, .09, 0, .6),
      pick: () => burst(1800, 1, .04, .08),
      deal: n => { for (let i = 0; i < n; i++) burst(2200 + i * 40, 1.2, .05, .1, i * .05, .6); },
      shuffle: () => { for (let i = 0; i < 9; i++) burst(1500 + Math.random() * 900, .9, .05, .09, i * .045); },
      peg: () => { tone(420, .09, 'sine', .16, 0, 300); burst(900, 2, .03, .05); },
      pegEnd: () => { tone(620, .12, 'triangle', .13, 0, 520); },
      ding: n => { tone(660 + (n || 0) * 40, .22, 'sine', .1); tone(990 + (n || 0) * 60, .3, 'sine', .06, .06); },
      fanfare: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => { tone(f, .5, 'triangle', .1, i * .11); tone(f * 2, .4, 'sine', .035, i * .11); }); },
      sweep: () => { burst(1200, .8, .35, .12, 0, 3); },
      nope: () => { tone(180, .16, 'square', .05, 0, 120); },
      thunk: () => { tone(160, .12, 'sine', .14, 0, 90); burst(500, 1, .05, .06); }
    };
  }

  function cardKit(CW, CH, bk) {
    const R = CW * .08, PAD = 2, SC = Math.min(window.devicePixelRatio || 1, 2);
    const mode = CW < 56 ? 0 : CW < 76 ? 1 : 2;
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
      if (mode === 0) {
        rankText(CW * .32, CH * .035, CW * .4);
        suitPath(g, s, CW * .78, CH * .15, CW * .3); g.fill();
        suitPath(g, s, CW * .5, CH * .7, CW * .5); g.fill();
        return cvs;
      }
      if (mode === 1) {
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
        if (mode === 1) court(g, r, s, CW * .13, CH * .33, CW * .74, CH * .6);
        else court(g, r, s, CW * .22, CH * .1, CW * .56, CH * .8);
      } else if (mode === 1) {
        g.fillStyle = col; suitPath(g, s, CW * .5, CH * .64, CW * (r === 1 ? .56 : .46)); g.fill();
      } else if (r === 1) {
        g.fillStyle = col; suitPath(g, s, CW / 2, CH / 2, CW * .46); g.fill();
        g.strokeStyle = RED[s] ? 'rgba(212,42,60,.25)' : 'rgba(31,29,43,.18)'; g.lineWidth = 1.2;
        g.beginPath(); g.ellipse(CW / 2, CH / 2, CW * .34, CW * .34, 0, 0, TAU); g.stroke();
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
      const gr = g.createLinearGradient(0, 0, CW, CH); gr.addColorStop(0, bk[0]); gr.addColorStop(1, bk[1]);
      g.fillStyle = gr; g.fill(); g.clip();
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.1;
      for (let d = -CH; d < CW + CH; d += CW * .1) { line(g, d, 0, d + CH, CH); line(g, d, CH, d + CH, 0); }
      g.beginPath(); g.ellipse(CW / 2, CH / 2, CW * .24, CH * .2, 0, 0, TAU);
      g.fillStyle = bk[2] || bk[1]; g.fill(); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = '#fff'; suitPath(g, bk[3] == null ? 2 : bk[3], CW / 2, CH / 2, CW * .2); g.fill();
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
    const faces = [];
    for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) faces.push(makeFace(s, r));
    return { CW, CH, R, PAD, SC, mode, faces, back: makeBack(), shadow: makeShadow(3, .28), lift: makeShadow(10, .32), sprite };
  }

  function felt(W, H, SC, paint, tones) {
    const t = tones || ['#2f9b5b', '#22804a', '#155a33'];
    const bg = document.createElement('canvas');
    bg.width = Math.round(W * SC); bg.height = Math.round(H * SC);
    const g = bg.getContext('2d'); g.setTransform(SC, 0, 0, SC, 0, 0);
    const gr = g.createRadialGradient(W / 2, H * .38, 20, W / 2, H * .45, Math.max(W, H) * .78);
    gr.addColorStop(0, t[0]); gr.addColorStop(.55, t[1]); gr.addColorStop(1, t[2]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < W * H / 30; i++) {
      g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.06)';
      g.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2);
    }
    if (paint) paint(g);
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.28)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
    return bg;
  }
  const slotBox = (g, x, y, w, h, R) => {
    g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, R);
    g.fillStyle = 'rgba(0,0,0,.14)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke();
  };
  const recycleMark = (g, cx, cy, rr, lw) => {
    g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy, rr, -Math.PI * .35, Math.PI * 1.45); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.32)'; g.beginPath();
    const ax = cx + Math.cos(-Math.PI * .35) * rr, ay = cy + Math.sin(-Math.PI * .35) * rr, k = rr / 8;
    g.moveTo(ax + 4 * k, ay - .4 * k); g.lineTo(ax - 1.6 * k, ay - 3.6 * k); g.lineTo(ax - .8 * k, ay + 3.2 * k); g.closePath(); g.fill();
  };

  const solCss = id => `
.gm-${id}{gap:12px}
.gm-${id} .sol-bar{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:10px 18px;width:100%}
.gm-${id} .sol-bar .g-stat{min-width:56px}
.gm-${id} .sol-bar .g-stat .v{font-size:20px}
.gm-${id} .sol-seg{display:inline-flex;padding:3px;border-radius:999px;background:var(--sunk);border:1px solid var(--line)}
.gm-${id} .sol-seg button{height:30px;padding:0 13px;border:0;border-radius:999px;background:none;font:800 13px/1 var(--sans);color:var(--muted);cursor:pointer;white-space:nowrap}
.gm-${id} .sol-seg button.on{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(31,29,43,.14)}
.gm-${id} .sol-btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.gm-${id} .sol-btns .warn{background:var(--bad);border-color:var(--bad);color:#fff}
.gm-${id} .sol-num{width:78px;height:30px;border-radius:999px;border:1px solid var(--line);background:#fff;color:var(--ink);font:800 13px/1 var(--sans);text-align:center;outline:none}
.gm-${id} .sol-num:focus{border-color:var(--accent)}
.gm-${id} .sol-tog{height:30px;padding:0 13px;border-radius:999px;border:1px solid var(--line);background:var(--sunk);color:var(--muted);font:800 13px/1 var(--sans);cursor:pointer}
.gm-${id} .sol-tog.on{background:var(--accent);border-color:var(--accent);color:#fff}
.gm-${id} canvas{background:#1d6b3c;box-shadow:0 14px 34px -18px rgba(10,60,30,.7)}
@media (pointer:coarse){.gm-${id} .sol-seg{padding:1px}.gm-${id} .sol-seg button{height:40px}.gm-${id} .sol-btns .g-btn{height:40px}.gm-${id} .sol-num,.gm-${id} .sol-tog{height:40px}}
`;

  function confirmNew(api, btn, active, run) {
    let armed = false, tok = 0;
    const reset = () => { armed = false; btn.textContent = btn.dataset.label; btn.classList.remove('warn'); };
    btn.dataset.label = btn.textContent;
    btn.addEventListener('click', () => {
      if (active() && !armed) {
        armed = true; btn.textContent = 'Sure?'; btn.classList.add('warn');
        const t = ++tok;
        api.timeout(() => { if (t === tok && armed) reset(); }, 2500);
        return;
      }
      tok++; reset(); api.hideOverlay(); run();
    });
    return reset;
  }

  function table(root, api, o) {
    const { W, H, CW, CH } = o;
    const kit = cardKit(CW, CH, o.back);
    const { R, PAD, SC } = kit;
    const { canvas: cv, ctx, toLocal } = api.canvas(W, H);
    const bg = felt(W, H, SC, g => o.paint(g, kit));
    const T = { W, H, CW, CH, R, PAD, kit, cv, ctx, bg, piles: [], cards: [], hist: [], drag: null, hintG: null, cascade: null, sel: null, secs: 0, running: false, G: null, shown: -1 };
    for (let i = 0; i < o.n; i++) T.cards.push({ id: i, s: 0, r: 1, up: false, f: 0, x: 0, y: 0, tx: 0, ty: 0, delay: 0, p: 0, i: 0, drag: false });

    T.moving = c => c.delay > 0 || Math.abs(c.x - c.tx) + Math.abs(c.y - c.ty) > .8;
    T.snapshot = x => { T.hintG = null; T.sel = null; T.hist.push({ p: T.piles.map(a => a.slice()), up: T.cards.map(c => c.up), x }); };
    T.undo = () => {
      const h = T.hist.pop();
      h.p.forEach((a, i) => { const t = T.piles[i]; t.length = 0; t.push(...a); }); T.cards.forEach((c, i) => { c.up = h.up[i]; c.delay = 0; });
      T.hintG = null; T.sel = null;
      return h.x;
    };
    T.reset = () => { T.hist = []; T.hintG = null; T.sel = null; T.cascade = null; T.drag = null; T.secs = 0; T.shown = -1; T.running = false; T.cards.forEach(c => { c.drag = false; c.delay = 0; }); };
    T.bestDrop = group => {
      const lead = group[0], G = T.G;
      let best = -1, ba = 0;
      for (const p of G.drops(group)) {
        if (p === lead.p) continue;
        const z = G.zone(p);
        const ox = Math.min(lead.x + CW, z.x + z.w) - Math.max(lead.x, z.x), oy = Math.min(lead.y + CH, z.y + z.h) - Math.max(lead.y, z.y);
        const a = ox > 0 && oy > 0 ? ox * oy : 0;
        if (a > ba && G.can(group, p)) { ba = a; best = p; }
      }
      return best;
    };

    let lastTap = { c: null, t: 0 };
    const setSel = group => { T.sel = { group, p: group[0].p, i: group[0].i }; };
    cv.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      e.preventDefault();
      const G = T.G;
      if (T.cascade && !T.cascade.done) { T.cascade.finish(); return; }
      if (T.drag || (G.busy && G.busy())) return;
      const pt = toLocal(e), now = performance.now(), touch = e.pointerType === 'touch' || e.pointerType === 'pen';
      if (T.sel) {
        const grp = T.sel.group, p = G.pileAt ? G.pileAt(pt) : -1;
        if (p >= 0 && p !== grp[0].p && G.can(grp, p)) { T.sel = null; G.drop(grp, p); return; }
      }
      const h = G.grab(pt);
      if (!h) { T.sel = null; return; }
      if (h.click) { T.sel = null; h.click(); return; }
      if (h.bad) { T.sel = null; api.sfx('bad'); if (h.msg) api.toast(h.msg); return; }
      const c = h.group[0];
      if (!touch && lastTap.c === c && now - lastTap.t < 420) {
        lastTap.c = null; T.sel = null;
        if (!G.tap(h.group)) api.sfx('bad');
        return;
      }
      lastTap = { c, t: now };
      T.drag = { id: e.pointerId, group: h.group, sx: pt.x, sy: pt.y, dx: pt.x - c.x, dy: pt.y - c.y, rel: h.group.map(g => g.ty - c.ty), moved: false, touch };
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', e => {
      const pt = toLocal(e), d = T.drag;
      if (!d) {
        if (e.pointerType === 'mouse') {
          const h = T.cascade || (T.G.busy && T.G.busy()) ? null : T.G.grab(pt), cur = h && !h.bad ? 'pointer' : '';
          if (cv.style.cursor !== cur) cv.style.cursor = cur;
        }
        return;
      }
      if (e.pointerId !== d.id) return;
      if (!d.moved) {
        if (Math.abs(pt.x - d.sx) + Math.abs(pt.y - d.sy) < (d.touch ? 12 : 5)) return;
        d.moved = true; lastTap.c = null; T.sel = null;
        d.group.forEach(c => { c.drag = true; });
        api.sfx('tap');
      }
      d.group.forEach((c, k) => { c.x = pt.x - d.dx; c.y = pt.y - d.dy + d.rel[k]; });
    });
    const release = e => {
      const d = T.drag;
      if (!d || e.pointerId !== d.id) return;
      T.drag = null;
      d.group.forEach(c => { c.drag = false; });
      const G = T.G;
      if (!d.moved) {
        if (e.type !== 'pointerup') return;
        if (d.touch) {
          if (T.sel && T.sel.group[0] === d.group[0]) T.sel = null;
          else if (!G.tap(d.group)) { setSel(d.group); api.sfx('tick'); }
        }
        else if (T.sel && T.sel.group[0] === d.group[0]) T.sel = null;
        else if (G.instant && G.instant(d.group)) G.tap(d.group);
        else { setSel(d.group); api.sfx('tick'); }
        return;
      }
      const to = T.bestDrop(d.group);
      if (to >= 0) G.drop(d.group, to);
      else if (G.dropFail) G.dropFail(d.group);
    };
    cv.addEventListener('pointerup', release);
    cv.addEventListener('pointercancel', release);

    const drawCard = (c, lifted) => {
      const flipS = Math.abs(1 - 2 * c.f), img = c.f >= .5 ? kit.faces[c.s * 13 + c.r - 1] : kit.back;
      const sh = lifted ? kit.lift : kit.shadow;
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
    };
    T.drawCard = drawCard;
    T.render = () => {
      const cs = T.cascade;
      if (cs) {
        ctx.drawImage(cs.trail, 0, 0, W, H);
        for (const p of T.piles) for (const c of p) drawCard(c, false);
        return;
      }
      ctx.drawImage(bg, 0, 0, W, H);
      const P = T.piles;
      for (const p of P) for (const c of p) if (!c.drag && !T.moving(c)) drawCard(c, false);
      if (T.G.under) T.G.under(ctx);
      for (const p of P) for (const c of p) if (!c.drag && T.moving(c)) drawCard(c, true);
      if (T.drag && T.drag.moved) for (const c of T.drag.group) drawCard(c, true);
      const sel = T.sel;
      if (sel) {
        const g = sel.group, lead = g[0], last = g[g.length - 1];
        ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd23f'; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.roundRect(lead.x - 1, lead.y - 1, CW + 2, last.y - lead.y + CH + 2, R); ctx.stroke();
        ctx.restore();
      }
      if (T.hintG) {
        ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd23f'; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 14;
        ctx.globalAlpha = .55 + .45 * Math.sin(T.hintG.t * 9);
        for (const c of [T.hintG.s, T.hintG.d]) if (c) { ctx.beginPath(); ctx.roundRect(c.tx, c.ty, c.w || CW, c.h || CH, R); ctx.stroke(); }
        ctx.restore();
      }
      if (T.G.over) T.G.over(ctx);
    };

    T.celebrate = (order, done) => {
      api.timeout(() => {
        const trail = document.createElement('canvas');
        trail.width = bg.width; trail.height = bg.height;
        const tg = trail.getContext('2d'); tg.drawImage(bg, 0, 0); tg.setTransform(SC, 0, 0, SC, 0, 0);
        const cs = T.cascade = { trail, tg, order: order(), fly: [], next: 0, t: 0, done: false };
        cs.finish = () => { if (cs.done) return; cs.done = true; done(); };
        T.hintG = null; T.sel = null;
      }, 550);
    };
    const stepCascade = dt => {
      const cs = T.cascade;
      if (cs.done) return;
      cs.t -= dt;
      if (cs.t <= 0 && cs.next < cs.order.length) {
        cs.t = .16;
        const c = cs.order[cs.next++], pile = T.piles[c.p], at = pile.indexOf(c);
        if (at >= 0) pile.splice(at, 1);
        c.vx = (Math.random() < .5 ? -1 : 1) * (140 + Math.random() * 260);
        c.vy = -Math.random() * 380;
        cs.fly.push(c);
        api.sfx('tick');
      }
      for (let k = cs.fly.length - 1; k >= 0; k--) {
        const c = cs.fly[k];
        c.vy += 1700 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
        if (c.y + CH > H) { c.y = H - CH; c.vy *= -.72; }
        if (c.x + CW < 0 || c.x > W) { cs.fly.splice(k, 1); continue; }
        cs.tg.drawImage(kit.faces[c.s * 13 + c.r - 1], c.x - PAD, c.y - PAD, CW + 2 * PAD, CH + 2 * PAD);
      }
      if (cs.next >= cs.order.length && !cs.fly.length) cs.finish();
    };

    T.start = () => api.loop(dt => {
      if (T.running) {
        T.secs += dt;
        const s = Math.floor(T.secs);
        if (s !== T.shown) { T.shown = s; if (o.onSecond) o.onSecond(s); }
      }
      if (T.hintG && (T.hintG.t -= dt) <= 0) T.hintG = null;
      if (T.sel && (T.sel.group[0].p !== T.sel.p || T.sel.group[0].i !== T.sel.i)) T.sel = null;
      const k = 1 - Math.exp(-dt * 16);
      if (!T.cascade) {
        for (const c of T.cards) {
          if (c.drag) continue;
          if (c.delay > 0) { c.delay -= dt; continue; }
          const ex = c.tx - c.x, ey = c.ty - c.y;
          if (Math.abs(ex) + Math.abs(ey) < .4) { c.x = c.tx; c.y = c.ty; } else { c.x += ex * k; c.y += ey * k; }
          const ft = c.up ? 1 : 0;
          if (c.f !== ft) c.f = ft > c.f ? Math.min(1, c.f + dt * 4.5) : Math.max(0, c.f - dt * 4.5);
        }
      }
      if (T.G.frame) T.G.frame(dt);
      if (T.cascade) stepCascade(dt);
      T.render();
    });
    T.toLocal = toLocal;
    return T;
  }

  Ameplay.register({
    id: 'pyramid-solitaire',
    title: 'Pyramid Solitaire',
    category: 'Board',
    width: 960,
    blurb: 'Clear the pyramid by pairing cards that add up to 13. Kings go alone.',
    help: 'Tap a free card, then its partner (pairs make 13, Kings go alone) · or drag one onto the other · click the deck to turn a card · <kbd>Space</kbd> draws · <kbd>H</kbd> hint · <kbd>Z</kbd> undo',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="25" y="8" width="14" height="19" rx="2.5"/><rect x="16" y="22" width="14" height="19" rx="2.5" fill="currentColor" opacity=".25"/><rect x="34" y="22" width="14" height="19" rx="2.5" fill="currentColor" opacity=".25"/><rect x="7" y="36" width="14" height="19" rx="2.5"/><rect x="25" y="36" width="14" height="19" rx="2.5"/><rect x="43" y="36" width="14" height="19" rx="2.5"/></svg>',
    css: solCss('pyramid-solitaire') + `
.gm-pyramid-solitaire canvas{background:#2a4d83}
`,
    mount(root, api) {
      const narrow = root.clientWidth < 620;
      const CW = narrow ? 54 : 88, CH = Math.round(CW * 1.4);
      const GX = narrow ? 3 : 8, RS = narrow ? 36 : 60;
      const W = narrow ? 420 : 960, TOP = narrow ? 12 : 14;
      const BY = TOP + 6 * RS + CH + (narrow ? 14 : 16), H = BY + CH + (narrow ? 12 : 14);
      const SX = narrow ? 12 : 34, WX = SX + CW + (narrow ? 12 : 22), RX = W - SX - CW;
      const STOCK = 0, WASTE = 1, GONE = 2, PY = 3;
      const rowX0 = r => W / 2 - ((r + 1) * CW + r * GX) / 2;
      const cellX = (r, i) => rowX0(r) + i * (CW + GX), cellY = r => TOP + r * RS;
      const idx = (r, i) => PY + r * (r + 1) / 2 + i;
      const RC = [];
      for (let r = 0; r < 7; r++) for (let i = 0; i <= r; i++) RC.push([r, i]);
      const snd = mkSnd(api);
      const saved = api.load() || {};
      let pref = [0, 1, 2, 99].includes(saved.redeals) ? saved.redeals : 2, redeals = pref, unl = pref === 99;

      root.innerHTML = `<div class="sol-bar">
        <div class="g-stat"><span class="k">Score</span><span class="v" data-s>0</span></div>
        <div class="g-stat"><span class="k">Time</span><span class="v" data-t>0:00</span></div>
        <div class="g-stat"><span class="k">Left</span><span class="v" data-l>28</span></div>
        <div class="g-stat"><span class="k">Redeals</span><span class="v" data-rd>2</span></div>
        <div class="sol-seg" title="Redeals of the deck"><button type="button" data-d="0">0</button><button type="button" data-d="1">1</button><button type="button" data-d="2">2</button><button type="button" data-d="99">&infin;</button></div>
        <div class="sol-btns"><button type="button" class="g-btn sm ghost" data-h>Hint</button><button type="button" class="g-btn sm ghost" data-u>Undo</button><button type="button" class="g-btn sm" data-n>New deal</button></div>
      </div>`;
      const q = s => root.querySelector(s);
      const tEl = q('[data-t]'), sEl = q('[data-s]'), lEl = q('[data-l]'), dEl = q('[data-rd]'), newBtn = q('[data-n]');
      const segBtns = [...root.querySelectorAll('.sol-seg [data-d]')];

      const T = table(root, api, {
        W, H, CW, CH, n: 52, back: ['#7d54c9', '#3d2270', '#5a38a0', 1],
        onSecond: s => { tEl.textContent = mmss(s); },
        paint(g, kit) {
          const sky = g.createLinearGradient(0, 0, 0, H);
          sky.addColorStop(0, '#3a6bb0'); sky.addColorStop(1, '#1b3566');
          g.fillStyle = sky; g.fillRect(0, 0, W, H);
          g.fillStyle = 'rgba(255,215,120,.07)';
          g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W * .9, H); g.lineTo(W * .1, H); g.closePath(); g.fill();
          for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${(.05 + Math.random() * .12).toFixed(2)})`; g.fillRect(Math.random() * W, Math.random() * H, 1.4, 1.4); }
          slotBox(g, SX, BY, CW, CH, kit.R); slotBox(g, WX, BY, CW, CH, kit.R); slotBox(g, RX, BY, CW, CH, kit.R);
          recycleMark(g, SX + CW / 2, BY + CH / 2, CW * .2, CW * .05);
          g.save(); g.fillStyle = 'rgba(255,255,255,.35)'; g.font = `800 ${narrow ? 9 : 12}px system-ui, sans-serif`; g.textAlign = 'center';
          g.fillText('DECK', SX + CW / 2, BY - 5); g.fillText('WASTE', WX + CW / 2, BY - 5); g.fillText('CLEARED', RX + CW / 2, BY - 5);
          g.restore();
        }
      });
      const P = T.piles = Array.from({ length: PY + 28 }, () => []);
      const cards = T.cards;
      let score = 0, moves = 0, won = false, rowDone = [], dry = 0;

      const free = p => {
        const c = P[p][0];
        if (!c) return false;
        if (p === WASTE) return false;
        const k = p - PY;
        let r = 0; while ((r + 1) * (r + 2) / 2 <= k) r++;
        if (r === 6) return true;
        const i = k - r * (r + 1) / 2;
        return !P[idx(r + 1, i)].length && !P[idx(r + 1, i + 1)].length;
      };
      const freeCards = () => {
        const out = [];
        for (let p = PY; p < PY + 28; p++) if (P[p].length && free(p)) out.push(P[p][0]);
        const w = P[WASTE];
        if (w.length) out.push(w[w.length - 1]);
        return out;
      };
      const isFree = c => c.p === WASTE ? P[WASTE][P[WASTE].length - 1] === c : c.p >= PY && free(c.p);
      const left = () => { let n = 0; for (let p = PY; p < PY + 28; p++) n += P[p].length; return n; };
      const rowsEmpty = () => { const out = []; for (let r = 0; r < 7; r++) { let e = true; for (let i = 0; i <= r; i++) if (P[idx(r, i)].length) e = false; out.push(e); } return out; };

      function hud() {
        sEl.textContent = score; lEl.textContent = left();
        dEl.textContent = unl ? '∞' : redeals;
        api.score(score);
      }
      function layout() {
        for (let k = 0; k < 28; k++) { const [r, i] = RC[k], c = P[PY + k][0]; if (c) { c.p = PY + k; c.i = 0; c.tx = cellX(r, i); c.ty = cellY(r); } }
        P[STOCK].forEach((c, i) => { c.p = STOCK; c.i = i; c.tx = SX; c.ty = BY - Math.floor(i / 6) * 1.2; });
        P[WASTE].forEach((c, i) => { c.p = WASTE; c.i = i; c.tx = WX; c.ty = BY; });
        P[GONE].forEach((c, i) => { c.p = GONE; c.i = i; c.tx = RX; c.ty = BY - Math.min(i, 24) * .5; });
      }
      function deal() {
        T.reset(); score = 0; moves = 0; dry = 0; won = false; redeals = pref; unl = pref === 99; rowDone = rowsEmpty();
        for (const p of P) p.length = 0;
        cards.forEach((c, i) => { c.s = (i / 13) | 0; c.r = i % 13 + 1; c.up = false; c.f = 0; c.drag = false; c.x = SX; c.y = BY; });
        const deck = shuffle(cards.slice());
        let seq = 0;
        for (let k = 0; k < 28; k++) { const c = deck[k]; c.up = true; c.delay = .1 + seq++ * .035; P[PY + k].push(c); }
        for (let k = 28; k < 52; k++) P[STOCK].push(deck[k]);
        rowDone = rowsEmpty();
        layout(); hud(); tEl.textContent = '0:00';
        snd.deal(7);
      }
      const snap = () => T.snapshot({ score, moves, redeals, rowDone: rowDone.slice(), dry });
      const begin = () => { if (!won) T.running = true; };

      function remove(list) {
        snap(); begin();
        list.forEach((c, k) => {
          const pile = P[c.p]; pile.splice(pile.indexOf(c), 1);
          c.up = true; c.delay = k * .08; P[GONE].push(c);
        });
        moves++; dry = 0; score += list.length === 2 ? 20 : 10;
        const now = rowsEmpty();
        for (let r = 0; r < 7; r++) if (now[r] && !rowDone[r]) { score += 10 * (7 - r); api.toast(`Row cleared · +${10 * (7 - r)}`); }
        rowDone = now;
        snd.card(); api.timeout(() => snd.ding(list.length), 140);
        layout(); hud();
        if (!left()) return win();
        checkStuck();
      }
      function draw() {
        if (won || T.cascade || T.drag) return;
        const s = P[STOCK], w = P[WASTE];
        if (s.length) {
          snap(); begin();
          const c = s.pop(); c.up = true; c.delay = 0; w.push(c);
          snd.flip(); T.hintG = null;
        } else if (w.length && (unl || redeals > 0)) {
          snap(); begin();
          while (w.length) { const c = w.pop(); c.up = false; s.push(c); }
          if (!unl) redeals--;
          snd.shuffle();
        } else { api.sfx('bad'); api.toast(w.length ? 'No redeals left' : 'The deck is empty'); return; }
        dry = pairs().length ? 0 : dry + 1;
        layout(); hud(); checkStuck();
      }
      function undo() {
        if (!T.hist.length || won || T.cascade) return;
        api.hideOverlay(); begin();
        const x = T.undo(); score = x.score; moves = x.moves; redeals = x.redeals; rowDone = x.rowDone; dry = x.dry;
        layout(); hud(); snd.card();
      }
      function pairs() {
        const fc = freeCards(), out = [];
        for (let a = 0; a < fc.length; a++) {
          if (fc[a].r === 13) out.push([fc[a]]);
          for (let b = a + 1; b < fc.length; b++) if (fc[a].r + fc[b].r === 13) out.push([fc[a], fc[b]]);
        }
        return out;
      }
      function checkStuck() {
        if (won) return;
        const canDraw = (P[STOCK].length || (P[WASTE].length && (unl || redeals > 0))) && dry < P[STOCK].length + P[WASTE].length;
        if (canDraw || pairs().length) return;
        T.running = false; snd.nope();
        api.overlay({
          kicker: 'No moves left', title: 'Pyramid stands', text: `${left()} cards remain in the pyramid.`,
          stats: [['Score', score], ['Time', mmss(Math.round(T.secs))]],
          button: 'Undo', onAction: undo, secondary: 'New deal', onSecondary: deal
        });
      }
      function hint() {
        if (won || T.cascade || T.drag) return;
        const ps = pairs();
        const rank = p => (p.length === 2 ? 10 : 6) + p.reduce((a, c) => a + (c.p >= PY ? 3 + RC[c.p - PY][0] * .1 : 0), 0);
        ps.sort((a, b) => rank(b) - rank(a));
        if (ps.length) { T.hintG = { s: ps[0][0], d: ps[0][1] || null, t: 2.6 }; snd.pick(); return; }
        if (P[STOCK].length) { T.hintG = { s: { tx: SX, ty: BY }, d: null, t: 2.4 }; api.toast('Turn a card from the deck'); return; }
        if (P[WASTE].length && (unl || redeals > 0)) { T.hintG = { s: { tx: SX, ty: BY }, d: null, t: 2.4 }; api.toast('Redeal the deck'); return; }
        api.toast('No moves left · undo or deal again');
      }
      function tap(group) {
        const lead = group[0];
        if (lead.r === 13) { remove([lead]); return true; }
        const part = freeCards().filter(c => c !== lead && c.r + lead.r === 13);
        if (part.length === 1) { remove([lead, part[0]]); return true; }
        return false;
      }

      function win() {
        won = true; T.running = false;
        const t = Math.max(1, Math.round(T.secs));
        const bonus = 500 + (P[STOCK].length + P[WASTE].length) * 10 + Math.max(0, 300 - t);
        score += bonus; hud(); tEl.textContent = mmss(t);
        const isBest = api.submit(score);
        snd.fanfare();
        T.celebrate(() => P[GONE].slice().reverse(), () => api.overlay({
          kicker: isBest ? 'New best!' : 'Cleared',
          title: 'Pyramid cleared!',
          stats: [['Score', score], ['Time', mmss(t)], ['Bonus', '+' + bonus], ['Best', api.best != null ? api.best : '—']],
          button: 'Play again', onAction: deal
        }));
      }

      const inR = (pt, x, y, w, h) => pt.x >= x && pt.x <= x + w && pt.y >= y && pt.y <= y + h;
      T.G = {
        busy: () => won || T.cascade,
        grab(pt) {
          if (inR(pt, SX, BY - 6, CW, CH + 6)) return { click: draw };
          const w = P[WASTE];
          if (w.length && inR(pt, WX, BY, CW, CH)) return { group: [w[w.length - 1]] };
          for (let k = 27; k >= 0; k--) {
            const c = P[PY + k][0];
            if (c && c.delay <= 0 && inR(pt, c.tx, c.ty, CW, CH)) return free(PY + k) ? { group: [c] } : { bad: true };
          }
          return null;
        },
        pileAt(pt) {
          const sel = T.sel && T.sel.group[0];
          if (sel && sel.r === 13 && inR(pt, RX, BY, CW, CH)) return GONE;
          const w = P[WASTE];
          if (w.length && inR(pt, WX, BY, CW, CH)) return WASTE;
          for (let k = 27; k >= 0; k--) { const c = P[PY + k][0]; if (c && inR(pt, c.tx, c.ty, CW, CH)) return PY + k; }
          return -1;
        },
        drops: () => { const a = [GONE, WASTE]; for (let k = 0; k < 28; k++) a.push(PY + k); return a; },
        zone(p) {
          if (p === GONE) return { x: RX, y: BY, w: CW, h: CH };
          if (p === WASTE) return { x: WX, y: BY, w: CW, h: CH };
          const [r, i] = RC[p - PY]; return { x: cellX(r, i), y: cellY(r), w: CW, h: CH };
        },
        can(group, p) {
          const lead = group[0];
          if (p === GONE) return lead.r === 13;
          if (p === lead.p) return false;
          const tg = p === WASTE ? P[WASTE][P[WASTE].length - 1] : P[p][0];
          return !!tg && tg !== lead && isFree(tg) && tg.r + lead.r === 13;
        },
        drop(group, p) {
          if (p === GONE) return remove([group[0]]);
          const tg = p === WASTE ? P[WASTE][P[WASTE].length - 1] : P[p][0];
          remove([group[0], tg]);
        },
        dropFail() {},
        instant: g => g[0].r === 13,
        tap
      };

      segBtns.forEach(b => b.addEventListener('click', () => {
        const n = +b.dataset.d;
        if (n === pref) return;
        pref = n; segBtns.forEach(x => x.classList.toggle('on', +x.dataset.d === n));
        api.save({ redeals: n });
        if (!moves || won) deal(); else api.toast('Redeals change with the next deal');
      }));
      q('[data-u]').addEventListener('click', undo);
      q('[data-h]').addEventListener('click', hint);
      confirmNew(api, newBtn, () => moves > 0 && !won, deal);
      api.on(window, 'keydown', e => {
        if (T.cascade && !T.cascade.done) { T.cascade.finish(); return; }
        if (e.ctrlKey && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        if (e.code === 'Space' || e.code === 'KeyD') { e.preventDefault(); draw(); }
        else if (e.code === 'KeyH') hint();
        else if (e.code === 'KeyZ' || e.code === 'KeyU' || e.code === 'Backspace') { e.preventDefault(); undo(); }
      });

      segBtns.forEach(x => x.classList.toggle('on', +x.dataset.d === pref));
      T.start();
      deal();
      root._py = { T, P, deal, hint, undo, draw, pairs, remove, freeCards, get won() { return won; }, get redeals() { return redeals; }, get score() { return score; } };
    }
  });
})();
