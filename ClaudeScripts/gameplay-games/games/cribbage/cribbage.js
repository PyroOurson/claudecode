(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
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

  const cbR = f => f % 13 + 1, cbS = f => (f / 13) | 0, cbV = f => Math.min(f % 13 + 1, 10);

  function cbCount(hand, st, crib) {
    const all = hand.concat(st), R = all.map(cbR), S = all.map(cbS), V = all.map(cbV), items = [];
    for (let m = 1; m < 32; m++) {
      let sum = 0; const ix = [];
      for (let i = 0; i < 5; i++) if (m >> i & 1) { sum += V[i]; ix.push(i); }
      if (sum === 15) items.push({ pts: 2, label: 'Fifteen', ix });
    }
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) if (R[i] === R[j]) items.push({ pts: 2, label: 'Pair', ix: [i, j] });
    for (let L = 5; L >= 3; L--) {
      let found = false;
      for (let m = 1; m < 32; m++) {
        const ix = [];
        for (let i = 0; i < 5; i++) if (m >> i & 1) ix.push(i);
        if (ix.length !== L) continue;
        const rs = ix.map(i => R[i]).sort((a, b) => a - b);
        let ok = true;
        for (let i = 1; i < L; i++) if (rs[i] !== rs[i - 1] + 1) { ok = false; break; }
        if (ok) { items.push({ pts: L, label: 'Run of ' + L, ix }); found = true; }
      }
      if (found) break;
    }
    if (S[0] === S[1] && S[1] === S[2] && S[2] === S[3]) {
      if (S[4] === S[0]) items.push({ pts: 5, label: 'Flush of 5', ix: [0, 1, 2, 3, 4] });
      else if (!crib) items.push({ pts: 4, label: 'Flush', ix: [0, 1, 2, 3] });
    }
    for (let i = 0; i < 4; i++) if (R[i] === 11 && S[i] === S[4]) items.push({ pts: 1, label: 'Nobs', ix: [i, 4] });
    let total = 0;
    for (const it of items) total += it.pts;
    return { total, items };
  }

  function cbPeg(seq, count) {
    const out = [];
    if (count === 15) out.push(['Fifteen', 2, -1]);
    if (count === 31) out.push(['Thirty-one', 2, -1]);
    const last = seq[seq.length - 1];
    let n = 1;
    for (let i = seq.length - 2; i >= 0 && seq[i] === last; i--) n++;
    if (n === 2) out.push(['Pair', 2, 2]); else if (n === 3) out.push(['Pair royal', 6, 3]); else if (n === 4) out.push(['Double pair royal', 12, 4]);
    for (let L = Math.min(seq.length, 7); L >= 3; L--) {
      const sl = seq.slice(-L).sort((a, b) => a - b);
      let ok = true;
      for (let i = 1; i < L; i++) if (sl[i] !== sl[i - 1] + 1) { ok = false; break; }
      if (ok) { out.push(['Run of ' + L, L, L]); break; }
    }
    return out;
  }
  const cbPegTotal = (seq, count) => cbPeg(seq, count).reduce((a, x) => a + x[1], 0);

  function cbEngine(opt) {
    const S = { phase: 'new', dealer: 0, hn: 0, scores: [0, 0], target: opt.target || 121, over: null };
    let ev = [];
    const E = e => ev.push(e);
    const face = k => S.deck[k];
    const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    function award(seat, pts, why, ks, i) {
      if (S.phase === 'over' || pts <= 0) return S.phase === 'over';
      S.scores[seat] = Math.min(S.target, S.scores[seat] + pts);
      E({ t: 'peg', seat, pts, why, ks: ks || [], to: S.scores[seat], i });
      if (S.scores[seat] >= S.target) {
        const l = S.scores[1 - seat];
        S.over = { w: seat, l, skunk: l < 61 ? 2 : l < 91 ? 1 : 0 };
        S.phase = 'over';
        E({ t: 'win', seat, skunk: S.over.skunk });
        return true;
      }
      return false;
    }
    function newHand() {
      S.hn++; S.dealer = 1 - S.dealer;
      S.deck = shuf(Array.from({ length: 52 }, (_, i) => i));
      const pone = 1 - S.dealer;
      S.h = [[], []];
      for (let i = 0; i < 12; i++) S.h[i % 2 === 0 ? pone : S.dealer].push(i);
      S.crib = []; S.keep = [[], []]; S.starter = -1; S.pile = []; S.count = 0; S.past = [[], []]; S.hand = [[], []];
      S.discarded = [false, false]; S.turn = -1; S.cs = null; S.goSaid = false; S.step = -1;
      S.phase = 'discard';
      E({ t: 'deal', dealer: S.dealer });
    }
    const canPlay = p => S.hand[p].some(k => S.count + cbV(face(k)) <= 31);
    function endSeq(last) {
      S.pile.forEach(p => S.past[p.seat].push(p.k));
      S.pile = []; S.count = 0; S.goSaid = false;
      E({ t: 'reset' });
      if (!S.hand[0].length && !S.hand[1].length) return startCount();
      const other = 1 - last;
      S.turn = S.hand[other].length ? other : last;
    }
    function afterPlay(seat) {
      if (S.count === 31) return endSeq(seat);
      const other = 1 - seat;
      if (canPlay(other)) { S.turn = other; return; }
      if (S.hand[other].length && !S.goSaid) { S.goSaid = true; E({ t: 'go', seat: other }); }
      if (canPlay(seat)) { S.turn = seat; return; }
      const lastCard = !S.hand[0].length && !S.hand[1].length;
      if (award(seat, 1, lastCard ? 'Last card' : 'Go', [])) return;
      endSeq(seat);
    }
    function startCount() { S.phase = 'count'; S.step = -1; nextStep(); }
    function scoreItems() {
      const cs = S.cs;
      for (let i = 0; i < cs.items.length; i++) { const it = cs.items[i]; if (award(cs.seat, it.pts, it.label, it.ks, i)) return true; }
      if (!cs.items.length) E({ t: 'nil', seat: cs.seat });
      return false;
    }
    function nextStep() {
      S.step++;
      if (S.step === 3) { newHand(); return; }
      const pone = 1 - S.dealer, seat = S.step === 0 ? pone : S.dealer, what = S.step === 2 ? 'crib' : 'hand';
      const ks = (what === 'crib' ? S.crib : S.keep[seat]).slice();
      const sc = cbCount(ks.map(face), face(S.starter), what === 'crib');
      S.cs = { seat, what, ks, total: sc.total, items: sc.items.map(it => ({ pts: it.pts, label: it.label, ks: it.ix.map(i => i === 4 ? S.starter : ks[i]) })), stage: 'review', revealed: true, claim: null, missed: 0, ready: [false, false] };
      E({ t: 'show', seat, what, ks, auto: opt.counting === 'auto' });
      if (opt.counting !== 'auto') { S.cs.stage = 'claim'; S.cs.revealed = false; return; }
      scoreItems();
    }

    function act(seat, a) {
      if (S.phase === 'over' || !a) return false;
      const pone = 1 - S.dealer;
      if (a.t === 'disc') {
        if (S.phase !== 'discard' || S.discarded[seat] || !Array.isArray(a.ks) || a.ks.length !== 2 || a.ks[0] === a.ks[1]) return false;
        if (!a.ks.every(k => S.h[seat].includes(k))) return false;
        S.h[seat] = S.h[seat].filter(k => !a.ks.includes(k));
        S.keep[seat] = S.h[seat].slice();
        S.crib.push(...a.ks); S.discarded[seat] = true;
        E({ t: 'disc', seat });
        if (S.discarded[0] && S.discarded[1]) { S.phase = 'cut'; S.hand = [S.keep[0].slice(), S.keep[1].slice()]; }
        return true;
      }
      if (a.t === 'cut') {
        if (S.phase !== 'cut' || seat !== pone) return false;
        S.starter = 12 + Math.floor(Math.random() * 40);
        E({ t: 'cut', k: S.starter });
        S.phase = 'play';
        if (cbR(face(S.starter)) === 11 && award(S.dealer, 2, 'His heels', [S.starter])) return true;
        S.turn = pone;
        return true;
      }
      if (a.t === 'play') {
        if (S.phase !== 'play' || S.turn !== seat || !S.hand[seat].includes(a.k)) return false;
        const v = cbV(face(a.k));
        if (S.count + v > 31) return false;
        S.hand[seat].splice(S.hand[seat].indexOf(a.k), 1);
        S.pile.push({ k: a.k, seat }); S.count += v;
        E({ t: 'play', seat, k: a.k, count: S.count });
        const seq = S.pile.map(p => cbR(face(p.k)));
        for (const [lbl, pts, n] of cbPeg(seq, S.count)) {
          if (award(seat, pts, lbl, n < 0 ? S.pile.map(p => p.k) : S.pile.slice(-n).map(p => p.k))) return true;
        }
        afterPlay(seat);
        return true;
      }
      if (S.phase !== 'count' || !S.cs) return false;
      const cs = S.cs;
      if (a.t === 'claim') {
        if (cs.stage !== 'claim' || seat !== cs.seat) return false;
        const n = clamp(Math.floor(+a.n) || 0, 0, 29), got = Math.min(n, cs.total);
        cs.claim = n; cs.revealed = true;
        E({ t: 'claim', seat, n });
        if (award(seat, got, got ? 'Counted ' + got : '', cs.ks)) return true;
        if (opt.counting === 'muggins') { cs.stage = 'mug'; cs.missed = Math.max(0, cs.total - n); }
        else cs.stage = 'review';
        return true;
      }
      if (a.t === 'mug' || a.t === 'pass') {
        if (cs.stage !== 'mug' || seat !== 1 - cs.seat) return false;
        cs.stage = 'review';
        if (a.t === 'mug') {
          if (cs.missed > 0) { E({ t: 'muggins', seat, n: cs.missed }); if (award(seat, cs.missed, 'Muggins', cs.ks)) return true; }
          else E({ t: 'nomug', seat });
        }
        return true;
      }
      if (a.t === 'next') {
        if (cs.stage !== 'review' || cs.ready[seat]) return false;
        cs.ready[seat] = true;
        if (cs.ready[0] && cs.ready[1]) nextStep();
        return true;
      }
      return false;
    }

    function need(seat) {
      const pone = 1 - S.dealer;
      if (S.phase === 'discard') return S.discarded[seat] ? null : 'disc';
      if (S.phase === 'cut') return seat === pone ? 'cut' : null;
      if (S.phase === 'play') return S.turn === seat ? 'play' : null;
      if (S.phase === 'count' && S.cs) {
        const cs = S.cs;
        if (cs.stage === 'claim') return seat === cs.seat ? 'claim' : null;
        if (cs.stage === 'mug') return seat !== cs.seat ? 'mug' : null;
        return cs.ready[seat] ? null : 'next';
      }
      return null;
    }
    function view(seat) {
      const opp = 1 - seat, f = {}, show = S.cs ? S.cs.ks : [];
      const vis = ks => ks.forEach(k => { f[k] = face(k); });
      const inShow = k => show.includes(k);
      const z = { mine: [], opp: [], crib: [], pile: [], pm: [], po: [], show: show.slice(), st: S.starter };
      if (S.phase === 'discard') { z.mine = S.h[seat].slice(); z.opp = S.h[opp].slice(); vis(z.mine); }
      else if (S.hand) { z.mine = S.hand[seat].slice(); z.opp = S.hand[opp].slice(); vis(z.mine); }
      z.crib = S.crib.filter(k => !inShow(k));
      z.pile = S.pile.map(p => p.k); vis(z.pile);
      if (S.past) { z.pm = S.past[seat].filter(k => !inShow(k)); z.po = S.past[opp].filter(k => !inShow(k)); vis(z.pm); vis(z.po); }
      if (S.cs && S.cs.revealed || (S.cs && S.cs.stage === 'claim')) vis(show);
      if (S.starter >= 0) vis([S.starter]);
      return {
        ph: S.phase, dl: S.dealer, tn: S.turn, hn: S.hn, sc: S.scores.slice(), tg: S.target, me: seat, z, f, cnt: S.count,
        ps: S.pile.map(p => p.seat),
        cs: S.cs ? { seat: S.cs.seat, what: S.cs.what, stage: S.cs.stage, revealed: S.cs.revealed, total: S.cs.stage === 'review' ? S.cs.total : null, items: S.cs.stage === 'review' ? S.cs.items : null, claim: S.cs.claim, ready: S.cs.ready.slice() } : null,
        need: need(seat),
        ok: S.phase === 'play' && S.turn === seat ? S.hand[seat].filter(k => S.count + cbV(face(k)) <= 31) : [],
        over: S.over
      };
    }
    return {
      S, act, view, need, face,
      take() { const e = ev; ev = []; return e; },
      start(firstDealer) { S.dealer = 1 - firstDealer; newHand(); }
    };
  }

  function cbDiscardAI(level, hand, dealer) {
    const have = new Set(hand), unseen = [];
    for (let f = 0; f < 52; f++) if (!have.has(f)) unseen.push(f);
    let best = null;
    const res = [], smp = [];
    if (level > 2) for (let t = 0; t < 420; t++) {
      const a = unseen[Math.floor(Math.random() * 46)];
      let b, s2;
      do b = unseen[Math.floor(Math.random() * 46)]; while (b === a);
      do s2 = unseen[Math.floor(Math.random() * 46)]; while (s2 === a || s2 === b);
      const ra = cbR(a), rb = cbR(b), sum = cbV(a) + cbV(b);
      const w = dealer ? (ra === rb || sum === 15 ? .45 : ra === 5 || rb === 5 ? .5 : Math.abs(ra - rb) === 1 ? .7 : 1) : (ra === rb || sum === 15 ? 1.5 : ra === 5 || rb === 5 ? 1.4 : 1);
      smp.push([a, b, s2, w]);
    }
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const keep = hand.filter((_, x) => x !== i && x !== j), d1 = hand[i], d2 = hand[j];
      let h = 0;
      for (const st of unseen) h += cbCount(keep, st, false).total;
      h /= unseen.length;
      let c = 0;
      if (level > 2) {
        let ws = 0;
        for (const [a, b, s2, w] of smp) { c += w * cbCount([d1, d2, a, b], s2, true).total; ws += w; }
        c /= ws;
      } else if (level === 2) {
        const n = 90;
        for (let t = 0; t < n; t++) {
          const a = unseen[Math.floor(Math.random() * 46)];
          let b, s2;
          do b = unseen[Math.floor(Math.random() * 46)]; while (b === a);
          do s2 = unseen[Math.floor(Math.random() * 46)]; while (s2 === a || s2 === b);
          c += cbCount([d1, d2, a, b], s2, true).total;
        }
        c /= n;
      }
      const ev = h + (dealer ? c : -c) + (level === 0 ? (Math.random() - .5) * 6 : level === 1 ? (Math.random() - .5) * 1.1 : 0);
      res.push({ i, j, ev });
    }
    res.sort((a, b) => b.ev - a.ev);
    best = res[0];
    return [best.i, best.j];
  }

  function cbPlayAI(level, hand, seq, count, unseen, oppN) {
    const legal = [];
    hand.forEach((f, i) => { if (count + cbV(f) <= 31) legal.push(i); });
    if (!legal.length) return -1;
    if (legal.length === 1) return legal[0];
    const U = unseen.reduce((a, b) => a + b, 0) || 1;
    const rows = legal.map(i => {
      const r = cbR(hand[i]), v = cbV(hand[i]), ns = seq.concat(r), nc = count + v, pts = cbPegTotal(ns, nc);
      let risk = 0, none = 1;
      for (let q = 1; q <= 13; q++) {
        const cnt = unseen[q];
        if (!cnt) continue;
        const pr = Math.min(1, oppN * cnt / U);
        if (nc + Math.min(q, 10) <= 31) { risk += pr * cbPegTotal(ns.concat(q), nc + Math.min(q, 10)); none *= 1 - pr; }
      }
      const goBonus = nc >= 20 && nc < 31 ? none * .7 : 0;
      return { i, pts, score: level >= 2 ? pts - risk + goBonus - v * .02 : pts + (Math.random() - .5) * 1.2 };
    });
    if (level === 0) {
      if (Math.random() < .6) return legal[Math.floor(Math.random() * legal.length)];
      rows.sort((a, b) => b.pts - a.pts || Math.random() - .5);
      return rows[0].i;
    }
    rows.sort((a, b) => b.score - a.score);
    return rows[0].i;
  }

  const CB_RULES = `<div class="cb-rules">
<p><b>Goal.</b> Be first to peg 121 points. If you finish while the loser is under 91 it is a skunk, under 61 a double skunk.</p>
<p><b>Deal and crib.</b> Each player gets six cards and puts two face down in the crib. The crib belongs to the dealer and is counted for them at the end. The non-dealer cuts and a starter card is turned up. A Jack as starter scores 2 for the dealer (his heels).</p>
<p><b>The play.</b> The non-dealer leads. Play one card at a time, keeping the running count at 31 or less (court cards 10, Ace 1). Score 2 for reaching 15 or 31, 2 for a pair, 6 for three of a kind, 12 for four, a run of three or more scores its length (any order). 1 for Go or the last card.</p>
<p><b>The show.</b> Count each hand with the starter: each set of cards adding to 15 is 2, pairs 2, runs one per card, four of a suit in hand 4 (five with the starter 5, the crib needs all five), and the Jack of the starter's suit in hand is 1 (nobs). Non-dealer counts first, then the dealer, then the crib.</p>
<p><b>Counting.</b> Auto counts for you. Manual means you must enter your own total, and any shortfall is lost. Muggins means the opponent may claim whatever you missed.</p>
<p><b>Keys.</b> <kbd>&larr;</kbd><kbd>&rarr;</kbd> pick a card, <kbd>Enter</kbd> or <kbd>&uarr;</kbd> play or select it, <kbd>1</kbd>-<kbd>6</kbd> pick directly, digits and <kbd>+</kbd><kbd>-</kbd> set your count, <kbd>Enter</kbd> confirms.</p></div>`;

  const CB_NAMES = ['Rookie', 'Regular', 'Sharp', 'Master'];
  const CB_LVL = ['Easy', 'Medium', 'Hard', 'Hardest'];

  Ameplay.register({
    id: 'cribbage',
    title: 'Cribbage',
    category: 'Board',
    width: 960,
    blurb: 'Peg round the board to 121: fifteens, pairs, runs, the crib and the cut.',
    help: 'Tap two cards for the crib · tap a card to play it · <kbd>&larr;</kbd><kbd>&rarr;</kbd> + <kbd>Enter</kbd> · digits enter your count · Auto, Manual or Muggins counting in the menu',
    format: v => v + (v === 1 ? ' win' : ' wins'),
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="10" y="6" width="44" height="52" rx="8"/><g fill="currentColor" stroke="none"><circle cx="22" cy="16" r="1.8"/><circle cx="22" cy="23" r="1.8"/><circle cx="22" cy="30" r="1.8"/><circle cx="22" cy="37" r="1.8"/><circle cx="22" cy="44" r="1.8"/><circle cx="32" cy="16" r="1.8"/><circle cx="32" cy="23" r="1.8"/><circle cx="32" cy="30" r="1.8"/><circle cx="32" cy="37" r="1.8"/><circle cx="32" cy="44" r="1.8"/><circle cx="42" cy="16" r="1.8"/><circle cx="42" cy="23" r="1.8"/><circle cx="42" cy="30" r="1.8"/><circle cx="42" cy="37" r="1.8"/><circle cx="42" cy="44" r="1.8"/></g><path d="M32 16v14" stroke-width="3" stroke="#d1453b"/></svg>',
    css: solCss('cribbage') + `
.gm-cribbage .cb-wrap{position:relative;margin:0 auto}
.gm-cribbage .cb-wrap canvas{width:100%;display:block;touch-action:none;background:#14502e}
.gm-cribbage .cb-act{position:absolute;left:0;right:0;bottom:0;z-index:2;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 10px;padding:3px 10px;background:linear-gradient(180deg,rgba(4,26,14,0),rgba(4,26,14,.82) 40%);box-sizing:border-box}
.gm-cribbage .cb-act .g-btn:disabled{opacity:.55}
.gm-cribbage.cb-n .cb-act{padding-right:66px}
.gm-cribbage .cb-msg{font:700 14px/1.25 var(--sans);color:#fff;text-align:center;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.gm-cribbage .cb-act .g-btn.ghost{background:rgba(255,255,255,.14);border-color:rgba(255,255,255,.4);color:#fff}
.gm-cribbage .cb-step{display:inline-flex;align-items:center;gap:6px}
.gm-cribbage .cb-step b{min-width:34px;text-align:center;font:800 20px/1 var(--sans);color:#fff}
.gm-cribbage .cb-step button{width:32px;height:32px;border-radius:50%;border:1px solid var(--line);background:#fff;color:var(--ink);font:800 20px/1 var(--sans);cursor:pointer}
.gm-cribbage .cb-pane{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(6,32,18,.72);backdrop-filter:blur(3px);overflow:auto;padding:12px;z-index:3}
.gm-cribbage .cb-pane[hidden]{display:none}
.gm-cribbage .cb-box{width:min(100%,430px);background:var(--card,#fff);color:var(--ink);border-radius:18px;padding:20px 20px 16px;display:flex;flex-direction:column;gap:12px;box-shadow:0 20px 50px -20px rgba(0,0,0,.6);margin:auto}
.gm-cribbage .cb-box h3{margin:0;font:800 26px/1.1 var(--sans)}
.gm-cribbage .cb-k{margin:0;font:800 11px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--accent)}
.gm-cribbage .cb-box p{margin:0;font:600 13px/1.45 var(--sans);color:var(--ink2,var(--ink))}
.gm-cribbage .cb-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.gm-cribbage .cb-row>span{font:800 12px/1 var(--sans);color:var(--muted);text-transform:uppercase;letter-spacing:.06em}
.gm-cribbage .cb-btns{display:flex;gap:8px;flex-wrap:wrap}
.gm-cribbage .cb-btns .g-btn{flex:1 1 auto}
.gm-cribbage .cb-rules p{margin:0 0 8px}
.gm-cribbage .cb-rules kbd{font:700 11px var(--sans);border:1px solid var(--line);border-radius:5px;padding:1px 5px;margin:0 1px}
.gm-cribbage .cb-st{font:700 12px/1.4 var(--sans);color:var(--muted)}
@media (pointer:coarse){.gm-cribbage .cb-step button{width:40px;height:40px}}
`,
    mount(root, api) {
      const narrow = root.clientWidth < 620;
      const STRIP = narrow ? 54 : 46, W = narrow ? 420 : 960, H = (narrow ? 616 : 640) + STRIP;
      const CW = narrow ? 56 : 68, CH = Math.round(CW * 1.4);
      root.classList.toggle('cb-n', narrow);
      const snd = mkSnd(api);
      const saved = api.load() || {};
      const opt = { mode: saved.mode === 'online' ? 'online' : 'cpu', lvl: [0, 1, 2, 3].includes(saved.lvl) ? saved.lvl : 1, counting: ['auto', 'manual', 'muggins'].includes(saved.counting) ? saved.counting : 'auto' };
      const stats = Object.assign({ w: 0, l: 0, sk: 0 }, saved.stats);
      const saveAll = () => api.save({ mode: opt.mode, lvl: opt.lvl, counting: opt.counting, stats });

      root.innerHTML = `<div class="sol-bar">
        <div class="g-stat"><span class="k" data-n0>You</span><span class="v" data-s0>0</span></div>
        <div class="g-stat"><span class="k" data-n1>CPU</span><span class="v" data-s1>0</span></div>
        <div class="g-stat"><span class="k">Hand</span><span class="v" data-hn>0</span></div>
        <div class="sol-btns"><button type="button" class="g-btn sm ghost" data-b="rules">Rules</button><button type="button" class="g-btn sm" data-b="menu">Menu</button></div>
      </div><div class="cb-wrap"></div>`;
      const q = s => root.querySelector(s);
      q('.cb-wrap').insertAdjacentHTML('beforeend', `<div class="cb-act"><span class="cb-msg" data-m></span><span class="cb-step" hidden><button type="button" data-c="-" aria-label="Less">&minus;</button><b data-n>0</b><button type="button" data-c="+" aria-label="More">+</button></span><button type="button" class="g-btn sm" data-x="a" hidden></button><button type="button" class="g-btn sm ghost" data-x="b" hidden></button></div>`);
      const wrap = q('.cb-wrap'), msgEl = q('[data-m]'), stepEl = q('.cb-step'), numEl = q('[data-n]'), bA = q('[data-x=a]'), bB = q('[data-x=b]');
      const sEl = [q('[data-s0]'), q('[data-s1]')], nEl = [q('[data-n0]'), q('[data-n1]')], hnEl = q('[data-hn]');

      const kit = cardKit(CW, CH, ['#2b5fb0', '#10285a', '#1c3f82', 1]);
      const SC = kit.SC;
      const { canvas: cv, ctx: g, toLocal } = api.canvas(W, H, wrap);
      cv.style.width = '100%';
      wrap.style.width = `min(100%, ${W}px, calc((100dvh - var(--goff, 250px)) * ${(W / H).toFixed(4)}))`;
      const pane = document.createElement('div');
      pane.className = 'cb-pane'; pane.hidden = true; wrap.append(pane);

      const cx = narrow ? W / 2 : 236 + (W - 236 - 16) / 2;
      const B = narrow ? { x: 8, y: 6, w: W - 16, h: 112 } : { x: 14, y: 14, w: 200, h: 612 };
      const GP = narrow ? 3.4 : 5;
      const PP = narrow ? (B.w - 64 - 11 * GP) / 61 : (B.h - 74 - 11 * GP) / 61;
      const L = narrow ? {
        deck: { x: 12, y: 256 }, st: { x: 78, y: 256 }, crib: { x: 12, y: 352 }, pileX: 148, pileAvail: W - 148 - 12, pileStep: 22, pileY: 256,
        oppY: 146, oppStep: 30, meY: 536, meStep: 58, showY: 256, showStep: 58, nameOpp: 132, nameMe: 522, countY: 238,
        pastMe: { x: 12, y: 256 }, pastOpp: { x: 12, y: 256 }, panel: { x: 80, y: 350, w: W - 88, h: 124 }, popOpp: 232, popMe: 498, hand: W - 24
      } : {
        deck: { x: 252, y: 214 }, st: { x: 332, y: 214 }, crib: { x: 876, y: 0 }, pileX: 430, pileAvail: 380, pileStep: 34, pileY: 214,
        oppY: 38, oppStep: 46, meY: 522, meStep: 84, showY: 214, showStep: 82, nameOpp: 20, nameMe: 500, countY: 190,
        pastMe: { x: 252, y: 522 }, pastOpp: { x: 252, y: 38 }, panel: { x: cx - 200, y: 326, w: 400, h: 150 }, popOpp: 160, popMe: 472, hand: 560
      };
      const cribPos = dl => narrow ? L.crib : { x: L.crib.x, y: dl === 0 ? 392 : 120 };

      const hole = (side, n) => {
        const lanes = narrow ? [B.y + 30, B.y + 48, B.y + 66, B.y + 84] : [B.x + 44, B.x + 76, B.x + 124, B.x + 156];
        let inner, r;
        if (n === 0) { inner = 0; r = -1; } else if (n <= 60) { inner = 0; r = n - 1; } else if (n <= 120) { inner = 1; r = 120 - n; } else { inner = 1; r = -1; }
        const lane = side === 0 ? lanes[inner] : lanes[3 - inner];
        const along = (r + 1) * PP + Math.floor(Math.max(r, 0) / 5) * GP;
        return narrow ? { x: B.x + 34 + along, y: lane } : { x: lane, y: B.y + B.h - 30 - along };
      };
      const pegPos = (side, n) => {
        const n0 = Math.floor(n), a = hole(side, n0), b = hole(side, Math.min(121, n0 + 1)), t = n - n0;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      };

      const boardImg = (() => {
        const c = document.createElement('canvas');
        c.width = Math.round(B.w * SC); c.height = Math.round(B.h * SC);
        const d = c.getContext('2d'); d.setTransform(SC, 0, 0, SC, -B.x * SC, -B.y * SC);
        const gr = d.createLinearGradient(B.x, B.y, narrow ? B.x : B.x + B.w, narrow ? B.y + B.h : B.y);
        gr.addColorStop(0, '#d1a063'); gr.addColorStop(.5, '#b9854a'); gr.addColorStop(1, '#8f5d2e');
        d.beginPath(); d.roundRect(B.x, B.y, B.w, B.h, 14); d.fillStyle = gr; d.fill();
        d.save(); d.clip();
        for (let i = 0; i < 90; i++) {
          d.strokeStyle = Math.random() < .5 ? 'rgba(60,30,8,.10)' : 'rgba(255,235,190,.08)'; d.lineWidth = .6 + Math.random() * 1.4;
          d.beginPath();
          if (narrow) { const y = B.y + Math.random() * B.h; d.moveTo(B.x, y); d.bezierCurveTo(B.x + B.w * .3, y + 3, B.x + B.w * .6, y - 3, B.x + B.w, y + 1); } else { const x = B.x + Math.random() * B.w; d.moveTo(x, B.y); d.bezierCurveTo(x + 3, B.y + B.h * .3, x - 3, B.y + B.h * .6, x + 1, B.y + B.h); }
          d.stroke();
        }
        d.restore();
        d.lineWidth = 2; d.strokeStyle = 'rgba(70,35,8,.65)'; d.stroke();
        d.beginPath(); d.roundRect(B.x + 4, B.y + 4, B.w - 8, B.h - 8, 11); d.strokeStyle = 'rgba(255,230,170,.35)'; d.lineWidth = 1; d.stroke();
        const hr = narrow ? 1.7 : 2.7;
        const holeDot = (p, r, big) => {
          d.beginPath(); d.arc(p.x, p.y, r, 0, TAU); d.fillStyle = big ? '#2a1304' : '#3a1d08'; d.fill();
          d.beginPath(); d.arc(p.x + .4, p.y + .5, r, Math.PI * .1, Math.PI * 1.05); d.strokeStyle = 'rgba(255,225,170,.35)'; d.lineWidth = .7; d.stroke();
        };
        for (let s = 0; s < 2; s++) {
          for (let n = 1; n <= 120; n++) holeDot(hole(s, n), hr);
          holeDot(hole(s, 0), hr * 1.5, true);
          const f = hole(s, 121);
          holeDot(f, hr * 2.1, true);
          d.beginPath(); d.arc(f.x, f.y, hr * 2.9, 0, TAU); d.strokeStyle = 'rgba(255,214,120,.8)'; d.lineWidth = 1.2; d.stroke();
        }
        d.fillStyle = 'rgba(40,18,4,.7)'; d.font = `800 ${narrow ? 7 : 9}px system-ui,sans-serif`; d.textAlign = 'center'; d.textBaseline = 'middle';
        for (let k = 1; k <= 12; k++) {
          const n = k * 5;
          const o = hole(0, n), o2 = hole(1, n), i = hole(0, 60 + n), i2 = hole(1, 60 + n);
          if (n <= 60) {
            if (narrow) { d.fillText(n, o.x, o.y - 8.5); d.fillText(n, o2.x, o2.y + 9); } else { d.fillText(n, o.x - 14, o.y); d.fillText(n, o2.x + 14, o2.y); }
          }
          const m = { x: (i.x + i2.x) / 2, y: (i.y + i2.y) / 2 };
          if (60 + n <= 120) d.fillText(60 + n, m.x, m.y);
        }
        const line = (nLo, nHi, label) => {
          const a = hole(0, nLo), b = hole(0, nHi), c2 = hole(1, nHi), a2 = hole(1, nLo);
          const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mx2 = (a2.x + c2.x) / 2, my2 = (a2.y + c2.y) / 2;
          d.save(); d.strokeStyle = 'rgba(150,25,25,.85)'; d.lineWidth = 1.6; d.setLineDash([5, 3]);
          d.beginPath();
          if (narrow) { d.moveTo(mx, B.y + 14); d.lineTo(mx2, B.y + B.h - 14); } else { d.moveTo(B.x + 14, my); d.lineTo(B.x + B.w - 14, my2); }
          d.stroke(); d.restore();
          d.fillStyle = 'rgba(150,25,25,.95)'; d.font = `900 ${narrow ? 8 : 10}px system-ui,sans-serif`;
          if (narrow) d.fillText(label, mx, B.y + 8); else d.fillText(label, B.x + B.w / 2, my - 10);
        };
        line(90, 91, 'SKUNK');
        const t1 = hole(0, 60), t2 = hole(0, 61);
        d.save(); d.strokeStyle = 'rgba(150,25,25,.85)'; d.lineWidth = 1.6; d.setLineDash([5, 3]); d.beginPath();
        if (narrow) { const x = (t1.x + t2.x) / 2 + PP * .5 + GP / 2; d.moveTo(x, B.y + 14); d.lineTo(x, B.y + B.h - 14); d.stroke(); d.restore(); d.fillStyle = 'rgba(150,25,25,.95)'; d.font = '900 8px system-ui,sans-serif'; d.fillText('DOUBLE', x, B.y + 8); } else { const y = t1.y - PP * .5 - GP * .6; d.moveTo(B.x + 14, y); d.lineTo(B.x + B.w - 14, y); d.stroke(); d.restore(); d.fillStyle = 'rgba(150,25,25,.95)'; d.font = '900 9px system-ui,sans-serif'; d.fillText('DOUBLE SKUNK', B.x + B.w / 2, y - 10); }
        return c;
      })();

      const bgImg = felt(W, H, SC, null, ['#1f7a47', '#176238', '#0d3d22']);

      const K = Array.from({ length: 52 }, (_, k) => ({ k, x: L.deck.x, y: L.deck.y, tx: L.deck.x, ty: L.deck.y, fl: 0, tfl: 0, face: -1, lift: 0, delay: 0, z: 0, zone: 'deck', fly: false }));
      const D = {
        v: null, me: 0, names: ['You', 'CPU'], sc: [0, 0], peg: [{ a: 0, b: 0, tf: 0 }, { a: 0, b: 0, tf: 0 }], keep: null, ps: {}, cnt: 0, showOn: false, shown: 1e9, hi: [], msg: '',
        sel: [], cur: 0, hover: -1, collect: 0, dealT: -1, num: 0, won: null, ended: false, shake: {}, drag: null, clock: 0
      };
      const Q = [], pops = [];
      let busy = 0, cur = null, scene = 'title', paused = false, eng = null, cpuT = 0, role = 'local', tok = 0, uiSig = '', guestId = null, hooked = false, lastDing = 0, lastPegTick = 0, lastLand = 0;
      let online = { names: ['You', 'Guest'], ids: [null, null] };
      const side = seat => seat === D.me ? 0 : 1;
      const nm = seat => D.names[seat] || 'Player';

      const popAt = (sd, txt, col) => pops.push({ t: 0, txt, x: cx, y: sd === 0 ? L.popMe : L.popOpp, col: col || '#ffe08a' });

      function hardSync(v) {
        Q.length = 0; cur = null; busy = 0; pops.length = 0;
        D.v = v; D.me = v.me; D.keep = null; D.collect = 0; D.dealT = -1; D.hi = []; D.sel = [];
        D.cnt = v.cnt; D.sc = v.sc.slice(); D.showOn = !!v.cs; D.shown = 1e9; D.ps = {};
        v.z.pile.forEach((k, i) => { D.ps[k] = v.ps[i]; });
        for (let s = 0; s < 2; s++) { const p = D.peg[side(s)]; p.a = p.tf = v.sc[s]; p.b = Math.max(0, v.sc[s] - 1); }
        targets(0);
        K.forEach(c => { c.x = c.tx; c.y = c.ty; c.fl = c.tfl; c.delay = 0; });
        refreshHead();
      }
      function refreshHead() {
        const v = D.v;
        nEl[0].textContent = nm(D.me); nEl[1].textContent = nm(1 - D.me);
        sEl[0].textContent = D.sc[D.me]; sEl[1].textContent = D.sc[1 - D.me];
        hnEl.textContent = v ? v.hn : 0;
        api.score(D.sc[D.me]);
      }

      const rankSuitKey = (v, k) => { const f = v.f[k]; return f == null ? 99 : (f % 13) * 4 + ((f / 13) | 0); };

      function targets(dt) {
        const v = D.v;
        const set = (c, zone, x, y, up, z) => { c.zone = zone; c.tx = x; c.ty = y; c.tfl = up && c.face >= 0 ? 1 : 0; c.z = z; };
        if (!v) { K.forEach((c, i) => set(c, 'deck', L.deck.x, L.deck.y, false, i)); return; }
        const zs = v.z, cs = v.cs;
        K.forEach(c => { const f = v.f[c.k]; if (f != null) c.face = f; });
        if (D.collect > 0) { K.forEach((c, i) => set(c, 'deck', L.deck.x, L.deck.y, false, i)); return; }
        const taken = new Set();
        const put = (ids, fn) => ids.forEach((k, i) => { taken.add(k); fn(K[k], i, ids.length); });
        const dl = v.dl;
        const pile = D.keep || zs.pile;
        const pset = new Set(pile), pastM = zs.pm.filter(k => !pset.has(k)), pastO = zs.po.filter(k => !pset.has(k)), cribL = zs.crib.slice();
        let showIds = zs.show.slice();
        if (cs && !D.showOn) {
          if (cs.what === 'crib') cribL.push(...showIds); else (cs.seat === v.me ? pastM : pastO).push(...showIds);
          showIds = [];
        }
        const myCards = zs.mine.filter(k => !pile.includes(k));
        const sorted = myCards.slice().sort((a, b) => rankSuitKey(v, a) - rankSuitKey(v, b));
        const n = sorted.length, step = n > 1 ? Math.min(L.meStep, (L.hand - CW) / (n - 1)) : 0, x0 = cx - (CW + (n - 1) * step) / 2;
        const playOk = v.need === 'play' ? v.ok : null;
        put(sorted, (c, i) => {
          const lifted = D.sel.includes(c.k), hv = D.hover === c.k || (D.cur === i && D.kb);
          set(c, 'mine', x0 + i * step, L.meY - (lifted ? 20 : 0) - (hv && !lifted ? 8 : 0), true, 200 + i);
          c.dim = playOk && !playOk.includes(c.k);
        });
        const oo = zs.opp.filter(k => !pile.includes(k)), on = oo.length, ostep = on > 1 ? Math.min(L.oppStep, (L.hand - CW) / (on - 1)) : 0, ox = cx - (CW + (on - 1) * ostep) / 2;
        put(oo, (c, i) => { set(c, 'opp', ox + i * ostep, L.oppY, false, 100 + i); c.dim = false; });
        const pn = pile.length, pstep = pn > 1 ? Math.min(L.pileStep, (L.pileAvail - CW) / (pn - 1)) : 0;
        put(pile, (c, i) => { const sd = D.ps[c.k]; set(c, 'pile', L.pileX + i * pstep, L.pileY + (sd === v.me ? 9 : -9), true, 150 + i); c.dim = false; });
        const cp = cribPos(dl === v.me ? 0 : 1);
        put(cribL, (c, i) => { set(c, 'crib', cp.x + Math.min(i, 3) * 1.4, cp.y + Math.min(i, 3) * 1.4, false, 20 + i); c.dim = false; });
        put(pastM, (c, i) => { set(c, 'past', L.pastMe.x + (i % 6) * .6, L.pastMe.y + (i % 6) * .6, false, 10 + i); c.dim = false; });
        put(pastO, (c, i) => { set(c, 'past', L.pastOpp.x + (i % 6) * .6, L.pastOpp.y + (i % 6) * .6, false, 10 + i); c.dim = false; });
        const showAll = D.showOn && showIds.length && zs.st >= 0 ? showIds.concat(zs.st) : showIds;
        const sn = showAll.length, sx0 = cx - (CW + (sn - 1) * L.showStep) / 2;
        put(showAll, (c, i) => { set(c, 'show', sx0 + i * L.showStep, L.showY - (D.hi.includes(c.k) ? 16 : 0), true, 300 + i); c.dim = false; });
        if (zs.st >= 0 && !taken.has(zs.st)) { taken.add(zs.st); set(K[zs.st], 'st', L.st.x, L.st.y, true, 120); K[zs.st].dim = false; }
        K.forEach(c => { if (!taken.has(c.k)) { set(c, 'deck', L.deck.x, L.deck.y, false, c.k % 8); c.dim = false; } });
        if (D.drag && D.drag.moved) { const c = K[D.drag.k]; c.tx = D.drag.x - CW / 2; c.ty = D.drag.y - CH / 2; c.z = 400; c.x = c.tx; c.y = c.ty; }
      }

      function moveCards(dt) {
        for (const c of K) {
          if (c.delay > 0) { c.delay -= dt; continue; }
          const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.abs(dx) + Math.abs(dy), f = 1 - Math.exp(-dt * 13);
          if (d > 40) c.fly = true;
          if (d < .4) { c.x = c.tx; c.y = c.ty; if (c.fly) { c.fly = false; if (c.zone !== 'deck' && D.clock - lastLand > .05) { lastLand = D.clock; snd.card(); } } } else { c.x += dx * f; c.y += dy * f; }
          const df = c.tfl - c.fl;
          if (df) { const s = 7 * dt; c.fl = Math.abs(df) < s ? c.tfl : c.fl + Math.sign(df) * s; }
        }
      }

      function drawCard(c) {
        const s = Math.abs(Math.cos(c.fl * Math.PI)), up = c.fl > .5 && c.face >= 0;
        const spr = up ? kit.faces[c.face] : kit.back, sh = kit.shadow;
        const moving = Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) > 3;
        g.save();
        g.translate(c.x + CW / 2, c.y + CH / 2);
        if (moving || (D.drag && D.drag.moved && D.drag.k === c.k)) { const l = kit.lift; g.drawImage(l.cvs, -CW / 2 - l.pad, -CH / 2 - l.pad + 5, CW + 2 * l.pad, CH + 2 * l.pad); } else g.drawImage(sh.cvs, -CW / 2 - sh.pad, -CH / 2 - sh.pad + 1, CW + 2 * sh.pad, CH + 2 * sh.pad);
        const sk = D.shake[c.k];
        if (sk > 0) g.translate(Math.sin(sk * 60) * 5, 0);
        g.scale(Math.max(.02, s), 1);
        g.drawImage(spr, -CW / 2 - kit.PAD, -CH / 2 - kit.PAD, CW + 2 * kit.PAD, CH + 2 * kit.PAD);
        if (c.dim) { g.fillStyle = 'rgba(10,20,40,.38)'; g.beginPath(); g.roundRect(-CW / 2, -CH / 2, CW, CH, kit.R); g.fill(); }
        if (D.sel.includes(c.k) || D.hi.includes(c.k)) { g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.beginPath(); g.roundRect(-CW / 2 + 1, -CH / 2 + 1, CW - 2, CH - 2, kit.R); g.stroke(); }
        g.restore();
      }

      function drawPeg(sd, n, back, col, t) {
        const p = pegPos(sd, n), r = back ? (narrow ? 2.4 : 3.6) : (narrow ? 3.2 : 4.8);
        const act = !back && Math.abs(D.peg[sd].a - D.peg[sd].tf) > .05, lift = act ? 3 : 0;
        g.beginPath(); g.ellipse(p.x + 1, p.y + 2, r, r * .8, 0, 0, TAU); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill();
        const gr = g.createRadialGradient(p.x - r * .35, p.y - r * .35 - lift, r * .2, p.x, p.y - lift, r * 1.15);
        gr.addColorStop(0, '#fff'); gr.addColorStop(.35, col[0]); gr.addColorStop(1, col[1]);
        g.beginPath(); g.arc(p.x, p.y - lift, r, 0, TAU); g.fillStyle = gr; g.fill();
        g.lineWidth = 1; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke();
      }

      function drawTable(dt) {
        g.drawImage(bgImg, 0, 0, W, H);
        g.drawImage(boardImg, B.x, B.y, B.w, B.h);
        const v = D.v;
        const cols = [['#ff6a5e', '#a31d17'], ['#6fa6ff', '#1c4aa6']];
        for (let sd = 0; sd < 2; sd++) {
          const p = D.peg[sd];
          drawPeg(sd, Math.min(121, p.b), true, cols[sd], 0);
          drawPeg(sd, Math.min(121, p.a), false, cols[sd], 0);
        }
        g.font = `800 ${narrow ? 9 : 11}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        for (let sd = 0; sd < 2; sd++) {
          const seat = sd === 0 ? D.me : 1 - D.me, h = hole(sd, 0);
          g.fillStyle = sd ? '#173a7a' : '#8a1a14';
          if (narrow) g.fillText(nm(seat).slice(0, 8), B.x + 20, sd ? B.y + 75 : B.y + 39); else g.fillText(nm(seat).slice(0, 10), sd ? B.x + 140 : B.x + 60, B.y + 20);
        }
        if (!v) return;
        const dl = v.dl, fnt = narrow ? 12 : 14;
        const nameTag = (txt, x, y, sd, active, dealer) => {
          g.font = `800 ${fnt}px system-ui,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
          const w = g.measureText(txt).width;
          g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(x - 8, y - 12, w + 16 + 52, 24, 12); g.fill();
          g.fillStyle = sd === 0 ? '#ff8a80' : '#8fb7ff'; g.beginPath(); g.arc(x + 2, y, 4, 0, TAU); g.fill();
          g.fillStyle = '#fff'; g.fillText(txt, x + 12, y);
          g.fillStyle = '#ffe08a'; g.fillText(D.sc[sd === 0 ? D.me : 1 - D.me], x + 12 + w + 8, y);
          if (active) { g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.beginPath(); g.roundRect(x - 8, y - 12, w + 16 + 52, 24, 12); g.stroke(); }
          if (dealer) {
            const dx = x + w + 16 + 52 + 14;
            g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(dx, y, 11, 0, TAU); g.fill();
            g.fillStyle = '#4a3200'; g.font = '900 12px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('D', dx, y + 1);
          }
        };
        const turn = v.ph === 'play' ? v.tn : v.ph === 'count' && v.cs ? (v.cs.stage === 'claim' ? v.cs.seat : -1) : -1;
        nameTag(nm(1 - v.me), narrow ? 12 : L.pastOpp.x + 80, L.nameOpp, 1, turn === 1 - v.me, dl !== v.me);
        nameTag(nm(v.me), narrow ? 12 : L.pastMe.x + 80, L.nameMe, 0, turn === v.me, dl === v.me);
        const cp = cribPos(dl === v.me ? 0 : 1);
        g.fillStyle = 'rgba(255,255,255,.4)'; g.font = `800 ${narrow ? 9 : 11}px system-ui,sans-serif`; g.textAlign = 'center';
        g.fillText('CRIB', cp.x + CW / 2, cp.y - 8 + (narrow ? 0 : 0));
        g.fillText('DECK', L.deck.x + CW / 2, L.deck.y - 8);
        g.beginPath(); g.roundRect(L.st.x + .5, L.st.y + .5, CW - 1, CH - 1, kit.R); g.fillStyle = 'rgba(0,0,0,.14)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.stroke();
        g.beginPath(); g.roundRect(cp.x + .5, cp.y + .5, CW - 1, CH - 1, kit.R); g.fillStyle = 'rgba(0,0,0,.14)'; g.fill(); g.stroke();
        for (let i = 3; i >= 0; i--) g.drawImage(kit.back, L.deck.x - i * 1.3 - kit.PAD, L.deck.y - i * 1.3 - kit.PAD, CW + 2 * kit.PAD, CH + 2 * kit.PAD);
        if (v.need === 'cut') { g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.globalAlpha = .5 + .5 * Math.sin(D.clock * 6); g.beginPath(); g.roundRect(L.deck.x - 3, L.deck.y - 3, CW + 6, CH + 6, kit.R + 2); g.stroke(); g.globalAlpha = 1; }
        if (v.ph === 'play' || (v.ph === 'count' && false)) {
          g.fillStyle = 'rgba(0,0,0,.45)'; const tw = narrow ? 110 : 150;
          g.beginPath(); g.roundRect(L.pileX, L.countY - 12, tw, 24, 12); g.fill();
          g.fillStyle = '#ffe08a'; g.font = `900 ${narrow ? 15 : 18}px system-ui,sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle';
          g.fillText('Count  ' + D.cnt, L.pileX + 14, L.countY + 1);
        }
        const order = K.slice().sort((a, b) => a.z - b.z);
        const skipRest = c => c.zone === 'deck' && c.x === c.tx && c.y === c.ty && c.fl === 0;
        for (const c of order) if (!skipRest(c)) drawCard(c);
        if (v.ph === 'count' && v.cs && D.showOn) drawPanel(v);
        for (let i = pops.length - 1; i >= 0; i--) {
          const p = pops[i]; p.t += dt;
          if (p.t > 1.5) { pops.splice(i, 1); continue; }
          g.globalAlpha = Math.min(1, (1.5 - p.t) * 2); g.font = `900 ${narrow ? 20 : 26}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.lineWidth = 5; g.strokeStyle = 'rgba(20,10,0,.75)'; g.strokeText(p.txt, p.x, p.y - p.t * 26); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y - p.t * 26);
          g.globalAlpha = 1;
        }
      }

      function drawPanel(v) {
        const cs = v.cs, P = L.panel;
        g.fillStyle = 'rgba(8,28,18,.78)'; g.beginPath(); g.roundRect(P.x, P.y, P.w, P.h, 14); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.stroke();
        g.textBaseline = 'middle';
        const who = cs.what === 'crib' ? nm(v.dl) + '’s crib' : nm(cs.seat) + '’s hand';
        g.fillStyle = '#fff'; g.font = `800 ${narrow ? 13 : 15}px system-ui,sans-serif`; g.textAlign = 'left';
        g.fillText(who, P.x + 14, P.y + 18);
        if (!cs.items) {
          g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `600 ${narrow ? 12 : 13}px system-ui,sans-serif`;
          g.fillText(cs.stage === 'claim' ? 'Count the cards and claim your points' : cs.stage === 'mug' ? 'Counted ' + cs.claim + '. Anything missed?' : '', P.x + 14, P.y + 44);
          return;
        }
        const items = cs.items.slice(0, Math.min(D.shown, cs.items.length)), grp = [];
        for (const it of items) { const o = grp.find(x => x.l === it.label); if (o) { o.n++; o.p += it.pts; } else grp.push({ l: it.label, n: 1, p: it.pts }); }
        const lh = narrow ? 17 : 20;
        grp.forEach((o, i) => {
          const y = P.y + 42 + i * lh;
          g.fillStyle = '#fff'; g.font = `700 ${narrow ? 12 : 14}px system-ui,sans-serif`; g.textAlign = 'left';
          g.fillText(o.l + (o.n > 1 ? '  ×' + o.n : ''), P.x + 14, y);
          g.textAlign = 'right'; g.fillStyle = '#ffe08a'; g.fillText('+' + o.p, P.x + P.w - 14, y);
        });
        if (!items.length && D.shown >= cs.items.length) { g.fillStyle = 'rgba(255,255,255,.8)'; g.textAlign = 'left'; g.font = `700 ${narrow ? 13 : 15}px system-ui,sans-serif`; g.fillText('Nineteen · no points', P.x + 14, P.y + 44); }
        if (D.shown >= cs.items.length) {
          g.textAlign = 'right'; g.fillStyle = '#ffd34d'; g.font = `900 ${narrow ? 16 : 20}px system-ui,sans-serif`;
          g.fillText(cs.total + (cs.total === 1 ? ' point' : ' points'), P.x + P.w - 14, P.y + 18);
        }
      }

      function pegStep(dt) {
        for (let sd = 0; sd < 2; sd++) {
          const p = D.peg[sd];
          if (p.a < p.tf) {
            const na = Math.min(p.tf, p.a + 24 * dt);
            if (Math.floor(na) > Math.floor(p.a) && D.clock - lastPegTick > .04) { lastPegTick = D.clock; snd.peg(); }
            p.a = na;
          } else if (p.a > p.tf) p.a = p.tf;
        }
      }

      function wait(s) { busy = Math.max(busy, s); }
      function runEvent(e) {
        D.hi = [];
        if (e.t === 'deal') {
          D.collect = .5; D.dealT = 0; D.showOn = false; D.keep = null; D.cnt = 0; D.sel = []; D.msg = '';
          snd.shuffle(); wait(.5 + 12 * .07 + .55);
        } else if (e.t === 'disc') { snd.card(); wait(.3); }
        else if (e.t === 'cut') { snd.flip(); D.msg = ''; wait(.9); }
        else if (e.t === 'play') { D.ps[e.k] = e.seat; D.cnt = e.count; wait(.5); }
        else if (e.t === 'peg') {
          const p = D.peg[side(e.seat)];
          p.b = Math.min(121, Math.max(p.b, Math.floor(p.tf))); p.tf = e.to; D.sc[e.seat] = e.to;
          if (e.ks && e.ks.length) D.hi = e.ks.slice();
          popAt(side(e.seat), '+' + e.pts + ' ' + (e.why || ''), '#ffe08a');
          if (e.i != null) D.shown = e.i + 1;
          snd.ding(e.pts); refreshHead();
          wait(clamp(.55 + e.pts * .09, .7, 1.7));
        } else if (e.t === 'go') { popAt(side(e.seat), 'Go', '#fff'); wait(.55); }
        else if (e.t === 'reset') { D.keep = null; D.cnt = 0; snd.sweep(); wait(.55); }
        else if (e.t === 'show') { D.showOn = true; D.shown = e.auto ? 0 : 1e9; D.cnt = 0; snd.flip(); wait(1); }
        else if (e.t === 'claim') { popAt(side(e.seat), 'Counts ' + e.n, '#fff'); snd.pick(); wait(.8); }
        else if (e.t === 'nil') { popAt(side(e.seat), 'Nineteen', '#fff'); wait(.7); }
        else if (e.t === 'muggins') { popAt(side(e.seat), 'Muggins! +' + e.n, '#ff9d8a'); snd.nope(); wait(.9); }
        else if (e.t === 'nomug') { popAt(side(e.seat), 'Nothing missed', '#fff'); wait(.7); }
        else if (e.t === 'win') { D.won = e; snd.fanfare(); wait(1.4); }
      }

      function pump(dt) {
        if (busy > 0) busy -= dt;
        if (D.collect > 0) {
          D.collect -= dt;
          if (D.collect <= 0) {
            D.collect = 0;
            K.forEach(c => { c.delay = 0; });
            const z = D.v ? D.v.z : null;
            if (z) {
              const ids = z.mine.concat(z.opp);
              ids.sort((a, b) => a - b).forEach((k, i) => { K[k].delay = i * .07; });
              snd.deal(12);
            }
          }
        }
        while (busy <= 0 && D.collect <= 0) {
          if (!cur) {
            if (!Q.length) break;
            const en = Q.shift(), v = en.v;
            const hasReset = en.es.some(e => e.t === 'reset');
            const old = D.keep || (D.v ? D.v.z.pile.slice() : []);
            if (v.z.pile.length) v.z.pile.forEach((k, i) => { D.ps[k] = v.ps[i]; });
            D.v = v; D.me = v.me;
            if (hasReset) D.keep = old.concat(en.es.filter(e => e.t === 'play').map(e => e.k));
            cur = { es: en.es, i: 0 };
            D.sel = D.sel.filter(k => v.z.mine.includes(k));
            refreshHead();
          }
          if (cur.i >= cur.es.length) { cur = null; continue; }
          runEvent(cur.es[cur.i++]);
        }
      }
      const idle = () => !cur && !Q.length && busy <= 0 && D.collect <= 0;

      function healScores() {
        const v = D.v;
        if (!v || !idle()) return;
        for (let s = 0; s < 2; s++) if (D.sc[s] !== v.sc[s]) { D.sc[s] = v.sc[s]; D.peg[side(s)].tf = v.sc[s]; }
        if (D.keep) D.keep = null;
        if (D.shown < 1e9 && v.cs && v.cs.items && D.shown < v.cs.items.length) D.shown = 1e9;
      }

      function uiNow() {
        const v = D.v;
        let m = '', a = null, b = null, step = false, dis = false;
        if (scene !== 'game' || !v) { return { m, a, b, step }; }
        const ok = idle() && !D.won && !paused;
        const need = ok ? v.need : null, opp = nm(1 - v.me);
        if (D.won || v.over) m = 'Game over';
        else if (!ok) m = D.msg || (v.ph === 'play' ? 'Count ' + D.cnt : '');
        else if (v.ph === 'discard') {
          if (need === 'disc') { m = narrow ? 'Pick 2 for the crib' : (v.dl === v.me ? 'Your' : opp + '’s') + ' crib · choose 2 cards'; a = 'Put in crib'; dis = D.sel.length !== 2; } else m = 'Waiting for ' + opp + ' to discard';
        } else if (v.ph === 'cut') {
          if (need === 'cut') { m = 'Cut the deck'; a = 'Cut'; } else m = nm(1 - v.dl) + ' is cutting';
        } else if (v.ph === 'play') {
          m = need === 'play' ? 'Your turn · count ' + D.cnt : opp + '’s turn · count ' + D.cnt;
        } else if (v.ph === 'count' && v.cs) {
          const cs = v.cs;
          if (cs.stage === 'claim') {
            if (need === 'claim') { m = narrow ? 'Your count' : 'Count your ' + (cs.what === 'crib' ? 'crib' : 'hand'); a = 'Claim ' + D.num; step = true; } else m = nm(cs.seat) + ' is counting…';
          } else if (cs.stage === 'mug') {
            if (need === 'mug') { m = nm(cs.seat) + ' counts ' + cs.claim; a = 'Muggins!'; b = 'Fine'; } else m = nm(1 - cs.seat) + ' is checking';
          } else {
            m = (cs.what === 'crib' ? nm(v.dl) + '’s crib' : nm(cs.seat) + '’s hand') + ' · ' + cs.total + (cs.total === 1 ? ' point' : ' points');
            if (need === 'next') a = 'Continue'; else if (ok) m += ' · waiting for ' + opp;
          }
        }
        return { m, a, b, step, dis };
      }
      function refreshUI(force) {
        const u = uiNow(), sig = JSON.stringify([u, D.num, D.sel.length]);
        if (sig === uiSig && !force) return;
        uiSig = sig;
        msgEl.textContent = u.m;
        stepEl.hidden = !u.step; numEl.textContent = D.num;
        bA.hidden = !u.a; bB.hidden = !u.b;
        if (u.a) { bA.textContent = u.a; bA.disabled = !!u.dis; }
        if (u.b) bB.textContent = u.b;
      }

      function send(a) {
        if (!D.v || !idle()) return false;
        if (role === 'guest') { api.net.send({ t: 'act', a }); return true; }
        if (!eng) return false;
        const ok = eng.act(D.me, a);
        if (ok) flush();
        return ok;
      }
      function flush() {
        const es = eng.take();
        Q.push({ es, v: eng.view(D.me) });
        if (role === 'host' && guestId) api.net.sendTo(guestId, { t: 'ev', es, v: eng.view(1) });
      }

      function activateCard(k) {
        const v = D.v;
        if (!v || !idle() || paused) return;
        if (v.need === 'disc') {
          const i = D.sel.indexOf(k);
          if (i >= 0) D.sel.splice(i, 1); else { D.sel.push(k); if (D.sel.length > 2) D.sel.shift(); }
          snd.pick();
        } else if (v.need === 'play') {
          if (v.ok.includes(k)) { D.sel = []; send({ t: 'play', k }); } else { D.shake[k] = .35; snd.nope(); api.toast('That would go over 31'); }
        }
      }
      function press(which) {
        const v = D.v;
        if (!v || !idle() || paused) return;
        const need = v.need;
        if (which === 'a') {
          if (need === 'disc' && D.sel.length === 2) { const ks = D.sel.slice(); D.sel = []; send({ t: 'disc', ks }); }
          else if (need === 'cut') send({ t: 'cut' });
          else if (need === 'claim') { const n = D.num; D.num = 0; send({ t: 'claim', n }); }
          else if (need === 'mug') send({ t: 'mug' });
          else if (need === 'next') send({ t: 'next' });
        } else if (need === 'mug') send({ t: 'pass' });
      }

      function cardAt(x, y) {
        const v = D.v;
        if (!v) return -1;
        const mine = K.filter(c => c.zone === 'mine').sort((a, b) => b.z - a.z);
        for (const c of mine) if (x >= c.x && x <= c.x + CW && y >= c.y && y <= c.y + CH) return c.k;
        return -1;
      }
      let down = null;
      api.on(cv, 'pointerdown', e => {
        if (e.button > 0 || scene !== 'game') return;
        e.preventDefault(); audio();
        const p = toLocal(e), v = D.v;
        if (!v || !idle() || paused) return;
        if (v.need === 'cut' && p.x >= L.deck.x - 6 && p.x <= L.deck.x + CW + 6 && p.y >= L.deck.y - 6 && p.y <= L.deck.y + CH + 6) { press('a'); return; }
        const k = cardAt(p.x, p.y);
        if (k < 0) return;
        down = { k, sx: p.x, sy: p.y };
        D.drag = { k, x: p.x, y: p.y, moved: false };
        try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      });
      api.on(cv, 'pointermove', e => {
        const p = toLocal(e);
        if (down) {
          D.drag.x = p.x; D.drag.y = p.y;
          if (!D.drag.moved && Math.hypot(p.x - down.sx, p.y - down.sy) > 8) D.drag.moved = true;
        } else if (e.pointerType === 'mouse' && scene === 'game') { D.hover = idle() ? cardAt(p.x, p.y) : -1; D.kb = false; }
      });
      const up = e => {
        if (!down) return;
        const d = D.drag, k = down.k, p = toLocal(e);
        down = null; D.drag = null;
        if (!d.moved || p.y < L.meY - 46) activateCard(k);
      };
      api.on(cv, 'pointerup', up);
      api.on(cv, 'pointercancel', () => { down = null; D.drag = null; });
      api.on(cv, 'pointerleave', () => { D.hover = -1; });
      api.on(bA, 'click', () => press('a'));
      api.on(bB, 'click', () => press('b'));
      api.on(stepEl, 'click', e => {
        const b = e.target.closest('[data-c]');
        if (!b) return;
        D.num = clamp(D.num + (b.dataset.c === '+' ? 1 : -1), 0, 29); snd.pick();
      });
      api.on(window, 'keydown', e => {
        if (scene !== 'game' || !pane.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
        const v = D.v;
        if (!v) return;
        const mine = K.filter(c => c.zone === 'mine').sort((a, b) => a.x - b.x);
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          if (!mine.length) return;
          D.kb = true; D.cur = clamp(D.cur + (e.key === 'ArrowRight' ? 1 : -1), 0, mine.length - 1); D.hover = mine[D.cur].k; e.preventDefault();
        } else if (v.need === 'claim' && /^[0-9]$/.test(e.key)) {
          const n = D.numTyped ? D.num * 10 + +e.key : +e.key; D.num = n > 29 ? +e.key : n; D.numTyped = true; e.preventDefault();
        } else if (v.need === 'claim' && (e.key === '+' || e.key === '=' || e.key === '-')) {
          D.numTyped = false; D.num = clamp(D.num + (e.key === '-' ? -1 : 1), 0, 29); e.preventDefault();
        } else if (v.need === 'claim' && e.key === 'Backspace') { D.num = Math.floor(D.num / 10); e.preventDefault(); }
        else if (/^[1-9]$/.test(e.key) && (v.need === 'disc' || v.need === 'play')) {
          const c = mine[+e.key - 1];
          if (c) { D.kb = true; D.cur = +e.key - 1; activateCard(c.k); }
        } else if (e.key === 'ArrowUp' || ((e.key === 'Enter' || e.key === ' ') && (v.need === 'disc' || v.need === 'play') && D.kb && mine[D.cur])) {
          const c = mine[D.cur];
          if (c && (v.need === 'disc' || v.need === 'play')) { activateCard(c.k); e.preventDefault(); }
        } else if (e.key === 'Enter' || e.key === ' ') {
          if (!bA.hidden && !bA.disabled) { press('a'); e.preventDefault(); }
        } else if ((e.key === 'm' || e.key === 'M') && v.need === 'mug') press('a');
        else if ((e.key === 'n' || e.key === 'N') && v.need === 'mug') press('b');
        if (v.need !== 'claim') D.numTyped = false;
      });

      let paneFn = null;
      function showPane(html, fn) { pane.innerHTML = html; pane.hidden = false; pane.scrollTop = 0; paneFn = fn; }
      function hidePane() { pane.hidden = true; pane.innerHTML = ''; paneFn = null; }
      api.on(pane, 'click', e => {
        const b = e.target.closest('[data-a]');
        if (!b || !paneFn) return;
        snd.pick(); audio();
        paneFn(b.dataset.a, b);
      });
      const seg = (k, vals, labels) => `<div class="sol-seg" data-k="${k}">${vals.map((v, i) => `<button type="button" data-a="seg" data-v="${v}" class="${String(opt[k]) === String(v) ? 'on' : ''}">${labels[i]}</button>`).join('')}</div>`;
      function segClick(b, again) {
        const k = b.parentNode.dataset.k, raw = b.dataset.v;
        opt[k] = /^\d+$/.test(raw) ? +raw : raw;
        saveAll(); again();
      }
      function statLine() { return stats.w + stats.l ? `Record vs CPU: ${stats.w} won, ${stats.l} lost${stats.sk ? ', ' + stats.sk + ' skunk' + (stats.sk > 1 ? 's' : '') + ' inflicted' : ''}` : 'Play to 121. Skunk line at 91.'; }
      function title() {
        scene = 'title'; tok++; eng = null; role = 'local'; guestId = null; paused = false;
        Q.length = 0; cur = null; busy = 0; D.v = null; D.won = null; D.ended = false; pops.length = 0; D.sc = [0, 0];
        D.peg.forEach(p => { p.a = p.b = p.tf = 0; });
        refreshHead(); refreshUI(true);
        showPane(`<div class="cb-box"><p class="cb-k">Card game</p><h3>Cribbage</h3>
<div class="cb-row"><span>Play</span>${seg('mode', ['cpu', 'online'], ['vs CPU', 'Online'])}</div>
${opt.mode === 'cpu' ? `<div class="cb-row"><span>Opponent</span>${seg('lvl', [0, 1, 2, 3], CB_LVL)}</div>` : ''}
<div class="cb-row"><span>Counting</span>${seg('counting', ['auto', 'manual', 'muggins'], ['Auto', 'Manual', 'Muggins'])}</div>
<p class="cb-st">${opt.counting === 'auto' ? 'Hands are counted for you.' : opt.counting === 'manual' ? 'You count your own hands. Missed points are lost.' : 'Count your own hands. Missed points can be stolen by the opponent.'}</p>
<div class="cb-btns"><button type="button" class="g-btn" data-a="play">${opt.mode === 'online' ? 'Create or join a party' : 'Deal'}</button><button type="button" class="g-btn ghost" data-a="rules">How to play</button></div>
<p class="cb-st">${statLine()}</p></div>`, (a, b) => {
          if (a === 'seg') segClick(b, title);
          else if (a === 'rules') rules(title);
          else if (a === 'play') { if (opt.mode === 'online') startOnline(); else startSolo(); }
        });
      }
      function rules(back) { showPane(`<div class="cb-box"><h3>How to play</h3>${CB_RULES}<div class="cb-btns"><button type="button" class="g-btn" data-a="back">Got it</button></div></div>`, () => back()); }
      function menu() {
        if (scene !== 'game') return;
        if (role === 'local') paused = true;
        showPane(`<div class="cb-box"><p class="cb-k">${role === 'local' ? 'Paused' : 'Online'}</p><h3>Menu</h3>
<div class="cb-btns"><button type="button" class="g-btn" data-a="resume">Resume</button><button type="button" class="g-btn ghost" data-a="rules">How to play</button></div>
<div class="cb-btns"><button type="button" class="g-btn ghost" data-a="quit">${role === 'local' ? 'Quit to title' : 'Leave game'}</button></div></div>`, a => {
          if (a === 'resume') { paused = false; hidePane(); } else if (a === 'rules') rules(menu);
          else if (a === 'quit') { if (role !== 'local') api.net.close(); title(); }
        });
      }
      api.on(q('[data-b=menu]'), 'click', () => { if (scene === 'game' && pane.hidden) menu(); else if (scene === 'game') { paused = false; hidePane(); } });
      api.on(q('[data-b=rules]'), 'click', () => { if (pane.hidden) { if (scene === 'game' && role === 'local') paused = true; rules(() => { paused = false; if (scene === 'game') hidePane(); else title(); }); } });

      function begin(first) {
        scene = 'game'; hidePane(); D.won = null; D.ended = false; D.num = 0; D.numTyped = false; D.sel = []; pops.length = 0; Q.length = 0; cur = null; busy = 0; D.keep = null; D.ps = {};
        D.sc = [0, 0]; D.peg.forEach(p => { p.a = p.b = p.tf = 0; }); D.showOn = false; D.cnt = 0; D.collect = 0;
        eng = cbEngine({ counting: opt.counting });
        eng.start(first);
        D.v = null;
        K.forEach(c => { c.x = c.tx = L.deck.x; c.y = c.ty = L.deck.y; c.fl = c.tfl = 0; c.face = -1; c.delay = 0; });
        flush();
        refreshHead(); refreshUI(true);
      }
      function startSolo() {
        tok++; role = 'local'; guestId = null;
        D.me = 0; D.names = ['You', CB_NAMES[opt.lvl]];
        begin(Math.random() < .5 ? 0 : 1);
        api.score(0);
      }
      function sendSetup(id) {
        api.net.sendTo(id, { t: 'setup', names: D.names, counting: opt.counting });
        if (eng) api.net.sendTo(id, { t: 'ev', es: [], v: eng.view(1), sync: 1 });
      }
      function hookNet() {
        if (hooked) return;
        hooked = true;
        api.net.on('data', onData);
        api.net.on('leave', p => {
          if (role !== 'host' || !p || p.id !== guestId) return;
          guestId = null; D.names = [D.names[0], 'Bot']; refreshHead();
          api.toast(online.names[1] + ' left. A bot takes the seat.');
        });
        api.net.on('rejoin', p => { if (role === 'host' && p && p.id === guestId) sendSetup(p.id); });
        api.net.on('lobby', () => { if (role === 'guest') startOnline(); });
        api.net.on('close', reason => {
          if (role !== 'guest' && role !== 'host') return;
          role = 'local'; eng = null; paused = true;
          const h = reason === 'kicked' ? 'You were removed' : reason === 'host-left' ? 'The host left' : 'Connection lost';
          showPane(`<div class="cb-box"><p class="cb-k">Online</p><h3>${h}</h3><p>The online game has ended.</p><div class="cb-btns"><button type="button" class="g-btn" data-a="room">Online lobby</button><button type="button" class="g-btn ghost" data-a="title">Menu</button></div></div>`, a => {
            paused = false;
            if (a === 'room') startOnline(); else { api.net.close(); title(); }
          });
        });
        api.interval(() => { if (role === 'host' && eng) refreshHead(); }, 1500);
      }
      async function startOnline() {
        tok++; const my = tok;
        hookNet();
        hidePane(); scene = 'title'; paused = false; role = 'local'; eng = null; D.v = null; Q.length = 0; cur = null; busy = 0;
        opt.mode = 'online'; saveAll();
        const r = await api.net.room({ title: 'Cribbage', sizes: [2], defaultSize: 2, min: 2, max: 2, bots: true });
        if (!api.alive || my !== tok) return;
        if (!r) { opt.mode = 'cpu'; saveAll(); return title(); }
        if (r.role === 'host') {
          role = 'host';
          const g2 = r.players.find(p => !p.host);
          guestId = g2 ? g2.id : null;
          online.names = [r.players[0].name, g2 ? g2.name : 'Bot'];
          D.me = 0; D.names = online.names.slice();
          begin(Math.random() < .5 ? 0 : 1);
          if (guestId) sendSetup(guestId);
        } else {
          role = 'guest'; scene = 'game'; eng = null; D.v = null;
          showPane(`<div class="cb-box"><p class="cb-k">Online</p><h3>Connected</h3><p>Waiting for the host to deal…</p><div class="cb-btns"><button type="button" class="g-btn ghost" data-a="leave">Leave</button></div></div>`, a => { if (a === 'leave') { api.net.close(); title(); } });
        }
      }
      function onData(d, from) {
        if (!d || !api.alive) return;
        if (api.net.role === 'host') {
          if (role !== 'host' || !eng || from !== guestId) return;
          if (d.t === 'act' && d.a && typeof d.a === 'object') {
            if (eng.act(1, d.a)) flush(); else api.net.sendTo(from, { t: 'ev', es: [], v: eng.view(1), sync: 1 });
          }
        } else if (d.t === 'setup') {
          role = 'guest'; scene = 'game'; D.names = d.names.slice(); D.me = 1; opt.counting = d.counting; hidePane(); paused = false; D.won = null; D.ended = false;
        } else if (d.t === 'ev' && role === 'guest' && d.v) {
          scene = 'game';
          if (d.sync) { hidePane(); hardSync(d.v); } else { if (!D.v) { D.v = d.v; D.me = d.v.me; } Q.push({ es: d.es, v: d.v }); }
          refreshHead();
        }
      }

      function cpuAct(seat, need) {
        const v = eng.view(seat), z = v.z, lvl = opt.lvl;
        if (need === 'disc') {
          const faces = z.mine.map(k => v.f[k]), [i, j] = cbDiscardAI(lvl, faces, v.dl === seat);
          return { t: 'disc', ks: [z.mine[i], z.mine[j]] };
        }
        if (need === 'cut') return { t: 'cut' };
        if (need === 'play') {
          const seen = new Array(14).fill(0), mark = k => { const f = v.f[k]; if (f != null) seen[cbR(f)]++; };
          z.mine.forEach(mark); z.pile.forEach(mark); z.pm.forEach(mark); z.po.forEach(mark); if (z.st >= 0) mark(z.st);
          const unseen = seen.map((n, r) => r ? 4 - n : 0), seq = z.pile.map(k => cbR(v.f[k]));
          const i = cbPlayAI(lvl, z.mine.map(k => v.f[k]), seq, v.cnt, unseen, z.opp.length);
          return { t: 'play', k: z.mine[i] };
        }
        if (need === 'claim') {
          const tot = cbCount(z.show.map(k => v.f[k]), v.f[z.st], v.cs.what === 'crib').total;
          let n = tot;
          if (opt.counting === 'muggins' && lvl === 0 && tot > 1 && Math.random() < .3) n = Math.max(0, tot - 1 - Math.floor(Math.random() * 2));
          return { t: 'claim', n };
        }
        if (need === 'mug') {
          const tot = cbCount(z.show.map(k => v.f[k]), v.f[z.st], v.cs.what === 'crib').total;
          return tot > v.cs.claim && Math.random() < [.35, .75, 1, 1][lvl] ? { t: 'mug' } : { t: 'pass' };
        }
        return { t: 'next' };
      }
      const cpuDelay = n => ({ disc: 1.3, cut: .9, play: 1.1, claim: 1.5, mug: 1.1, next: .2 }[n] || 1);
      function cpuStep(dt) {
        if (!eng || role === 'guest' || paused || !idle() || D.won) { cpuT = 0; return; }
        for (let s = 0; s < 2; s++) {
          if (s === D.me || (s === 1 && role === 'host' && guestId)) continue;
          const need = eng.need(s);
          if (!need) continue;
          if (!cpuT) cpuT = cpuDelay(need) * (.8 + Math.random() * .4);
          cpuT -= dt;
          if (cpuT <= 0) { cpuT = 0; if (eng.act(s, cpuAct(s, need))) flush(); }
          return;
        }
        cpuT = 0;
      }

      function endCheck() {
        if (!D.won || D.ended || !idle()) return;
        D.ended = true;
        const w = D.won.seat, me = D.me, win = w === me, v = D.v;
        const sk = D.won.skunk, mine = D.sc[me], theirs = D.sc[1 - me];
        if (role === 'local') {
          if (win) { stats.w++; if (sk) stats.sk++; api.submit(stats.w); } else stats.l++;
          saveAll();
        }
        const tx = sk === 2 ? (win ? 'Double skunk!' : 'You were double skunked') : sk === 1 ? (win ? 'Skunk!' : 'You were skunked') : '';
        const head = win ? 'You win!' : nm(w) + ' wins';
        const btns = role === 'guest'
          ? `<p>Waiting for the host to start a rematch…</p><div class="cb-btns"><button type="button" class="g-btn ghost" data-a="leave">Leave</button></div>`
          : role === 'host'
            ? `<div class="cb-btns"><button type="button" class="g-btn" data-a="again">Rematch</button><button type="button" class="g-btn ghost" data-a="lobby">Back to lobby</button></div><div class="cb-btns"><button type="button" class="g-btn ghost" data-a="leave">Leave</button></div>`
            : `<div class="cb-btns"><button type="button" class="g-btn" data-a="again">Play again</button><button type="button" class="g-btn ghost" data-a="menu">Menu</button></div>`;
        showPane(`<div class="cb-box"><p class="cb-k">${tx || 'Game over'}</p><h3>${head}</h3><p>${esc(nm(me))} ${mine} · ${esc(nm(1 - me))} ${theirs}${role === 'local' ? '<br>' + statLine() : ''}</p>${btns}</div>`, a => {
          if (a === 'again') {
            if (role === 'host' && !guestId && api.net.players.some(p => !p.host && !p.inGame)) { tok++; startOnline(); }
            else if (role === 'host') { begin(1 - w); if (guestId) sendSetup(guestId); } else begin(1 - w);
          } else if (a === 'menu') title();
          else if (a === 'lobby') { tok++; startOnline(); }
          else if (a === 'leave') { api.net.close(); title(); }
        });
        snd.fanfare();
      }

      api.loop(dt => {
        D.clock += dt;
        if (!paused) { pump(dt); pegStep(dt); }
        for (const k in D.shake) { D.shake[k] -= dt; if (D.shake[k] <= 0) delete D.shake[k]; }
        healScores();
        if (idle()) D.hi = [];
        cpuStep(dt);
        endCheck();
        targets(dt);
        if (!paused) moveCards(dt);
        drawTable(dt);
        refreshUI();
      });

      api.on(window, 'resize', () => {});
      root._cb = { D, K, Q, opt, L, get eng() { return eng; }, get role() { return role; }, press, activateCard, idle, send, get scene() { return scene; }, get busy() { return busy; }, get cur() { return cur; }, stats, pane, size: () => [W, H], uiNow };
      refreshHead();
      if (api.net.invite) startOnline(); else title();
      return { destroy() { tok++; } };
    }
  });
})();
