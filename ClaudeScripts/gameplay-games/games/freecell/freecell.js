(() => {
  'use strict';
  const TAU = Math.PI * 2;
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

  function fcDeal(n) {
    let seed = n >>> 0;
    const rnd = () => { seed = (Math.imul(seed, 214013) + 2531011) >>> 0; return (seed >>> 16) & 0x7fff; };
    const pool = Array.from({ length: 52 }, (_, i) => i), out = [];
    let left = 52;
    for (let k = 0; k < 52; k++) {
      const j = rnd() % left;
      const v = pool[j];
      out.push((3 - (v & 3)) * 13 + (v >> 2));
      pool[j] = pool[--left];
    }
    return out;
  }

  function fcSolver(cols0, cells0, found0) {
    const rk = c => c % 13 + 1, su = c => (c / 13) | 0;
    const csOf = col => String.fromCharCode.apply(null, col.map(c => 48 + c));
    const seen = new Set(), heap = [];
    const push = (f, st) => {
      heap.push([f, st]);
      let i = heap.length - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1, r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]]; i = m;
        }
      }
      return top;
    };
    const keyOf = st => st.cs.slice().sort().join('|') + '#' + st.cells.slice().sort().join(',') + '#' + st.found.join(',');
    const stack = (c, top) => RED[su(c)] !== RED[su(top)] && rk(c) === rk(top) - 1;
    const heur = st => {
      const { cols, cells, found } = st;
      let h = (52 - found[0] - found[1] - found[2] - found[3]) * 2;
      for (let s = 0; s < 4; s++) {
        if (found[s] >= 13) continue;
        const code = s * 13 + found[s];
        if (cells.indexOf(code) >= 0) { h += 1; continue; }
        for (const col of cols) { const ix = col.indexOf(code); if (ix >= 0) { h += (col.length - 1 - ix) * 2; break; } }
      }
      for (const col of cols) for (let i = 0; i + 1 < col.length; i++) if (!stack(col[i + 1], col[i])) h += 1;
      for (const c of cells) if (c >= 0) h += 1;
      return h;
    };
    const trivial = st => {
      for (const col of st.cols) for (let i = 0; i + 1 < col.length; i++) if (rk(col[i + 1]) > rk(col[i])) return false;
      return true;
    };
    const safe = (c, found) => {
      const r = rk(c);
      if (r <= 2) return true;
      const s = su(c), o = RED[s] ? [0, 3] : [1, 2];
      return found[o[0]] >= r - 1 && found[o[1]] >= r - 1;
    };
    const child = (st, mv, cols, cells, found, cs) => ({ cols, cells, found, cs, g: st.g + 1, par: st, mv });
    function expand(st) {
      const { cols, cells, found, cs } = st, out = [];
      const srcs = [];
      for (let i = 0; i < 8; i++) if (cols[i].length) srcs.push({ k: 0, i, c: cols[i][cols[i].length - 1] });
      for (let i = 0; i < 4; i++) if (cells[i] >= 0) srcs.push({ k: 1, i, c: cells[i] });
      const apply = (sr, dest, di) => {
        const nf = found.slice(), nk = cells.slice(), nc = cols.slice(), ncs = cs.slice();
        if (sr.k === 0) { nc[sr.i] = cols[sr.i].slice(0, -1); ncs[sr.i] = csOf(nc[sr.i]); } else nk[sr.i] = -1;
        if (dest === 0) nf[su(sr.c)]++;
        else if (dest === 1) { nc[di] = cols[di].concat(sr.c); ncs[di] = csOf(nc[di]); }
        else nk[di] = sr.c;
        return child(st, { a: sr.k, ai: sr.i, b: dest, bi: di, c: sr.c }, nc, nk, nf, ncs);
      };
      for (const sr of srcs) if (rk(sr.c) === found[su(sr.c)] + 1) {
        const ch = apply(sr, 0, su(sr.c));
        if (safe(sr.c, found)) return [ch];
        out.push(ch);
      }
      for (const sr of srcs) {
        let emptyDone = false;
        for (let j = 0; j < 8; j++) {
          if (sr.k === 0 && j === sr.i) continue;
          if (cols[j].length) { if (stack(sr.c, cols[j][cols[j].length - 1])) out.push(apply(sr, 1, j)); }
          else if (!emptyDone && (sr.k === 1 || cols[sr.i].length > 1)) { out.push(apply(sr, 1, j)); emptyDone = true; }
        }
      }
      const ec = cells.indexOf(-1);
      if (ec >= 0) for (const sr of srcs) if (sr.k === 0) out.push(apply(sr, 2, ec));
      return out;
    }
    const root = { cols: cols0.map(c => c.slice()), cells: cells0.slice(), found: found0.slice(), g: 0, par: null, mv: null };
    root.cs = root.cols.map(csOf);
    push(heur(root), root); seen.add(keyOf(root));
    let nodes = 0;
    return {
      get nodes() { return nodes; },
      run(ms, cap) {
        const end = performance.now() + ms;
        while (heap.length && nodes < cap) {
          if ((nodes & 63) === 0 && performance.now() > end) return null;
          const st = pop()[1];
          nodes++;
          if (st.found[0] + st.found[1] + st.found[2] + st.found[3] === 52 || trivial(st)) {
            let a = st;
            if (!a.par) return { path: [] };
            while (a.par.par) a = a.par;
            return { path: [a.mv], first: a.mv };
          }
          for (const ch of expand(st)) {
            const k = keyOf(ch);
            if (seen.has(k)) continue;
            seen.add(k);
            push(heur(ch) + ch.g * .35, ch);
          }
        }
        return heap.length ? null : false;
      }
    };
  }

  Ameplay.register({
    id: 'freecell',
    title: 'FreeCell',
    category: 'Board',
    better: 'low',
    format: mmss,
    width: 960,
    blurb: 'Every card is face up. Free cells, careful planning, 32,000 numbered deals.',
    help: 'Drag cards or runs · tap or double-click to auto-move · click a card then its destination · <kbd>H</kbd> hint · <kbd>Z</kbd> undo · type a deal number to replay any of 1 to 32000',
    icon: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="10" width="11" height="15" rx="2.5" opacity=".4"/><rect x="19" y="10" width="11" height="15" rx="2.5" opacity=".4"/><rect x="34" y="10" width="11" height="15" rx="2.5" fill="currentColor" opacity=".25"/><rect x="47" y="10" width="11" height="15" rx="2.5" fill="currentColor" opacity=".25"/><rect x="8" y="32" width="14" height="22" rx="3"/><rect x="26" y="32" width="14" height="22" rx="3" fill="currentColor" opacity=".25"/><rect x="44" y="32" width="14" height="22" rx="3"/></svg>',
    css: solCss('freecell') + `
.gm-freecell .sol-bar .sol-in{display:inline-flex;gap:6px;align-items:center}
`,
    mount(root, api) {
      const narrow = root.clientWidth < 620;
      const W = narrow ? 440 : 960, H = narrow ? 640 : 700;
      const CW = narrow ? 48 : 100, CH = Math.round(CW * 1.4);
      const MX = narrow ? 6 : 30, GAP = (W - 2 * MX - 8 * CW) / 7;
      const TOP = narrow ? 10 : 16, TABY = TOP + CH + (narrow ? 12 : 26);
      const FU = narrow ? 21 : 36, MINFU = narrow ? 13 : 17;
      const FOUND = 4, CASC = 8;
      const colX = k => MX + k * (CW + GAP);
      const snd = mkSnd(api);
      const saved = api.load() || {};
      let autoOn = saved.auto !== false;

      root.innerHTML = `<div class="sol-bar">
        <div class="g-stat"><span class="k">Deal</span><span class="v" data-n>#1</span></div>
        <div class="g-stat"><span class="k">Time</span><span class="v" data-t>0:00</span></div>
        <div class="g-stat"><span class="k">Moves</span><span class="v" data-m>0</span></div>
        <div class="sol-in"><input class="sol-num" type="number" inputmode="numeric" min="1" max="32000" placeholder="1-32000" data-in aria-label="Deal number"><button type="button" class="g-btn sm ghost" data-go>Play #</button></div>
        <button type="button" class="sol-tog" data-a title="Send safe cards to the foundations automatically">Auto-move</button>
        <div class="sol-btns"><button type="button" class="g-btn sm ghost" data-h>Hint</button><button type="button" class="g-btn sm ghost" data-u>Undo</button><button type="button" class="g-btn sm ghost" data-r>Restart</button><button type="button" class="g-btn sm" data-new>New deal</button></div>
      </div>`;
      const q = s => root.querySelector(s);
      const nEl = q('[data-n]'), tEl = q('[data-t]'), mEl = q('[data-m]'), inEl = q('[data-in]'), autoBtn = q('[data-a]'), newBtn = q('[data-new]'), goBtn = q('[data-go]');

      const T = table(root, api, {
        W, H, CW, CH, n: 52, back: ['#2f8fb5', '#144f73', '#1a6c96', 3],
        onSecond: s => { tEl.textContent = mmss(s); api.score(s); },
        paint(g, kit) {
          for (let k = 0; k < 8; k++) slotBox(g, colX(k), TOP, CW, CH, kit.R);
          g.fillStyle = 'rgba(255,255,255,.2)';
          for (let s = 0; s < 4; s++) { suitPath(g, s, colX(FOUND + s) + CW / 2, TOP + CH / 2, CW * .4); g.fill(); }
          g.fillStyle = 'rgba(255,255,255,.3)'; g.font = `800 ${narrow ? 9 : 12}px system-ui, sans-serif`; g.textAlign = 'center';
          g.fillText('FREE CELLS', colX(0) + (colX(3) + CW - colX(0)) / 2, TOP + CH + (narrow ? 9 : 16));
          g.fillText('FOUNDATIONS', colX(4) + (colX(7) + CW - colX(4)) / 2, TOP + CH + (narrow ? 9 : 16));
        }
      });
      const P = T.piles = Array.from({ length: 16 }, () => []);
      const cards = T.cards;
      cards.forEach((c, i) => { c.s = (i / 13) | 0; c.r = i % 13 + 1; });
      let dealNo = 1, moves = 0, won = false, mode = null, autoT = 0, counted = false, thinking = 0;

      function hud() { mEl.textContent = moves; nEl.textContent = '#' + dealNo; }
      function layout() {
        for (let k = 0; k < 4; k++) P[k].forEach((c, i) => { c.p = k; c.i = i; c.tx = colX(k); c.ty = TOP; });
        for (let s = 0; s < 4; s++) P[FOUND + s].forEach((c, i) => { c.p = FOUND + s; c.i = i; c.tx = colX(FOUND + s); c.ty = TOP; });
        for (let k = 0; k < 8; k++) {
          const pile = P[CASC + k], n = pile.length, avail = H - 8 - TABY - CH;
          const fu = n > 1 && (n - 1) * FU > avail ? Math.max(MINFU, avail / (n - 1)) : FU;
          pile.forEach((c, i) => { c.p = CASC + k; c.i = i; c.tx = colX(k); c.ty = TABY + i * fu; });
        }
      }
      function deal(no) {
        dealNo = no; T.reset(); moves = 0; won = false; mode = null; counted = false; thinking++;
        for (const p of P) p.length = 0;
        const order = fcDeal(no);
        let seq = 0;
        order.forEach((code, i) => {
          const c = cards[code]; c.up = true; c.f = 1; c.drag = false; c.x = W / 2 - CW / 2; c.y = -CH; c.delay = .05 + seq++ * .026;
          P[CASC + i % 8].push(c);
        });
        layout(); hud(); tEl.textContent = '0:00'; api.score(0);
        inEl.value = '';
        snd.deal(8);
        if (no === 11982) api.toast('Deal #11982 is the famous unwinnable one');
      }
      const newNo = () => { let n; do n = 1 + Math.floor(Math.random() * 32000); while (n === 11982 || n === dealNo); return n; };

      const free = () => { let n = 0; for (let k = 0; k < 4; k++) if (!P[k].length) n++; return n; };
      const emptyCols = () => { let n = 0; for (let k = 0; k < 8; k++) if (!P[CASC + k].length) n++; return n; };
      const maxMove = toEmpty => (free() + 1) * Math.pow(2, emptyCols() - (toEmpty ? 1 : 0));
      const seqOK = g => { for (let i = 0; i + 1 < g.length; i++) if (RED[g[i].s] === RED[g[i + 1].s] || g[i].r !== g[i + 1].r + 1) return false; return true; };
      const homeCount = () => P[4].length + P[5].length + P[6].length + P[7].length;
      const topOf = p => P[p][P[p].length - 1];

      function canTo(group, p) {
        const lead = group[0];
        if (p === lead.p) return false;
        if (p < 4) return group.length === 1 && !P[p].length;
        if (p < CASC) return group.length === 1 && lead.s === p - FOUND && lead.r === P[p].length + 1;
        const top = topOf(p);
        if (!top) return group.length <= maxMove(true);
        return RED[top.s] !== RED[lead.s] && top.r === lead.r + 1 && group.length <= maxMove(false);
      }
      function move(group, p, auto) {
        if (!auto) T.snapshot(moves);
        thinking++;
        if (!won) T.running = true;
        if (!counted) { counted = true; const r = api.load() || {}; r.played = (r.played || 0) + 1; api.save(r); }
        const from = group[0].p, i = group[0].i;
        const grp = P[from].splice(i);
        P[p].push(...grp);
        if (!auto) moves++;
        if (p >= FOUND && p < CASC) snd.ding(P[p].length % 6); else snd.card();
        settle();
      }
      function safeToHome(c) {
        if (c.r <= 2) return true;
        const o = RED[c.s] ? [0, 3] : [1, 2];
        return P[FOUND + o[0]].length >= c.r - 1 && P[FOUND + o[1]].length >= c.r - 1;
      }
      function nextHome(onlySafe) {
        let best = null;
        const tops = [];
        for (let k = 0; k < 4; k++) if (P[k].length) tops.push(P[k][0]);
        for (let k = 0; k < 8; k++) if (P[CASC + k].length) tops.push(topOf(CASC + k));
        for (const c of tops) if (c.r === P[FOUND + c.s].length + 1 && (!onlySafe || safeToHome(c)) && (!best || c.r < best.r)) best = c;
        return best;
      }
      function trivial() {
        for (let k = 0; k < 8; k++) { const p = P[CASC + k]; for (let i = 0; i + 1 < p.length; i++) if (p[i + 1].r > p[i].r) return false; }
        return true;
      }
      function hasMoves() {
        const tops = [];
        for (let k = 0; k < 4; k++) if (P[k].length) tops.push(P[k][0]);
        for (let k = 0; k < 8; k++) if (P[CASC + k].length) tops.push(topOf(CASC + k));
        if (free() > 0 && tops.some(c => c.p >= CASC)) return true;
        for (const c of tops) {
          if (c.r === P[FOUND + c.s].length + 1) return true;
          for (let k = 0; k < 8; k++) {
            const p = CASC + k;
            if (p === c.p) continue;
            const top = topOf(p);
            if (top ? RED[top.s] !== RED[c.s] && top.r === c.r + 1 : (c.p < 4 || P[c.p].length > 1)) return true;
          }
        }
        return false;
      }
      function settle() {
        layout(); hud();
        if (homeCount() === 52) return win();
        if (trivial()) mode = 'all'; else if (autoOn) mode = 'safe'; else mode = null;
        autoT = mode ? .2 : 0;
        if (!mode) checkStuck();
      }
      function checkStuck() {
        if (won || hasMoves()) return;
        T.running = false; snd.nope();
        api.overlay({
          kicker: 'No moves left', title: 'Stuck!', text: 'Every card is blocked. Undo a few moves, or try this deal again.',
          button: 'Undo', onAction: undo, secondary: 'Restart', onSecondary: () => deal(dealNo)
        });
      }
      function autoStep() {
        const c = nextHome(mode === 'safe');
        if (!c) { mode = null; checkStuck(); return; }
        move([c], FOUND + c.s, true);
      }
      function undo() {
        if (!T.hist.length || won || T.cascade) return;
        api.hideOverlay(); mode = null; thinking++;
        moves = T.undo(); layout(); hud(); snd.card();
        if (!won) T.running = true;
      }

      function stateForSolver() {
        return [Array.from({ length: 8 }, (_, k) => P[CASC + k].map(c => c.id)), [0, 1, 2, 3].map(k => P[k].length ? P[k][0].id : -1), [0, 1, 2, 3].map(s => P[FOUND + s].length)];
      }
      function showHint(mv) {
        const c = cards[mv.c];
        let d;
        if (mv.b === 0) d = { tx: colX(FOUND + c.s), ty: TOP };
        else if (mv.b === 2) d = { tx: colX(mv.bi), ty: TOP };
        else d = P[CASC + mv.bi].length ? topOf(CASC + mv.bi) : { tx: colX(mv.bi), ty: TABY };
        T.hintG = { s: c, d, t: 2.8 };
        snd.pick();
      }
      function hint() {
        if (won || T.cascade || T.drag || mode === 'all') return;
        const tok = ++thinking, [cols, cells, found] = stateForSolver(), sv = fcSolver(cols, cells, found);
        let shownMsg = false;
        const tick = () => {
          if (tok !== thinking || !api.alive) return;
          const r = sv.run(24, 160000);
          if (r === null) {
            if (!shownMsg && sv.nodes > 4000) { shownMsg = true; api.toast('Thinking…'); }
            if (sv.nodes >= 160000) return fallback();
            api.timeout(tick, 8); return;
          }
          if (r && r.first) return showHint(r.first);
          if (r) { const c = nextHome(false); if (c) return showHint({ c: c.id, b: 0, bi: c.s }); }
          api.toast('No winning line from here · undo a few moves');
        };
        const fallback = () => {
          const c = nextHome(false);
          if (c) return showHint({ c: c.id, b: 0, bi: c.s });
          api.toast('No clear hint · try undoing a few moves');
        };
        tick();
      }
      function autoMove(group) {
        const lead = group[0];
        if (group.length === 1 && canTo(group, FOUND + lead.s)) { move(group, FOUND + lead.s); return true; }
        let empty = -1, best = -1;
        for (let k = 0; k < 8; k++) {
          const p = CASC + k;
          if (!canTo(group, p)) continue;
          if (P[p].length) { if (best < 0 || P[p].length > P[best].length) best = p; }
          else if (empty < 0 && !(lead.p >= CASC && lead.i === 0)) empty = p;
        }
        if (best >= 0) { move(group, best); return true; }
        if (empty >= 0) { move(group, empty); return true; }
        if (group.length === 1 && lead.p >= CASC) for (let k = 0; k < 4; k++) if (!P[k].length) { move(group, k); return true; }
        return false;
      }

      function win() {
        won = true; T.running = false; mode = null;
        const t = Math.max(1, Math.round(T.secs));
        tEl.textContent = mmss(t); api.score(t);
        const isBest = api.submit(t);
        const r = api.load() || {};
        r.won = (r.won || 0) + 1; api.save(r);
        snd.fanfare();
        T.celebrate(() => {
          const order = [];
          for (let k = 13; k >= 1; k--) for (let s = 0; s < 4; s++) { const c = P[FOUND + s][k - 1]; if (c) order.push(c); }
          return order;
        }, () => api.overlay({
          kicker: isBest ? 'New best!' : 'Solved',
          title: 'Deal #' + dealNo + ' complete',
          stats: [['Time', mmss(t)], ['Moves', moves], ['Won', r.won + ' / ' + (r.played || r.won)], ['Best', api.best != null ? mmss(api.best) : '—']],
          button: 'Next deal', onAction: () => deal(newNo()), secondary: 'Replay', onSecondary: () => deal(dealNo)
        }));
      }

      const inR = (pt, x, y, w, h) => pt.x >= x && pt.x <= x + w && pt.y >= y && pt.y <= y + h;
      T.G = {
        busy: () => won || T.cascade || mode === 'all',
        frame(dt) {
          if (mode && !won && !T.drag) { autoT -= dt; if (autoT <= 0) { autoT = .13; autoStep(); } }
        },
        grab(pt) {
          for (let k = 0; k < 4; k++) if (P[k].length && inR(pt, colX(k), TOP, CW, CH)) return { group: [P[k][0]] };
          for (let k = 0; k < 8; k++) {
            const pile = P[CASC + k];
            for (let i = pile.length - 1; i >= 0; i--) {
              const c = pile[i];
              if (c.delay > 0 || !inR(pt, c.tx, c.ty, CW, CH)) continue;
              const g = pile.slice(i);
              return seqOK(g) ? { group: g } : { bad: true };
            }
          }
          return null;
        },
        pileAt(pt) {
          for (let k = 0; k < 4; k++) if (inR(pt, colX(k) - GAP / 2, TOP, CW + GAP, CH)) return k;
          if (inR(pt, colX(FOUND) - GAP / 2, TOP, colX(7) + CW + GAP - colX(FOUND), CH)) return FOUND + (T.sel ? T.sel.group[0].s : 0);
          for (let k = 0; k < 8; k++) {
            const pile = P[CASC + k], last = pile[pile.length - 1], bottom = last ? last.ty + CH : TABY + CH;
            if (inR(pt, colX(k) - GAP / 2, TABY, CW + GAP, Math.max(CH, bottom - TABY))) return CASC + k;
          }
          return -1;
        },
        drops: group => [0, 1, 2, 3, FOUND + group[0].s, 8, 9, 10, 11, 12, 13, 14, 15],
        zone(p) {
          if (p < 4) return { x: colX(p), y: TOP, w: CW, h: CH };
          if (p < CASC) return { x: colX(FOUND), y: TOP, w: colX(7) + CW - colX(FOUND), h: CH };
          const pile = P[p], last = pile[pile.length - 1], bottom = last ? last.ty + CH : TABY + CH;
          return { x: colX(p - CASC), y: TABY, w: CW, h: bottom - TABY };
        },
        can: canTo,
        drop(group, p) { move(group, p); },
        dropFail(group) {
          const lead = group[0];
          if (group.length < 2) return;
          for (let k = 0; k < 8; k++) {
            const p = CASC + k;
            if (p === lead.p) continue;
            const z = T.G.zone(p), ox = Math.min(lead.x + CW, z.x + z.w) - Math.max(lead.x, z.x);
            if (ox < CW * .35) continue;
            const top = topOf(p);
            if (top ? RED[top.s] !== RED[lead.s] && top.r === lead.r + 1 : true) {
              const m = maxMove(!top);
              api.toast(m === 1 ? 'Only one card at a time · free a cell or column' : `You can move ${m} cards at once here`);
              snd.nope(); return;
            }
          }
        },
        tap: autoMove
      };

      const setAuto = v => { autoOn = v; autoBtn.classList.toggle('on', v); const r = api.load() || {}; r.auto = v; api.save(r); };
      autoBtn.addEventListener('click', () => { setAuto(!autoOn); if (autoOn && !won && !mode) { mode = 'safe'; autoT = .1; } });
      q('[data-u]').addEventListener('click', undo);
      q('[data-h]').addEventListener('click', hint);
      const active = () => moves > 0 && !won;
      confirmNew(api, q('[data-r]'), active, () => deal(dealNo));
      confirmNew(api, newBtn, active, () => deal(newNo()));
      confirmNew(api, goBtn, active, () => {
        const n = Math.floor(+inEl.value);
        if (n >= 1 && n <= 32000) deal(n); else api.toast('Pick a deal from 1 to 32000');
      });
      inEl.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') goBtn.click(); });
      inEl.addEventListener('keyup', e => e.stopPropagation());
      api.on(window, 'keydown', e => {
        if (e.target && e.target.tagName === 'INPUT') return;
        if (T.cascade && !T.cascade.done) { T.cascade.finish(); return; }
        if (e.ctrlKey && e.code === 'KeyZ') { e.preventDefault(); undo(); return; }
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        if (e.code === 'KeyH') hint();
        else if (e.code === 'KeyZ' || e.code === 'KeyU' || e.code === 'Backspace') { e.preventDefault(); undo(); }
      });

      setAuto(autoOn);
      T.start();
      const inv = parseInt((location.hash.match(/deal=(\d+)/) || [])[1], 10);
      deal(inv >= 1 && inv <= 32000 ? inv : newNo());
      root._fc = { T, P, deal, hint, undo, cards, get mode() { return mode; }, get won() { return won; }, get moves() { return moves; }, hasMoves, canTo, move, autoMove };
    }
  });
})();
